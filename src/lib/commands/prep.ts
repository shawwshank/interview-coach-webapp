"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { callClaude } from "@/lib/claude";
import { db, getProfile, serializeProfileSnapshot } from "@/lib/db";
import { getUserId } from "@/lib/user";

export type PrepInput = {
  company: string;
  jd_text: string;
  notes?: string;
};

export async function runPrep(input: PrepInput) {
  const userId = await getUserId();
  const profile = getProfile(userId);
  if (!profile) redirect("/kickoff");

  const profileSnapshot = serializeProfileSnapshot(profile);

  const userMessage = `Generate a prep brief.

**Company**: ${input.company}
**Job Description**:
${input.jd_text}
${input.notes ? `\n**Additional notes from candidate**:\n${input.notes}` : ""}

Use the prep workflow's Output Schema. Return clean Markdown only — no preamble, no JSON block.`;

  const t0 = Date.now();
  const { text, usage } = await callClaude({
    systemRefs: [
      "CLAUDE.md",
      "references/commands/prep.md",
      "references/cross-cutting.md",
      "references/differentiation.md",
    ],
    profileSnapshot,
    userMessage,
    maxTokens: 8000,
  });
  const duration_ms = Date.now() - t0;

  const result = db()
    .prepare(
      "INSERT INTO companies (user_id, name, jd_text, prep_brief_md, usage_json, duration_ms) VALUES (?, ?, ?, ?, ?, ?)"
    )
    .run(userId, input.company, input.jd_text, text, JSON.stringify(usage), duration_ms);

  db()
    .prepare("INSERT INTO sessions (user_id, command, input_json, output_md) VALUES (?, ?, ?, ?)")
    .run(userId, "prep", JSON.stringify(input), text);

  revalidatePath("/prep");
  redirect(`/prep/${result.lastInsertRowid}`);
}
