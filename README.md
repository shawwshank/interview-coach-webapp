# Interview Coach

A single-user web app that ports the [interview-coach skill](../../context-directory/interview-coach-skill) to a standalone product. Three features:

1. **Kickoff** — onboarding wizard that builds your profile + resume analysis
2. **Resume Tailor** — paste a JD, get a tailored resume with side-by-side diff and accept/reject per change
3. **Prep** — input a company + JD, generate a deeply-researched interview prep brief

All Claude calls are grounded in the skill's reference markdown (`CLAUDE.md`, `references/commands/*.md`) using prompt caching.

## Stack

- **Next.js 16** (App Router) + TypeScript + Tailwind 4
- **shadcn/ui** for components, **lucide-react** for icons, **sonner** for toasts
- **Anthropic SDK** (`claude-sonnet-4-6`) with `cache_control: ephemeral` on stable refs
- **SQLite** via `better-sqlite3` (one DB file at `./data/coach.db`)
- **pdf-parse** for PDF resume upload
- **react-markdown** + Tailwind typography for rendered briefs

## Setup

Prerequisite: the `interview-coach` skill repo lives at `../../context-directory/interview-coach-skill` (relative to this project), or override with `SKILL_ROOT`.

```bash
cp .env.local.example .env.local
# edit .env.local — set ANTHROPIC_API_KEY (get one at console.anthropic.com)

npm install
npm run dev
```

Open http://localhost:3000 — first visit redirects to `/kickoff`.

### Env vars

| Var                 | Required | Default                                              |
| ------------------- | -------- | ---------------------------------------------------- |
| `ANTHROPIC_API_KEY` | yes      | —                                                    |
| `DB_PATH`           | no       | `./data/coach.db`                                    |
| `SKILL_ROOT`        | no       | `../../context-directory/interview-coach-skill`      |

### Common gotchas

- **Empty `ANTHROPIC_API_KEY` in shell**: a shell-exported empty value will override `.env.local`. Run `unset ANTHROPIC_API_KEY` before `npm run dev`, or remove the line from your shell rc.
- **API credit balance**: this app calls the Anthropic API directly — billing is separate from any Claude.ai subscription. Add credits at https://console.anthropic.com/settings/billing.
- **Cache_control limit**: Anthropic caps at 4 cached blocks per request. The 4 largest stable refs are cached; the per-call profile snapshot is sent uncached.

## Project structure

```
src/
├── app/
│   ├── api/parse-resume/      # PDF/text upload endpoint
│   ├── kickoff/               # 6-step onboarding wizard
│   ├── prep/                  # prep brief list + new + view
│   ├── resume/                # base resume editor
│   ├── resume/tailor/         # JD → tailored diff
│   ├── error.tsx              # global error boundary
│   ├── loading.tsx            # root suspense
│   ├── not-found.tsx          # 404
│   ├── layout.tsx             # header + Toaster
│   └── page.tsx               # dashboard
├── components/
│   ├── ResumeUpload.tsx       # PDF/text uploader
│   └── ui/                    # shadcn primitives
└── lib/
    ├── claude.ts              # cached Anthropic call wrapper
    ├── db.ts                  # SQLite client + migrations + helpers
    ├── parse.ts               # JSON block extraction
    └── commands/
        ├── kickoff.ts         # server action
        ├── prep.ts            # server action
        └── resume.ts          # server actions (save, tailor, accept, apply)
```

## Data model (SQLite)

- `profile` — singleton row (id = 1) for kickoff state + resume analysis
- `companies` — one row per saved prep brief
- `resume_tailorings` — one row per tailoring (before, after, changes JSON, accepted IDs)
- `sessions` — raw input/output log per command (debugging)

## How it works

Every command sends the same shape to Claude:

```
system: [
  cached: skill CLAUDE.md,
  cached: command's reference file (kickoff.md / prep.md / resume.md),
  cached: any extra refs (cross-cutting.md, differentiation.md, etc.),
  uncached: serialized profile snapshot,
]
user: command-specific message + structured output instructions
```

The profile snapshot serializes the `profile` row as the equivalent of the skill's `coaching_state.md`, so commands have full continuity context.

### Resume tailor output format

The tailor command requests a two-section response: a Markdown `## TAILORED_RESUME` section followed by a `## CHANGES` JSON block listing each change with rationale + JD hook. This avoids embedding multi-KB resume Markdown inside a JSON string (fragile escaping). The diff UI renders one row per change, and **Apply accepted** reconstitutes the final resume by applying only accepted before→after substitutions to the original.

## Build & deploy

```bash
npm run build
npm start
```

**Recommended host: Railway** (SQLite needs a persistent disk, which Vercel doesn't give you on the hobby plan).

1. Create a new Railway project from this repo
2. Add a volume mounted at `/data`
3. Set env vars: `ANTHROPIC_API_KEY`, `DB_PATH=/data/coach.db`
4. Either commit the skill repo into this project or fetch it at build time (and set `SKILL_ROOT` to the in-image path)

## Scope

The original skill has 25 commands. This app intentionally ships only 3 (kickoff, resume tailor, prep). Add the rest later if they earn it.
