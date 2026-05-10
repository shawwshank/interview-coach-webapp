import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { db } from "@/lib/db";
import { getUserId } from "@/lib/user";
import { Card, CardContent } from "@/components/ui/card";
import CallStats from "@/components/CallStats";
import type { Usage } from "@/lib/cost";

export const dynamic = "force-dynamic";

type CompanyRow = {
  id: number;
  name: string;
  jd_text: string | null;
  prep_brief_md: string | null;
  usage_json: string | null;
  duration_ms: number | null;
  created_at: string;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = await getUserId();
  const row = db()
    .prepare("SELECT name FROM companies WHERE id = ? AND user_id = ?")
    .get(Number(id), userId) as { name: string } | undefined;
  return { title: row ? `Prep · ${row.name}` : "Prep" };
}

export default async function PrepBriefPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = await getUserId();
  const row = db()
    .prepare("SELECT * FROM companies WHERE id = ? AND user_id = ?")
    .get(Number(id), userId) as CompanyRow | undefined;

  if (!row) notFound();

  return (
    <article className="space-y-6">
      <Link
        href="/prep"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" /> All briefs
      </Link>

      <div className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-tight">{row.name}</h1>
        <p className="text-xs text-muted-foreground">
          {new Date(row.created_at).toLocaleString()}
        </p>
        <CallStats
          usage={row.usage_json ? (JSON.parse(row.usage_json) as Usage) : null}
          durationMs={row.duration_ms}
        />
      </div>

      <Card>
        <CardContent className="prose prose-zinc prose-sm max-w-none p-8">
          <ReactMarkdown>{row.prep_brief_md ?? "(empty)"}</ReactMarkdown>
        </CardContent>
      </Card>

      {row.jd_text && (
        <details className="group">
          <summary className="cursor-pointer rounded-lg border border-border bg-card px-4 py-3 text-sm font-medium transition-colors hover:bg-muted/50">
            Job description
          </summary>
          <Card className="mt-2">
            <CardContent className="pt-6">
              <pre className="whitespace-pre-wrap font-mono text-xs text-muted-foreground">
                {row.jd_text}
              </pre>
            </CardContent>
          </Card>
        </details>
      )}
    </article>
  );
}
