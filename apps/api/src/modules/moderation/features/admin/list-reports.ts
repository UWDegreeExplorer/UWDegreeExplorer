/** GET /admin/reports — the report queue, newest first. */
import { Router, type IRouter } from "express";
import { db, usersTable, postsTable, commentsTable, reportsTable } from "@workspace/db";
import { desc, eq, sql } from "drizzle-orm";

const router: IRouter = Router();

async function listReports() {
  return db
    .select({
      id: reportsTable.id,
      targetType: reportsTable.targetType,
      targetId: reportsTable.targetId,
      reason: reportsTable.reason,
      details: reportsTable.details,
      status: reportsTable.status,
      createdAt: reportsTable.createdAt,
      reporter: { username: usersTable.username, displayName: usersTable.displayName },
      post: { id: postsTable.id, title: postsTable.title },
      comment: { id: commentsTable.id, body: commentsTable.body },
    })
    .from(reportsTable)
    .innerJoin(usersTable, eq(usersTable.id, reportsTable.reporterId))
    .leftJoin(postsTable, sql`${reportsTable.targetType} = 'post' AND ${postsTable.id} = ${reportsTable.targetId}`)
    .leftJoin(commentsTable, sql`${reportsTable.targetType} = 'comment' AND ${commentsTable.id} = ${reportsTable.targetId}`)
    .orderBy(desc(reportsTable.createdAt));
}

router.get("/admin/reports", async (_req, res) => {
  res.json(await listReports());
});

export default router;
