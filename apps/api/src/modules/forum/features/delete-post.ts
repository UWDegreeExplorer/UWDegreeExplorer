import { Router, type IRouter } from "express";
import { db, postsTable, commentsTable, usersTable, notificationsTable, bookmarksTable, draftsTable, likesTable, reportsTable } from "@workspace/db";
import { eq, sql, and } from "drizzle-orm";

const router: IRouter = Router();

router.delete("/posts/:id", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  const id = parseInt(req.params.id);
  const [post] = await db
    .select()
    .from(postsTable)
    .where(eq(postsTable.id, id))
    .limit(1);

  if (!post) {
    res.status(404).json({ message: "Post not found" });
    return;
  }

  const [user] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.id, userId))
    .limit(1);

  if (post.authorId !== userId && !user?.isAdmin) {
    res.status(403).json({ message: "Forbidden" });
    return;
  }

  // 1. Mark reports for the post itself as resolved
  await db.update(reportsTable).set({ status: "resolved" }).where(
    and(
      eq(reportsTable.targetType, "post"),
      eq(reportsTable.targetId, id)
    )
  );

  // 2. Mark reports for all comments belonging to this post as resolved
  await db.update(reportsTable).set({ status: "resolved" }).where(
    and(
      eq(reportsTable.targetType, "comment"),
      sql`target_id IN (SELECT id FROM ${commentsTable} WHERE post_id = ${id})`
    )
  );

  // 3. Cleanup likes for all comments (MUST be before deleting comments)
  await db.delete(likesTable).where(
    sql`comment_id IN (SELECT id FROM ${commentsTable} WHERE post_id = ${id})`
  );

  // 4. Delete associated post data (Delete children/referencing tables first)
  await db.delete(notificationsTable).where(eq(notificationsTable.postId, id));
  await db.delete(likesTable).where(eq(likesTable.postId, id));
  await db.delete(bookmarksTable).where(eq(bookmarksTable.postId, id));
  await db.delete(draftsTable).where(eq(draftsTable.postId, id));
  
  // 5. Delete comments (references might have been cleared by notifications delete)
  await db.delete(commentsTable).where(eq(commentsTable.postId, id));
  
  // 6. Finally delete the post
  await db.delete(postsTable).where(eq(postsTable.id, id));

  res.json({ message: "Post deleted" });
});

export default router;
