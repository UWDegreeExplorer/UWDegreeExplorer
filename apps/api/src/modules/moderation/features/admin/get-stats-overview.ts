/** GET /admin/stats/overview — headline counts for the dashboard. */
import { Router, type IRouter } from "express";
import { db, usersTable, postsTable, commentsTable, reportsTable } from "@workspace/db";
import { and, count, eq, sql } from "drizzle-orm";
import { flaggedPostIds, flaggedCommentIds, startOfToday } from "../../infrastructure/read-models/common";

const router: IRouter = Router();

async function statsOverview() {
  const today = startOfToday();
  const one = async (q: Promise<Array<{ value: number }>>) => Number((await q)[0]?.value ?? 0);
  const [totalUsers, blockedUsers, newUsersToday, totalPosts, postsToday, hiddenPosts, flaggedPosts, totalComments, commentsToday, flaggedComments, openReports] =
    await Promise.all([
      one(db.select({ value: count() }).from(usersTable)),
      one(db.select({ value: count() }).from(usersTable).where(eq(usersTable.status, "blocked"))),
      one(db.select({ value: count() }).from(usersTable).where(sql`${usersTable.createdAt} >= ${today}`)),
      one(db.select({ value: count() }).from(postsTable)),
      one(db.select({ value: count() }).from(postsTable).where(sql`${postsTable.createdAt} >= ${today}`)),
      one(db.select({ value: count() }).from(postsTable).where(eq(postsTable.status, "hidden"))),
      one(db.select({ value: count() }).from(postsTable).where(and(eq(postsTable.status, "visible"), sql`${postsTable.id} IN ${flaggedPostIds}`))),
      one(db.select({ value: count() }).from(commentsTable)),
      one(db.select({ value: count() }).from(commentsTable).where(sql`${commentsTable.createdAt} >= ${today}`)),
      one(db.select({ value: count() }).from(commentsTable).where(and(eq(commentsTable.status, "visible"), sql`${commentsTable.id} IN ${flaggedCommentIds}`))),
      one(db.select({ value: count() }).from(reportsTable).where(eq(reportsTable.status, "pending"))),
    ]);
  return {
    totalUsers,
    activeUsers: totalUsers - blockedUsers,
    blockedUsers,
    newUsersToday,
    totalPosts,
    postsToday,
    hiddenPosts,
    flaggedPosts,
    totalComments,
    commentsToday,
    flaggedComments,
    openReports,
  };
}

router.get("/admin/stats/overview", async (_req, res) => {
  res.json(await statsOverview());
});

export default router;
