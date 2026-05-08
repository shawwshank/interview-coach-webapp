"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { callClaude } from "@/lib/claude";
import { db, getProfile, upsertProfile, serializeProfileSnapshot } from "@/lib/db";
import { extractJsonBlock } from "@/lib/parse";

export async function saveBaseResume(resume_raw: string) {
  upsertProfile({ resume_raw });
  revalidatePath("/resume");
  revalidatePath("/resume/tailor");
}

export type TailorInput = {
  company?: string;
  role_title?: string;
  jd_text: string;
};

export type TailorChange = {
  id: string;
  section: string;
  before?: string;
  after?: string;
  rationale: string;
  jd_hook?: string;
  /** When set (e.g. "structural gap"), this entry is informational, not an edit. */
  type?: "edit" | "structural_gap";
};

function extractTailoredResume(text: string): string | null {
  // Look for "## TAILORED_RESUME" section, capture until "## CHANGES" or end.
  const match = text.match(/##\s*TAILORED_RESUME\s*\n([\s\S]*?)(?:\n##\s*CHANGES|$)/i);
  return match ? match[1].trim() : null;
}

export async function runTailor(input: TailorInput) {
  const profile = getProfile();
  if (!profile) redirect("/kickoff");
  if (!profile.resume_raw?.trim()) {
    throw new Error("No base resume saved. Add one at /resume first.");
  }

  const profileSnapshot = serializeProfileSnapshot(profile);

  const userMessage = `Tailor the candidate's resume to the JD below.

**Company**: ${input.company || "(not specified)"}
**Role title**: ${input.role_title || "(infer from JD)"}

**Base resume**:
\`\`\`
${profile.resume_raw}
\`\`\`

**Job description**:
\`\`\`
${input.jd_text}
\`\`\`

Constraints (NON-NEGOTIABLE):
- **Never invent metrics, titles, scope, or experience.** Tailoring = reframing existing material with the JD's language.
- If a JD requirement isn't present in the resume, do NOT fabricate it. Instead emit a change with \`"type": "structural_gap"\`, no \`before\`/\`after\`, and a rationale explaining the gap.
- **Preserve length** — net token count within ±10% of the original.
- **Preserve voice** — keep the candidate's writing style.
- For each substantive edit, supply a one-line \`rationale\` tied to the JD and a \`jd_hook\` quoting the JD line that motivated it. No mystery edits.

Return your response in EXACTLY this format — two sections, no preamble, no extra commentary:

## TAILORED_RESUME

<the full tailored resume here in Markdown / plain text — preserve the candidate's original formatting style>

## CHANGES

\`\`\`json
[
  {
    "id": "c1",
    "section": "Experience > Company > bullet 1",
    "before": "<exact original text — must match the base resume verbatim so we can apply the change>",
    "after": "<tailored text>",
    "rationale": "<one line tied to the JD>",
    "jd_hook": "<the JD phrase that motivated this>",
    "type": "edit"
  },
  {
    "id": "c2",
    "section": "Skills",
    "rationale": "JD requires X but resume has no X experience.",
    "type": "structural_gap"
  }
]
\`\`\`

CRITICAL: The \`before\` field for each edit MUST exactly match a substring of the base resume (whitespace and punctuation included). If you can't match exactly, omit \`before\` and \`after\` and mark the change as \`structural_gap\`.`;

  const t0 = Date.now();
  const { text, usage } = await callClaude({
    systemRefs: [
      "CLAUDE.md",
      "references/commands/resume.md",
      "references/differentiation.md",
      "references/storybank-guide.md",
    ],
    profileSnapshot,
    userMessage,
    maxTokens: 12000,
  });
  const duration_ms = Date.now() - t0;

  // Always persist the raw response first so we can debug parse failures.
  db()
    .prepare("INSERT INTO sessions (command, input_json, output_md) VALUES (?, ?, ?)")
    .run("resume_tailor", JSON.stringify(input), text);

  const tailoredResume = extractTailoredResume(text);
  const changes = extractJsonBlock<TailorChange[]>(text) ?? [];

  if (!tailoredResume) {
    throw new Error(
      "Model did not return a parseable tailored resume. Raw response saved for debugging — try again."
    );
  }

  const result = db()
    .prepare(
      `INSERT INTO resume_tailorings
        (jd_text, resume_before, resume_after, changes_json, usage_json, duration_ms)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(
      input.jd_text,
      profile.resume_raw,
      tailoredResume,
      JSON.stringify(changes),
      JSON.stringify(usage),
      duration_ms
    );

  revalidatePath("/resume/tailor");
  redirect(`/resume/tailor/${result.lastInsertRowid}`);
}

export async function setAcceptedChanges(tailoringId: number, acceptedIds: string[]) {
  db()
    .prepare("UPDATE resume_tailorings SET accepted_changes_json = ? WHERE id = ?")
    .run(JSON.stringify(acceptedIds), tailoringId);
  revalidatePath(`/resume/tailor/${tailoringId}`);
}

export async function applyAcceptedChanges(tailoringId: number) {
  const row = db()
    .prepare("SELECT * FROM resume_tailorings WHERE id = ?")
    .get(tailoringId) as
    | {
        resume_before: string;
        resume_after: string;
        changes_json: string;
        accepted_changes_json: string | null;
      }
    | undefined;
  if (!row) throw new Error("Tailoring not found");

  const changes: TailorChange[] = JSON.parse(row.changes_json);
  const accepted: string[] = JSON.parse(row.accepted_changes_json ?? "[]");
  const acceptedSet = new Set(accepted);

  // Reconstitute: start from the original resume, apply only accepted edits as before→after substitutions.
  let final = row.resume_before;
  for (const c of changes) {
    if (!acceptedSet.has(c.id)) continue;
    if (c.type === "structural_gap") continue;
    if (!c.before || !c.after) continue;
    if (final.includes(c.before)) {
      final = final.replace(c.before, c.after);
    }
  }
  return final;
}
