import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import ReactMarkdown from "react-markdown";
import { db } from "@/lib/db";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";

type CompanyRow = {
  id: number;
  name: string;
  jd_text: string | null;
  prep_brief_md: string | null;
  created_at: string;
};

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const row = db()
    .prepare("SELECT name FROM companies WHERE id = ?")
    .get(Number(id)) as { name: string } | undefined;
  return { title: row ? `Prep · ${row.name}` : "Prep" };
}

export default async function PrepBriefPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const row = db()
    .prepare("SELECT * FROM companies WHERE id = ?")
    .get(Number(id)) as CompanyRow | undefined;

  if (!row) notFound();

  return (
    <article className="space-y-6">
      <Link
        href="/prep"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" /> All briefs
      </Link>

      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{row.name}</h1>
        <p className="mt-1 text-xs text-muted-foreground">
          {new Date(row.created_at).toLocaleString()}
        </p>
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
