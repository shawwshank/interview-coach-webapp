import Link from "next/link";
import { ArrowLeft, Brain, Cpu, Layers, Scissors, Wand2 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const metadata = { title: "About" };

export default function AboutPage() {
  return (
    <article className="mx-auto max-w-3xl space-y-12">
      <div>
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Dashboard
        </Link>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight">How this works</h1>
        <p className="mt-2 text-base text-muted-foreground">
          A side project I built to sharpen my own job search — and to see how far you
          can take a markdown spec as a product surface.
        </p>
      </div>

      <Section
        icon={<Brain className="h-4 w-4" />}
        eyebrow="The problem"
        title="ChatGPT doesn't carry context, and it doesn't show its work."
      >
        <p>
          Existing tools either don't carry context across sessions (you re-explain
          your background every time) or — like a generic ChatGPT prompt — produce a
          tailored resume without telling you <em>why</em> each edit was made. You
          end up either accepting hallucinated wins or rewriting half of what comes
          back.
        </p>
        <p>
          The bar I held this to: every change I'd accept needs a one-line rationale
          tied back to the JD. No mystery edits.
        </p>
      </Section>

      <Section
        icon={<Layers className="h-4 w-4" />}
        eyebrow="The architectural insight"
        title="The skill markdown is the source of truth. The web app is a thin stateful UI."
      >
        <p>
          The original interview coach is a Claude{" "}
          <Link
            href="https://www.anthropic.com/engineering/equipping-agents-for-the-real-world-with-agent-skills"
            className="underline underline-offset-4 hover:text-foreground"
          >
            skill
          </Link>{" "}
          — a directory of markdown files that defines the coaching protocol. Rather
          than re-encode that logic in TypeScript, the webapp loads those markdown
          files directly into the Claude system prompt at request time and caches
          them. Add a new command to the skill repo, restart the dev server, and the
          new behavior is live.
        </p>
        <p>
          That cut the build from <em>months of porting product logic</em> to{" "}
          <em>a weekend of UI</em>.
        </p>
      </Section>

      <Section
        icon={<Scissors className="h-4 w-4" />}
        eyebrow="The hard product call"
        title="22 of 25 commands didn't make the cut."
      >
        <p>
          The skill has 25 commands — analyze, mock, debrief, stories, concerns,
          questions, hype, decode, present, salary, etc. I shipped only 3:
        </p>
        <div className="my-4 flex flex-wrap gap-2 text-xs">
          <Badge variant="secondary">kickoff</Badge>
          <Badge variant="secondary">resume tailor</Badge>
          <Badge variant="secondary">prep</Badge>
        </div>
        <p>
          Each cut command was a real temptation. But three is the smallest set that
          delivers a coherent loop: <em>set up your profile</em> →{" "}
          <em>tailor for a specific role</em> → <em>walk in prepared</em>. Anything
          beyond that, the candidate can fall back to the original skill until the
          metric tells me to ship more.
        </p>
      </Section>

      <Section
        icon={<Wand2 className="h-4 w-4" />}
        eyebrow="The differentiator"
        title="Every change comes with a JD-grounded rationale."
      >
        <p>
          The model is asked to return <em>both</em> a tailored resume and a JSON
          list of changes — each with a <code>before</code>, <code>after</code>,{" "}
          <code>rationale</code>, and <code>jd_hook</code> (the JD line that
          motivated the edit).
        </p>
        <p>
          The diff UI renders one row per change. You accept or reject each one,
          then click <em>Apply accepted</em> — the final resume is reconstituted
          from the original plus only the edits you said yes to.
        </p>
        <p>
          The prompt also bakes in non-negotiables: <em>never invent metrics or
          experience</em>, <em>preserve length within ±10%</em>,{" "}
          <em>preserve voice</em>. If the JD asks for something the resume can't
          credibly support, the model emits a "structural gap" instead of
          fabricating an edit.
        </p>
      </Section>

      <Section
        icon={<Cpu className="h-4 w-4" />}
        eyebrow="Under the hood"
        title="Things I optimized for."
      >
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>Prompt caching.</strong> The skill markdown files are large
            (~30KB each). Sending them uncached on every call would be slow and
            expensive. The 4 stable refs are sent with{" "}
            <code>cache_control: ephemeral</code>; the per-call profile snapshot
            stays uncached.
          </li>
          <li>
            <strong>Single-user SQLite.</strong> No Postgres, no auth — one row in
            the <code>profile</code> table, one row per saved brief or tailoring.
            Fast to ship, easy to host on Railway with a volume.
          </li>
          <li>
            <strong>Robust output parsing.</strong> Initial design asked for one
            JSON blob with the resume embedded — broke on escape characters. Moved
            to a two-section format: Markdown resume + a small JSON changes block.
            Raw response is always logged to the <code>sessions</code> table so
            failures are debuggable.
          </li>
          <li>
            <strong>No fabrication.</strong> The tailor prompt explicitly forbids
            inventing metrics. If the JD asks for X and the resume has no X, the
            model returns a "structural gap" entry instead of hallucinating.
          </li>
        </ul>
      </Section>

      <Section
        icon={<Layers className="h-4 w-4" />}
        eyebrow="What's next"
        title="If this earns its keep, here's what I'd build."
      >
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <strong>PDF export</strong> of the tailored resume (currently
            copy-as-Markdown).
          </li>
          <li>
            <strong>Mock interview transcripts.</strong> Paste a transcript →
            scored across the rubric the skill defines.
          </li>
          <li>
            <strong>Multi-resume profiles.</strong> Different base resumes for
            different role types.
          </li>
          <li>
            <strong>Outcome tracking.</strong> Tag a tailoring with the eventual
            outcome (rejected / phone screen / onsite / offer). Use it to learn
            which patterns actually work.
          </li>
        </ul>
      </Section>
    </article>
  );
}

function Section({
  icon,
  eyebrow,
  title,
  children,
}: {
  icon: React.ReactNode;
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
        <span className="flex h-6 w-6 items-center justify-center rounded-md bg-zinc-100 text-zinc-600">
          {icon}
        </span>
        {eyebrow}
      </div>
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <Card>
        <CardContent className="prose prose-zinc prose-sm max-w-none pt-6 [&_code]:rounded [&_code]:bg-zinc-100 [&_code]:px-1 [&_code]:py-0.5 [&_code]:text-[0.85em] [&_code]:font-normal [&_code]:before:content-none [&_code]:after:content-none">
          {children}
        </CardContent>
      </Card>
    </section>
  );
}
