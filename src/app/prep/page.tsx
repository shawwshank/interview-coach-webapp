import Link from "next/link";
import { Plus, FileText } from "lucide-react";
import { db } from "@/lib/db";
import { getUserId } from "@/lib/user";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const dynamic = "force-dynamic";
export const metadata = { title: "Prep Briefs" };

type CompanyRow = {
  id: number;
  name: string;
  created_at: string;
};

export default async function PrepPage() {
  const userId = await getUserId();
  const rows = db()
    .prepare("SELECT id, name, created_at FROM companies WHERE user_id = ? ORDER BY id DESC")
    .all(userId) as CompanyRow[];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Prep Briefs</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Company + JD in, deeply-researched prep brief out.
          </p>
        </div>
        <Link href="/prep/new" className={buttonVariants()}>
          <Plus className="h-4 w-4" />
          New brief
        </Link>
      </div>

      {rows.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center gap-3 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <FileText className="h-5 w-5 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">No briefs yet.</p>
            <Link href="/prep/new" className={buttonVariants({ variant: "outline" })}>
              Create your first brief
            </Link>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <ul className="divide-y divide-border">
              {rows.map((c) => (
                <li key={c.id}>
                  <Link
                    href={`/prep/${c.id}`}
                    className="flex items-center justify-between gap-4 px-6 py-4 transition-colors hover:bg-muted/50"
                  >
                    <span className="font-medium">{c.name}</span>
                    <span className="text-xs text-muted-foreground">
                      {new Date(c.created_at).toLocaleString()}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
