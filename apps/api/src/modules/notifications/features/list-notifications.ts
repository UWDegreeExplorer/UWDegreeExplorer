import { Router, type IRouter } from "express";
import { db, notificationsTable, usersTable, postsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";

const router: IRouter = Router();

// Get notifications
router.get("/notifications", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  const rows = await db
    .select({
      id: notificationsTable.id,
      type: notificationsTable.type,
      postId: notificationsTable.postId,
      postTitle: postsTable.title,
      savedPostTitle: notificationsTable.postTitle,
      actorName: usersTable.displayName,
      savedActorName: notificationsTable.actorName,
      commentId: notificationsTable.commentId,
      connectRequestId: notificationsTable.connectRequestId,
      conversationId: notificationsTable.conversationId,
      metadata: notificationsTable.metadata,
      isRead: notificationsTable.isRead,
      createdAt: notificationsTable.createdAt,
    })
    .from(notificationsTable)
    .leftJoin(postsTable, eq(notificationsTable.postId, postsTable.id))
    .leftJoin(usersTable, eq(notificationsTable.actorId, usersTable.id))
    .where(eq(notificationsTable.userId, userId))
    .orderBy(desc(notificationsTable.createdAt))
    .limit(50);

  res.json(rows.map(r => ({
    ...r,
    postTitle: r.postTitle || r.savedPostTitle || "Deleted Post",
    actorName: r.actorName || r.savedActorName || "Anonymous",
    createdAt: r.createdAt.toISOString(),
    postDeleted: !r.postTitle
  })));
});

export default router;
