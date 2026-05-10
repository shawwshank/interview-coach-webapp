import { cookies } from "next/headers";
import { deleteOrphanedData } from "@/lib/db";

let _cleaned = false;

export async function getUserId(): Promise<string> {
  const store = await cookies();
  const uid = store.get("coach_uid")?.value;
  if (!uid) throw new Error("No coach_uid cookie — proxy should have set one.");

  if (!_cleaned) {
    _cleaned = true;
    deleteOrphanedData();
  }

  return uid;
}
