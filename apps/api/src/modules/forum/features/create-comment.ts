import { Router, type IRouter } from "express";
import { db, postsTable, commentsTable, usersTable, notificationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { CreateCommentBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.post("/posts/:id/comments", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  const postId = parseInt(req.params.id);
  const parsed = CreateCommentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid comment data" });
    return;
  }
  const { body, anonymous, parentId } = parsed.data;

  let realName: string | null = null;
  if (userId) {
    const [u] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);
    realName = u?.displayName ?? null;
  }

  const authorNameSnapshot = anonymous ? "Anonymous" : (realName || "Unknown User");
  const effectiveAnonymous = !!anonymous;

  const [comment] = await db
    .insert(commentsTable)
    .values({
      postId,
      parentId: parentId || null,
      authorId: userId,
      authorNameSnapshot,
      isAnonymous: effectiveAnonymous,
      body,
    })
    .returning();

  await db
    .update(postsTable)
    .set({ lastActivityAt: new Date() })
    .where(eq(postsTable.id, postId));

  const [post] = await db
    .select()
    .from(postsTable)
    .where(eq(postsTable.id, postId))
    .limit(1);

  // Collect user IDs to notify to avoid duplicates
  const notifiedUserIds = new Set<number>();
  notifiedUserIds.add(userId); // Don't notify the person who commented

  if (post && post.authorId && !notifiedUserIds.has(post.authorId)) {
    await db.insert(notificationsTable).values({
      userId: post.authorId,
      actorId: effectiveAnonymous ? null : userId,
      actorName: authorNameSnapshot,
      type: "reply_to_post",
      postId: post.id,
      postTitle: post.title,
      commentId: comment.id,
    });
    notifiedUserIds.add(post.authorId);
  }

  if (parentId) {
    const [parentComment] = await db
      .select()
      .from(commentsTable)
      .where(eq(commentsTable.id, parentId))
      .limit(1);
    if (parentComment && parentComment.authorId && !notifiedUserIds.has(parentComment.authorId)) {
      await db.insert(notificationsTable).values({
        userId: parentComment.authorId,
        actorId: effectiveAnonymous ? null : userId,
        actorName: authorNameSnapshot,
        type: "reply_to_comment",
        postId: postId,
        postTitle: post?.title || "Post",
        commentId: comment.id,
      });
      notifiedUserIds.add(parentComment.authorId);
    }
  }

  res.json({
    ...comment,
    authorName: comment.authorNameSnapshot,
    createdAt: comment.createdAt.toISOString(),
  });
});

export default router;
