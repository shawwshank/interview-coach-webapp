import { redirect } from "next/navigation";
import { getProfile } from "@/lib/db";
import { getUserId } from "@/lib/user";
import ResumeEditor from "./ResumeEditor";

export const dynamic = "force-dynamic";
export const metadata = { title: "Base Resume" };

export default async function ResumePage() {
  const userId = await getUserId();
  const profile = getProfile(userId);
  if (!profile) redirect("/kickoff");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Base Resume</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          The single source of truth that gets tailored. Edit freely; nothing is auto-tailored.
        </p>
      </div>
      <ResumeEditor initial={profile.resume_raw ?? ""} />
    </div>
  );
}
