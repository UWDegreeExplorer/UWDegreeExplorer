import { db, postsTable, commentsTable } from "@workspace/db";
import { count, sql } from "drizzle-orm";
import { SECTION_LABELS, SECTION_ORDER } from "../../../forum/public";
import { startOfToday } from "./common";

export async function sectionStats() {
  const today = startOfToday();
  const rows = await db
    .select({
      section: postsTable.section,
      postCount: count(),
      commentCount: sql<number>`COALESCE(SUM((SELECT COUNT(*) FROM ${commentsTable} WHERE post_id = ${postsTable.id})), 0)`,
      activeToday: sql<number>`COUNT(*) FILTER (WHERE ${postsTable.lastActivityAt} >= ${today})`,
    })
    .from(postsTable)
    .groupBy(postsTable.section);
  const by = new Map(rows.map((r) => [r.section, r]));
  return SECTION_ORDER.map((section) => ({
    section,
    label: SECTION_LABELS[section]!,
    postCount: Number(by.get(section)?.postCount ?? 0),
    commentCount: Number(by.get(section)?.commentCount ?? 0),
    activeToday: Number(by.get(section)?.activeToday ?? 0),
  }));
}
