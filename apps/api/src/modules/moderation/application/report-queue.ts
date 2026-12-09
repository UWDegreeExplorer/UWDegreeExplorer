import { reportsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import type { DbExecutor } from "../../../shared/events/event-bus";

/** Marks every pending report on a post or comment as resolved. */
export async function resolveOpenReports(executor: DbExecutor, targetType: "post" | "comment", targetId: number) {
  await executor
    .update(reportsTable)
    .set({ status: "resolved" })
    .where(and(eq(reportsTable.targetType, targetType), eq(reportsTable.targetId, targetId), eq(reportsTable.status, "pending")));
}
