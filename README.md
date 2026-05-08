# Interview Coach

**A personal interview prep tool that turns any job description into a tailored resume and prep brief in under 60 seconds.**

## Why This Exists

Job searching is broken. You find a great role, spend 45 minutes tweaking your resume, second-guess every word, and still don't know if it's hitting the right notes. Then you do it again for the next role. And the next one.

The people who land interviews aren't necessarily more qualified. They're better at translating their experience into the language the hiring manager is looking for. That's a skill most people don't have time to develop when they're applying to 20+ roles.

**This tool does that translation for you.** Paste a job description, get a tailored resume with a clear rationale for every change. No guessing. No generic career advice. Just "here's what to change and here's exactly why based on this JD."

## The Problem

| What people do today | Why it fails |
|---------------------|-------------|
| Manually tweak resume per role | Takes 30-60 min, inconsistent quality, easy to miss keywords |
| Use ChatGPT to rewrite | Generic output, no structured rationale, can't accept/reject individual changes |
| Pay a resume writer | $200-500 per version, slow turnaround, doesn't scale to multiple applications |
| Send the same resume everywhere | Low hit rate, no signal about what's actually resonating |

The result: people either burn out customizing or give up and spray-and-pray.

## What It Does

**Three features. Each one earns its place.**

### 1. Kickoff (2 min onboarding)
Six questions about your target roles, experience level, and concerns. Upload your resume (PDF or paste). The system builds a profile: positioning strengths, likely interviewer concerns, narrative gaps, and story seeds. This grounds everything that comes after.

### 2. Resume Tailor
Paste a JD. Get back a tailored resume with a side-by-side diff. Every change has a rationale tied to specific language in the JD. Accept or reject each change individually. Apply only what you want.

### 3. Prep Brief
Input a company + JD. Get a deeply researched prep brief: what the role actually needs, how your background maps to it, likely questions, and where to steer the conversation.

## How It Works Under the Hood

Every feature sends a structured prompt to Claude with cached reference documents (interview coaching methodology, resume differentiation principles, etc.) plus your profile snapshot. The skill files give Claude a consistent framework. Your profile gives it context about you specifically.

The resume tailor outputs both the tailored version and a structured changes list. The UI renders one row per change so you can accept/reject granularly. "Apply accepted" reconstructs the final resume from only your approved changes.

## Tech Stack

| Layer | Choice | Why |
|-------|--------|-----|
| Frontend | Next.js 16 (App Router) + Tailwind 4 | Fast iteration, server components for API calls |
| AI | Claude Sonnet 4.6 via Anthropic SDK | Best at following complex structured prompts |
| Database | SQLite (better-sqlite3) | Zero config, single file, perfect for single-user tool |
| Resume parsing | pdf-parse | Handles PDF uploads without external services |
| Components | shadcn/ui + lucide-react | Clean defaults, easy to customize |

## Running Locally

```bash
cp .env.local.example .env.local
# Set ANTHROPIC_API_KEY (get one at console.anthropic.com)

npm install
npm run dev
```

Open http://localhost:3000. First visit redirects to `/kickoff`.

### Environment Variables

| Var | Required | Default |
|-----|----------|---------|
| `ANTHROPIC_API_KEY` | Yes | |
| `DB_PATH` | No | `./data/coach.db` |
| `SKILL_ROOT` | No | `./skill-data` |

## Live Demo

Deployed on Railway: https://interview-coach-production-d1c1.up.railway.app

## Product Decisions

| Decision | Rationale |
|----------|-----------|
| Only 3 features (kickoff, tailor, prep) | Focus over breadth. The original skill has 25 commands. Ship what earns it. |
| Accept/reject per change | People don't trust AI rewrites blindly. Granular control builds trust and produces better output. |
| JD-grounded rationale for every change | "I changed X because the JD says Y" is convincing. "I improved your resume" is not. |
| Single-user SQLite | This is a personal tool, not a SaaS. Zero infrastructure complexity. |
| Cached skill refs via Anthropic API | Stable reference docs (coaching methodology) get cached. Per-call profile context doesn't. Saves tokens + latency. |
| PDF upload, not integrations | LinkedIn import breaks constantly. PDF is universal and reliable. |

## Project Structure

```
src/
├── app/
│   ├── kickoff/            # 6-step onboarding wizard
│   ├── prep/               # prep brief list + new + detail
│   ├── resume/             # base resume editor
│   ├── resume/tailor/      # JD -> tailored diff with accept/reject
│   └── page.tsx            # dashboard
├── components/
│   ├── ResumeUpload.tsx    # PDF/text uploader
│   └── ui/                 # shadcn primitives
└── lib/
    ├── claude.ts           # cached Anthropic call wrapper
    ├── db.ts               # SQLite + migrations
    └── commands/           # server actions (kickoff, prep, resume)
```

## Author

Built as a side project to solve my own job search frustration, and to demonstrate end-to-end product thinking from problem identification through shipped, working software.
