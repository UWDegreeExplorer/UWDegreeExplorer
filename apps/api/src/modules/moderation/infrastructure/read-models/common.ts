/**
 * Shared pieces of the admin read side (CQRS query models).
 *
 * Read models may join tables owned by other modules; writes always go
 * through the owning module's public API.
 */
import { db, usersTable, reportsTable } from "@workspace/db";
import { and, count, eq, inArray, sql, type SQL } from "drizzle-orm";

export type UserRow = typeof usersTable.$inferSelect;
export const iso = (d: Date | null | undefined) => (d ? d.toISOString() : null);

export const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

export function authorSummary(u: UserRow | null) {
  if (!u) return { id: 0, name: "Deleted User", handle: "deleted", avatarUrl: null, status: "active" };
  return { id: u.id, name: u.displayName, handle: u.username, avatarUrl: u.avatarUrl, status: u.status };
}

/** Open (pending)report counts per target id. */
export async function openReportCounts(targetType: "post" | "comment", ids: number[]): Promise<Map<number, number>> {
  if (ids.length === 0) return new Map();
  const rows = await db
    .select({ id: reportsTable.targetId, value: count() })
    .from(reportsTable)
    .where(and(eq(reportsTable.targetType, targetType), eq(reportsTable.status, "pending"), inArray(reportsTable.targetId, ids)))
    .groupBy(reportsTable.targetId);
  return new Map(rows.map((r) => [r.id, Number(r.value)]));
}

export async function countBy(column: any, table: any, ids: number[], extra?: SQL): Promise<Map<number, number>> {
  if (ids.length === 0) return new Map();
  const rows = await db
    .select({ id: column, value: count() })
    .from(table)
    .where(extra ? and(inArray(column, ids), extra) : inArray(column, ids))
    .groupBy(column);
  return new Map(rows.map((r: any) => [Number(r.id), Number(r.value)]));
}

export const flaggedPostIds = sql`(SELECT target_id FROM ${reportsTable} WHERE target_type = 'post' AND status = 'pending')`;
export const flaggedCommentIds = sql`(SELECT target_id FROM ${reportsTable} WHERE target_type = 'comment' AND status = 'pending')`;
