import { redirect } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Wand2 } from "lucide-react";
import { db, getProfile } from "@/lib/db";
import { getUserId } from "@/lib/user";
import { Card, CardContent } from "@/components/ui/card";
import TailorForm from "./TailorForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Resume Tailor" };

type Row = { id: number; created_at: string; jd_text: string };

export default async function TailorIndexPage() {
  const userId = await getUserId();
  const profile = getProfile(userId);
  if (!profile) redirect("/kickoff");

  const recent = db()
    .prepare("SELECT id, created_at, jd_text FROM resume_tailorings WHERE user_id = ? ORDER BY id DESC LIMIT 10")
    .all(userId) as Row[];

  const noResume = !profile.resume_raw?.trim();

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Resume Tailor</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Paste a JD. Get a tailored resume with a JD-grounded rationale for every change.
        </p>
      </div>

      {noResume && (
        <Card className="border-amber-300 bg-amber-50">
          <CardContent className="flex items-start gap-3 pt-6">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div className="flex-1 text-sm text-amber-900">
              You don't have a base resume yet.{" "}
              <Link href="/resume" className="font-medium underline underline-offset-4">
                Add one first
              </Link>
              .
            </div>
          </CardContent>
        </Card>
      )}

      <TailorForm disabled={noResume} />

      {recent.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-sm font-medium text-muted-foreground uppercase tracking-wider">
            Recent tailorings
          </h2>
          <Card>
            <CardContent className="p-0">
              <ul className="divide-y divide-border">
                {recent.map((r) => (
                  <li key={r.id}>
                    <Link
                      href={`/resume/tailor/${r.id}`}
                      className="flex items-center justify-between gap-4 px-6 py-3 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Wand2 className="h-4 w-4 shrink-0 text-muted-foreground" />
                        <span className="truncate text-sm">
                          {r.jd_text.slice(0, 80).replace(/\s+/g, " ")}…
                        </span>
                      </div>
                      <span className="ml-4 shrink-0 text-xs text-muted-foreground">
                        {new Date(r.created_at).toLocaleString()}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </CardContent>
          </Card>
        </section>
      )}
    </div>
  );
}
