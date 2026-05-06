# Interview Coach Web App — Build Spec

A single-user web app that ports the [interview-coach-skill](../../../context-directory/interview-coach-skill) into a standalone product, plus a new **Resume Tailor** feature.

This doc is meant to be handed to Claude Code as the working spec. The skill repo (`~/Desktop/context-directory/interview-coach-skill`) is the **product requirements** — its `CLAUDE.md` (formerly SKILL.md) and `references/commands/*.md` define behavior. Don't reinvent product logic; port it.

---

## 1. Scope (MVP)

Three features. Nothing else.

| # | Feature | Maps to skill command(s) | New? |
|---|---|---|---|
| 1 | **Kickoff** — onboarding wizard that builds the user profile and resume analysis | `kickoff` | No |
| 2 | **Resume Tailor** — paste a JD, get a tailored resume with side-by-side diff, accept/reject per change | `resume` (extended) | **Yes — new feature** |
| 3 | **Prep** — input a company + JD, generate an interview prep brief grounded in the user's profile | `prep` | No |

**Out of scope** (do not build): analyze, mock, practice, debrief, stories, concerns, questions, hype, outreach, decode, present, salary, thankyou, progress, negotiate, reflect, feedback, linkedin, pitch, research, help. Add later if the artifact gets traction.

---

## 2. Stack

- **Framework**: Next.js 15 (App Router) + TypeScript
- **UI**: Tailwind + shadcn/ui + lucide-react icons
- **LLM**: Anthropic SDK (`@anthropic-ai/sdk`), model `claude-sonnet-4-6` for all calls. Use `claude-haiku-4-5-20251001` only if a feature needs cheap throughput (none in MVP).
- **Prompt caching**: REQUIRED. The reference markdown files are large (~10-30KB each). Cache them on every Claude call using `cache_control: { type: "ephemeral" }`. Without caching, costs balloon and latency suffers.
- **Persistence**: SQLite via `better-sqlite3` (single-user; no Postgres needed). One DB file at `./data/coach.db`.
- **Auth**: None. Single-user app. If deployed to Vercel, gate with a single env-var password check at the edge.
- **Deploy**: Vercel. Use Vercel KV or Postgres only if SQLite-on-Vercel is too painful — start local-only.
- **Resume parsing**: `pdf-parse` for PDF input. Plain-text and Markdown also accepted.
- **Diff UI**: `diff` npm package for tokenization; render manually with Tailwind for accept/reject controls. Don't pull in a heavy diff component library.
- **PDF export** (resume download): `@react-pdf/renderer` or `puppeteer-core` + `@sparticuz/chromium` on Vercel. Defer to v2 if it adds friction — Markdown + "copy to clipboard" is fine for v1.

---

## 3. Data Model

Single user, single row per entity. Schema (SQLite):

```sql
-- The coaching state — analog of coaching_state.md
CREATE TABLE profile (
  id INTEGER PRIMARY KEY CHECK (id = 1),  -- enforce singleton
  -- Profile
  target_roles TEXT,
  seniority_band TEXT,
  feedback_directness INTEGER DEFAULT 5,
  interview_timeline TEXT,
  interview_history TEXT,
  biggest_concern TEXT,
  career_transition TEXT,
  transition_narrative_status TEXT,
  -- Resume Analysis
  resume_raw TEXT,                  -- the full pasted/uploaded resume text
  positioning_strengths TEXT,       -- JSON array
  likely_concerns TEXT,             -- JSON array
  career_narrative_gaps TEXT,       -- JSON array
  story_seeds TEXT,                 -- JSON array
  -- Meta
  created_at TEXT DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE companies (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  jd_text TEXT,
  fit_verdict TEXT,
  prep_brief_md TEXT,               -- the rendered prep output
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE resume_tailorings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  company_id INTEGER REFERENCES companies(id) ON DELETE SET NULL,
  jd_text TEXT NOT NULL,
  resume_before TEXT NOT NULL,      -- the user's current resume at the time of tailoring
  resume_after TEXT NOT NULL,       -- the model's tailored output
  changes_json TEXT NOT NULL,       -- structured list of changes (see §6)
  accepted_changes_json TEXT,       -- subset the user accepted
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  command TEXT NOT NULL,            -- 'kickoff' | 'resume_tailor' | 'prep'
  input_json TEXT,
  output_md TEXT,
  created_at TEXT DEFAULT CURRENT_TIMESTAMP
);
```

`profile.id = 1` is the singleton row enforced by the CHECK constraint. On first visit, if no profile exists, redirect to /kickoff.

---

## 4. Pages & Routes

```
/                       → dashboard (profile snapshot + recent prep briefs + recent tailorings)
/kickoff                → onboarding wizard (multi-step form)
/resume                 → current resume editor (read/edit base resume that gets tailored)
/resume/tailor          → JD input → tailored resume diff view
/resume/tailor/[id]     → view a saved tailoring with accept/reject controls
/prep                   → list of prep briefs
/prep/new               → company + JD input → generated prep brief
/prep/[id]              → view a saved prep brief
/api/kickoff            → server action / route handler
/api/tailor             → server action / route handler
/api/prep               → server action / route handler
```

Use Server Actions (Next 15) instead of route handlers where possible — simpler for single-user.

---

## 5. UI Sketches

### 5.1 Kickoff (multi-step wizard)
One question per screen. Mirrors the skill's "one question at a time" rule.

```
┌─────────────────────────────────────────────┐
│  Step 2 of 6 — Target Role                  │
│                                             │
│  What role are you going after?             │
│  Include seniority if you know it.          │
│                                             │
│  ┌───────────────────────────────────────┐  │
│  │ Senior PM at consumer tech companies  │  │
│  └───────────────────────────────────────┘  │
│                                             │
│  [ Back ]                       [ Next → ]  │
└─────────────────────────────────────────────┘
```

Final step: paste/upload resume → spinner ("Analyzing…") → done screen with the Profile Snapshot.

### 5.2 Resume Tailor — the hard one

Two-pane layout. Left: original resume bullet-by-bullet. Right: tailored version. Diff highlights inline. Each change has an accept/reject control.

```
┌────────────────────────────────────────────────────────────────────┐
│  Tailoring for: Airbnb · Senior PM, Guest Discovery and Homepage   │
│  [JD ▾]  [Why these changes ▾]                  [⟳ Re-tailor]       │
├──────────────────────────┬──────────────────────────┬──────────────┤
│  ORIGINAL                │  TAILORED                │  CHANGES     │
├──────────────────────────┼──────────────────────────┼──────────────┤
│  • Own end-to-end growth │  • Own end-to-end growth │  ☑ Reframed  │
│    strategy for Prime    │    strategy for Prime    │    bullet 1  │
│    Video's new and less- │    Video's new and less- │    to lead   │
│    engaged customers     │    engaged customers,    │    with      │
│    (~30% of MAUs)…       │    a two-sided           │    discovery │
│                          │    discovery problem     │    framing   │
│                          │    spanning ~30% of MAUs │              │
│                          │                          │  Why: Airbnb │
│                          │                          │  Guest       │
│                          │                          │  Discovery   │
│                          │                          │  role frames │
│                          │                          │  growth as a │
│                          │                          │  discovery   │
│                          │                          │  problem.    │
│                          │                          │              │
│                          │                          │  [ Reject ]  │
│                          │                          │  [ Accept ]  │
└──────────────────────────┴──────────────────────────┴──────────────┘
```

Bottom bar: `[ Apply Accepted Changes ]` `[ Copy as Markdown ]` `[ Download PDF ]` (PDF v2).

**Critical UX rule**: every change must come with a one-line "why" tied back to the JD. No mystery edits. This is the differentiator vs. ChatGPT-pasted output.

### 5.3 Prep
Input form: company name, JD paste, optional notes. Output: full markdown prep brief rendered with `react-markdown`. Save button persists.

---

## 6. Resume Tailor — Detailed Spec

### Input
- Base resume (Markdown or plain text — read from `profile.resume_raw`)
- JD text
- Optional: target company name, role title (autopopulate from JD if possible)

### LLM contract

System prompt =
1. The skill's `CLAUDE.md` content (the operating rules + voice — caches well)
2. `references/commands/resume.md` content (the workflow)
3. `references/storybank-guide.md` and `references/differentiation.md` (referenced by `resume`)
4. The user's `profile` row serialized as the equivalent of `coaching_state.md`

User message =
- The base resume
- The JD
- Instruction: "Produce a tailored resume **and** a structured list of changes as JSON."

Response format — instruct the model to return:

````
## Tailored Resume

[full tailored resume in Markdown]

## Changes

```json
[
  {
    "id": "c1",
    "section": "Experience > Amazon Prime Video > bullet 1",
    "before": "Own end-to-end growth strategy...",
    "after": "Own end-to-end growth strategy... two-sided discovery problem...",
    "rationale": "Reframes growth as a discovery problem to mirror the Airbnb Guest Discovery role's framing.",
    "jd_hook": "JD line: 'reimagine how guests discover their next stay'"
  },
  ...
]
```
````

Parse the JSON block server-side and persist to `resume_tailorings.changes_json`. Render the diff UI from this structure, not from raw text diffing — model-provided rationale is the whole point.

### Constraints to bake into the prompt
- **Never invent metrics or experience.** Tailoring = reframing existing material with the JD's language. If a JD requirement isn't in the resume, the model should *not* fabricate it; it should flag it as "structural gap" in the changes list (no `before`/`after`, just a note).
- **Preserve length.** Don't bloat the resume. Net token count should stay within ±10% of original.
- **Preserve voice.** The user's writing style stays.
- **Surface trade-offs.** If a change strengthens one positioning angle but weakens another, say so in the rationale.

---

## 7. LLM Call Architecture

A single utility function:

```ts
// lib/claude.ts
export async function callClaude({
  systemRefs,        // array of file paths from the skill repo to load + cache
  userMessage,
  profileSnapshot,   // serialized profile row, also cacheable
}: {...}) {
  const cachedBlocks = await Promise.all(
    systemRefs.map(async (path) => ({
      type: "text",
      text: await fs.readFile(path, "utf-8"),
      cache_control: { type: "ephemeral" },
    }))
  );
  return anthropic.messages.create({
    model: "claude-sonnet-4-6",
    max_tokens: 8000,
    system: [
      ...cachedBlocks,
      { type: "text", text: profileSnapshot, cache_control: { type: "ephemeral" } },
    ],
    messages: [{ role: "user", content: userMessage }],
  });
}
```

Each command has a thin wrapper that supplies its specific `systemRefs`. See per-command file routing in [CLAUDE.md §File Routing](../../../context-directory/interview-coach-skill/CLAUDE.md).

---

## 8. Build Order (3-4 evenings)

**Evening 1 — Foundation**
- `npx create-next-app@latest interview-coach --ts --tailwind --app`
- Install: `@anthropic-ai/sdk`, `better-sqlite3`, `pdf-parse`, `diff`, `react-markdown`, `lucide-react`
- Set up shadcn/ui
- Build `lib/db.ts` (SQLite client + migrations)
- Build `lib/claude.ts` (the cached call utility above)
- Wire up `.env.local` with `ANTHROPIC_API_KEY`
- Stub all routes with placeholder pages

**Evening 2 — Kickoff + Prep**
- Build the kickoff wizard (6 steps, one question per screen)
- Wire kickoff submit → calls Claude with `kickoff.md` ref → parses Profile Snapshot → writes to `profile` table
- Build prep input page + result page
- Wire prep → calls Claude with `prep.md` ref → renders markdown

**Evening 3 — Resume Tailor (the meat)**
- Build base resume editor at `/resume` (textarea + save)
- Build tailoring input page (paste JD, optional company)
- Wire tailor → calls Claude with `resume.md` + `differentiation.md` + `storybank-guide.md`
- Parse JSON changes block from response
- Render two-pane diff UI with per-change accept/reject
- Implement "Apply Accepted Changes" → reconstitute final resume from accepted diffs

**Evening 4 — Polish + Deploy**
- Dashboard with snapshot + recent items
- Empty states, loading states, error boundaries
- Light styling pass (one good font, consistent spacing — don't over-design)
- Deploy to Vercel (or Railway if SQLite is annoying — Railway has persistent disks)
- Add a single screenshot + 30-second demo GIF to the README

---

## 9. The Portfolio Narrative

This is the part interviewers will actually probe. Be ready with:

1. **Why you built it**: "I wanted a sharper interview coach for my own job search. Existing tools (ChatGPT, Interview Query, etc.) didn't carry context across sessions or tailor resumes with rationale."
2. **The architectural insight**: "The original was a Claude skill — a markdown spec. I realized I could keep the spec as source of truth and treat the web app as a thin stateful UI over it. That cut the build from months to a weekend."
3. **The hard product call**: "I cut 22 of the 25 commands for the MVP. The full skill is great as a reference; only 3 features were worth a polished UI."
4. **The Resume Tailor design choice**: "Every change shows a JD-grounded rationale. That's what makes it different from ChatGPT — you can see *why* each edit was made and decide per-change."

---

## 10. Decisions

1. **Resume input**: PDF upload from day one (via `pdf-parse`). User pastes Markdown is the fallback. Show extracted text in an editable textarea after upload so the user can clean up parsing artifacts before saving.
2. **Single base resume**: one row in `profile.resume_raw`. Multiple tailorings against it via `resume_tailorings`.
3. **Hosting**: Railway. SQLite at `./data/coach.db` on a Railway volume. Skip Vercel for MVP.
