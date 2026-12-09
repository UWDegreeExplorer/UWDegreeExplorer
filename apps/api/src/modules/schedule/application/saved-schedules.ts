import { db, userSchedules } from "@workspace/db";
import { eq } from "drizzle-orm";

/** Every term schedule the user has saved. `data` is the list of parsed course sections. */
export async function listSavedSchedules(userId: number) {
  return db.select().from(userSchedules).where(eq(userSchedules.userId, userId));
}
