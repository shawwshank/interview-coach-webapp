import { notFound } from "next/navigation";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { db } from "@/lib/db";
import { getUserId } from "@/lib/user";
import type { TailorChange } from "@/lib/commands/resume";
import type { Usage } from "@/lib/cost";
import CallStats from "@/components/CallStats";
import TailorView from "./TailorView";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return { title: `Tailoring #${id}` };
}

type Row = {
  id: number;
  jd_text: string;
  resume_before: string;
  resume_after: string;
  changes_json: string;
  accepted_changes_json: string | null;
  usage_json: string | null;
  duration_ms: number | null;
  created_at: string;
};

export default async function TailoringPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = await getUserId();
  const row = db()
    .prepare("SELECT * FROM resume_tailorings WHERE id = ? AND user_id = ?")
    .get(Number(id), userId) as Row | undefined;
  if (!row) notFound();

  const changes: TailorChange[] = JSON.parse(row.changes_json);
  const accepted: string[] = JSON.parse(row.accepted_changes_json ?? "[]");

  return (
    <div className="space-y-4">
      <Link
        href="/resume/tailor"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" /> All tailorings
      </Link>
      <div className="space-y-3">
        <h1 className="text-2xl font-semibold tracking-tight">Tailoring #{row.id}</h1>
        <p className="text-xs text-muted-foreground">
          {new Date(row.created_at).toLocaleString()} · {changes.length} change
          {changes.length === 1 ? "" : "s"}
        </p>
        <CallStats
          usage={row.usage_json ? (JSON.parse(row.usage_json) as Usage) : null}
          durationMs={row.duration_ms}
        />
      </div>

      <TailorView
        tailoringId={row.id}
        before={row.resume_before}
        after={row.resume_after}
        changes={changes}
        initialAccepted={accepted}
        jdText={row.jd_text}
      />
    </div>
  );
}
