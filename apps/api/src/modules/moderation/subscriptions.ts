/** Keeps the report queue consistent when content disappears elsewhere. */
import { reportsTable } from "@workspace/db";
import { and, eq, inArray } from "drizzle-orm";
import { subscribe } from "../../shared/events/event-bus";

let registered = false;

export function registerModerationSubscriptions(): void {
  if (registered) return;
  registered = true;

  subscribe("forum.post-deleting", async (e, { db }) => {
    await db
      .update(reportsTable)
      .set({ status: "resolved" })
      .where(and(eq(reportsTable.targetType, "post"), eq(reportsTable.targetId, e.postId)));

    if (e.commentIds.length > 0) {
      await db
        .update(reportsTable)
        .set({ status: "resolved" })
        .where(and(eq(reportsTable.targetType, "comment"), inArray(reportsTable.targetId, e.commentIds)));
    }
  });
}
