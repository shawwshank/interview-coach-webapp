import { redirect } from "next/navigation";
import { getProfile } from "@/lib/db";
import KickoffWizard from "./KickoffWizard";

export const dynamic = "force-dynamic";
export const metadata = { title: "Kickoff" };

export default function KickoffPage() {
  if (getProfile()) redirect("/");
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-8 space-y-2 text-center">
        <h1 className="text-3xl font-semibold tracking-tight">Let's get you set up</h1>
        <p className="text-sm text-muted-foreground">
          Six questions. About two minutes. Everything stays on your machine.
        </p>
      </div>
      <KickoffWizard />
    </div>
  );
}
