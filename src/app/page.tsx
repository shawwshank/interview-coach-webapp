import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight, FileText, Target, Wand2 } from "lucide-react";
import { db, getProfile } from "@/lib/db";
import { getUserId } from "@/lib/user";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export const dynamic = "force-dynamic";
export const metadata = { title: "Dashboard" };

type CompanyRow = { id: number; name: string; created_at: string };
type TailoringRow = { id: number; jd_text: string; created_at: string };

function parseList(s: string | null): string[] {
  if (!s) return [];
  try {
    const v = JSON.parse(s);
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
}

export default async function Home() {
  const userId = await getUserId();
  const profile = getProfile(userId);
  if (!profile) redirect("/kickoff");

  const companies = db()
    .prepare("SELECT id, name, created_at FROM companies WHERE user_id = ? ORDER BY id DESC LIMIT 5")
    .all(userId) as CompanyRow[];
  const tailorings = db()
    .prepare("SELECT id, jd_text, created_at FROM resume_tailorings WHERE user_id = ? ORDER BY id DESC LIMIT 5")
    .all(userId) as TailoringRow[];

  const strengths = parseList(profile.positioning_strengths);
  const concerns = parseList(profile.likely_concerns);
  const gaps = parseList(profile.career_narrative_gaps);
  const seeds = parseList(profile.story_seeds);

  return (
    <div className="space-y-12">
      <section className="space-y-3">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {profile.target_roles && (
            <Badge variant="secondary" className="font-normal">
              {profile.target_roles}
            </Badge>
          )}
          {profile.seniority_band && (
            <Badge variant="outline" className="font-normal">
              {profile.seniority_band}
            </Badge>
          )}
          {profile.interview_timeline && (
            <Badge variant="outline" className="font-normal">
              {profile.interview_timeline}
            </Badge>
          )}
          {profile.career_transition && profile.career_transition !== "none" && (
            <Badge className="bg-amber-100 text-amber-900 hover:bg-amber-100 font-normal">
              {profile.career_transition}
            </Badge>
          )}
        </div>
        <h1 className="text-3xl font-semibold tracking-tight">Welcome back.</h1>
        <p className="text-sm text-muted-foreground">
          Pick up where you left off, or start something new.
        </p>
      </section>

      <section className="grid gap-4 sm:grid-cols-3">
        <ActionCard
          href="/resume"
          icon={<FileText className="h-5 w-5" />}
          title="Base Resume"
          desc="Edit the resume that gets tailored."
        />
        <ActionCard
          href="/resume/tailor"
          icon={<Wand2 className="h-5 w-5" />}
          title="Resume Tailor"
          desc="JD in, tailored resume + diff out."
          accent
        />
        <ActionCard
          href="/prep/new"
          icon={<Target className="h-5 w-5" />}
          title="New Prep Brief"
          desc="Prep for a company + JD."
        />
      </section>

      <section className="space-y-4">
        <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          Profile snapshot
        </h2>
        <div className="grid gap-4 lg:grid-cols-2">
          <ProfileCard title="Positioning strengths" items={strengths} tone="positive" />
          <ProfileCard title="Likely concerns" items={concerns} tone="warn" />
          <ProfileCard title="Career narrative gaps" items={gaps} tone="neutral" />
          <ProfileCard title="Story seeds" items={seeds} tone="neutral" />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <RecentList
          title="Recent prep briefs"
          emptyHref="/prep/new"
          emptyLabel="Create your first brief"
          empty="No briefs yet."
          items={companies.map((c) => ({
            href: `/prep/${c.id}`,
            primary: c.name,
            secondary: new Date(c.created_at).toLocaleString(),
          }))}
        />
        <RecentList
          title="Recent tailorings"
          emptyHref="/resume/tailor"
          emptyLabel="Tailor a resume"
          empty="No tailorings yet."
          items={tailorings.map((t) => ({
            href: `/resume/tailor/${t.id}`,
            primary: t.jd_text.slice(0, 60).replace(/\s+/g, " ") + "…",
            secondary: new Date(t.created_at).toLocaleString(),
          }))}
        />
      </section>
    </div>
  );
}

function ActionCard({
  href,
  icon,
  title,
  desc,
  accent,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  desc: string;
  accent?: boolean;
}) {
  return (
    <Link
      href={href}
      className={`group relative overflow-hidden rounded-xl border bg-card p-5 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md ${
        accent
          ? "border-zinc-900 bg-zinc-900 text-white hover:bg-zinc-800 hover:shadow-zinc-900/20"
          : "border-border hover:border-zinc-400"
      }`}
    >
      <div
        className={`mb-4 flex h-9 w-9 items-center justify-center rounded-lg ${
          accent ? "bg-white/10 text-white" : "bg-zinc-100 text-zinc-700"
        }`}
      >
        {icon}
      </div>
      <div className="flex items-center justify-between gap-2">
        <div className="font-medium">{title}</div>
        <ArrowRight
          className={`h-4 w-4 transition-transform group-hover:translate-x-0.5 ${
            accent ? "text-white" : "text-muted-foreground"
          }`}
        />
      </div>
      <div className={`mt-1 text-sm ${accent ? "text-white/70" : "text-muted-foreground"}`}>
        {desc}
      </div>
    </Link>
  );
}

function ProfileCard({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: "positive" | "warn" | "neutral";
}) {
  const dot =
    tone === "positive" ? "bg-emerald-500" : tone === "warn" ? "bg-amber-500" : "bg-zinc-400";
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent>
        {items.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nothing here yet.</p>
        ) : (
          <ul className="space-y-2.5 text-sm">
            {items.map((item, i) => (
              <li key={i} className="flex gap-2.5">
                <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${dot}`} />
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

function RecentList({
  title,
  items,
  empty,
  emptyHref,
  emptyLabel,
}: {
  title: string;
  items: { href: string; primary: string; secondary: string }[];
  empty: string;
  emptyHref: string;
  emptyLabel: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
          {title}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-0">
        {items.length === 0 ? (
          <div className="px-6 pb-6 text-sm text-muted-foreground">
            {empty}{" "}
            <Link href={emptyHref} className="font-medium text-foreground underline-offset-4 hover:underline">
              {emptyLabel}
            </Link>
            .
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {items.map((it) => (
              <li key={it.href}>
                <Link
                  href={it.href}
                  className="flex items-center justify-between gap-4 px-6 py-3 text-sm transition-colors hover:bg-muted/50"
                >
                  <span className="truncate">{it.primary}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{it.secondary}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
