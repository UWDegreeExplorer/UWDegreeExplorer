import { Router, type IRouter } from "express";
import { db, postsTable, commentsTable, usersTable } from "@workspace/db";
import { publish } from "../../../shared/events/event-bus";
import { eq } from "drizzle-orm";
import { CreateCommentBody } from "@workspace/api-zod";
import { authorNameSnapshot as toAuthorNameSnapshot } from "../domain/author-display";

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

  const authorNameSnapshot = toAuthorNameSnapshot(anonymous, realName);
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

  let parentCommentAuthorId: number | null = null;
  if (parentId) {
    const [parentComment] = await db
      .select({ authorId: commentsTable.authorId })
      .from(commentsTable)
      .where(eq(commentsTable.id, parentId))
      .limit(1);
    parentCommentAuthorId = parentComment?.authorId ?? null;
  }

  await publish("forum.comment-created", {
    commentId: comment.id,
    postId,
    postTitle: post?.title ?? null,
    postAuthorId: post?.authorId ?? null,
    parentCommentAuthorId,
    commenterId: userId,
    actorId: effectiveAnonymous ? null : userId,
    actorName: authorNameSnapshot,
  });

  res.json({
    ...comment,
    authorName: comment.authorNameSnapshot,
    createdAt: comment.createdAt.toISOString(),
  });
});

export default router;
