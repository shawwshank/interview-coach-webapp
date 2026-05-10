import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { getProfile } from "@/lib/db";
import { getUserId } from "@/lib/user";
import PrepForm from "./PrepForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "New Prep Brief" };

export default async function NewPrepPage() {
  const userId = await getUserId();
  if (!getProfile(userId)) redirect("/kickoff");
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href="/prep"
        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition-colors hover:text-foreground"
      >
        <ChevronLeft className="h-4 w-4" /> All briefs
      </Link>
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">New Prep Brief</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Paste a JD. The brief is grounded in your kickoff profile.
        </p>
      </div>
      <PrepForm />
    </div>
  );
}
