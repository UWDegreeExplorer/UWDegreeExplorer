/** GET /admin/stats/overview — headline counts for the dashboard. */
import { Router, type IRouter } from "express";
import { db, usersTable, postsTable, commentsTable, reportsTable } from "@workspace/db";
import { count, eq, sql, type SQL } from "drizzle-orm";
import { flaggedPostIds, flaggedCommentIds, startOfToday } from "../../infrastructure/read-models/common";

const router: IRouter = Router();

/** COUNT(*) FILTER (WHERE …): several counts over one table in a single scan. */
const countWhere = (condition: SQL) => sql<number>`count(*) filter (where ${condition})`.mapWith(Number);

async function statsOverview() {
  const today = startOfToday();
  const [[users], [posts], [comments], [reports]] = await Promise.all([
    db
      .select({
        total: count(),
        blocked: countWhere(eq(usersTable.status, "blocked")),
        newToday: countWhere(sql`${usersTable.createdAt} >= ${today}`),
      })
      .from(usersTable),
    db
      .select({
        total: count(),
        today: countWhere(sql`${postsTable.createdAt} >= ${today}`),
        hidden: countWhere(eq(postsTable.status, "hidden")),
        flagged: countWhere(sql`${postsTable.status} = 'visible' AND ${postsTable.id} IN ${flaggedPostIds}`),
      })
      .from(postsTable),
    db
      .select({
        total: count(),
        today: countWhere(sql`${commentsTable.createdAt} >= ${today}`),
        flagged: countWhere(sql`${commentsTable.status} = 'visible' AND ${commentsTable.id} IN ${flaggedCommentIds}`),
      })
      .from(commentsTable),
    db.select({ open: count() }).from(reportsTable).where(eq(reportsTable.status, "pending")),
  ]);
  return {
    totalUsers: users.total,
    activeUsers: users.total - users.blocked,
    blockedUsers: users.blocked,
    newUsersToday: users.newToday,
    totalPosts: posts.total,
    postsToday: posts.today,
    hiddenPosts: posts.hidden,
    flaggedPosts: posts.flagged,
    totalComments: comments.total,
    commentsToday: comments.today,
    flaggedComments: comments.flagged,
    openReports: reports.open,
  };
}

router.get("/admin/stats/overview", async (_req, res) => {
  res.json(await statsOverview());
});

export default router;
