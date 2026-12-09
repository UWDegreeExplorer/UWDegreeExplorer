/** Keeps the report queue consistent when content disappears elsewhere. */
import { commentsTable, reportsTable } from "@workspace/db";
import { and, eq, sql } from "drizzle-orm";
import { subscribe } from "../../shared/events/event-bus";

subscribe("forum.post-deleting", async (e, { db }) => {
  await db
    .update(reportsTable)
    .set({ status: "resolved" })
    .where(and(eq(reportsTable.targetType, "post"), eq(reportsTable.targetId, e.postId)));
  await db
    .update(reportsTable)
    .set({ status: "resolved" })
    .where(
      and(
        eq(reportsTable.targetType, "comment"),
        sql`target_id IN (SELECT id FROM ${commentsTable} WHERE post_id = ${e.postId})`,
      ),
    );
});
