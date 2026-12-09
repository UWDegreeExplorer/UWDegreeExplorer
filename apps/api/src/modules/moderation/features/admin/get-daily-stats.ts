/** GET /admin/stats/daily — posts, comments and sign-ups per day. */
import { Router, type IRouter } from "express";
import { db, usersTable, postsTable, commentsTable } from "@workspace/db";
import { count, sql } from "drizzle-orm";

const router: IRouter = Router();

/** Posts, comments and sign-ups per day for the last `days` days (oldest first). */
async function dailyStats(days = 14) {
  const series = async (table: any, column: any) => {
    const rows = await db
      .select({ day: sql<string>`to_char(date_trunc('day', ${column}), 'YYYY-MM-DD')`, value: count() })
      .from(table)
      .where(sql`${column} >= now() - make_interval(days => ${days})`)
      .groupBy(sql`1`);
    return new Map(rows.map((r) => [r.day, Number(r.value)]));
  };
  const [posts, comments, signups] = await Promise.all([
    series(postsTable, postsTable.createdAt),
    series(commentsTable, commentsTable.createdAt),
    series(usersTable, usersTable.createdAt),
  ]);
  const out = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86_400_000).toISOString().slice(0, 10);
    out.push({ date: d, posts: posts.get(d) ?? 0, comments: comments.get(d) ?? 0, signups: signups.get(d) ?? 0 });
  }
  return out;
}

router.get("/admin/stats/daily", async (_req, res) => {
  res.json(await dailyStats());
});

export default router;
