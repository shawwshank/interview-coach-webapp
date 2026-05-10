import { cookies } from "next/headers";
import { claimOrphanedData } from "@/lib/db";

let _claimed = false;

export async function getUserId(): Promise<string> {
  const store = await cookies();
  const uid = store.get("coach_uid")?.value;
  if (!uid) throw new Error("No coach_uid cookie — proxy should have set one.");

  if (!_claimed) {
    _claimed = true;
    claimOrphanedData(uid);
  }

  return uid;
}
