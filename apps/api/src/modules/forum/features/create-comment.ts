import { Router, type IRouter } from "express";
import { db, postsTable, commentsTable } from "@workspace/db";
import { publish } from "../../../shared/events/event-bus";
import { and, eq } from "drizzle-orm";
import { CreateCommentBody } from "@workspace/api-zod";
import { findAccount } from "../../identity/public";
import { authorNameSnapshot as toAuthorNameSnapshot } from "../domain/author-display";
import { requireAuth, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

router.post("/posts/:id/comments", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const postId = Number(req.params.id);
  if (!Number.isInteger(postId) || postId <= 0) {
    res.status(400).json({ message: "Invalid post ID" });
    return;
  }

  const parsed = CreateCommentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid comment data" });
    return;
  }
  const { body, anonymous, parentId } = parsed.data;

  const [post] = await db
    .select({ id: postsTable.id, title: postsTable.title, authorId: postsTable.authorId, status: postsTable.status })
    .from(postsTable)
    .where(eq(postsTable.id, postId))
    .limit(1);

  if (!post || post.status === "hidden") {
    res.status(404).json({ message: "Post not found" });
    return;
  }

  let parentCommentAuthorId: number | null = null;
  if (parentId) {
    const [parentComment] = await db
      .select({ authorId: commentsTable.authorId, postId: commentsTable.postId })
      .from(commentsTable)
      .where(and(eq(commentsTable.id, parentId), eq(commentsTable.postId, postId)))
      .limit(1);
    if (!parentComment) {
      res.status(400).json({ message: "Invalid parent comment" });
      return;
    }
    parentCommentAuthorId = parentComment.authorId ?? null;
  }

  const account = await findAccount(userId);
  const realName = account?.displayName ?? null;
  const authorNameSnapshot = toAuthorNameSnapshot(anonymous, realName);
  const effectiveAnonymous = !!anonymous;

  const comment = await db.transaction(async (tx) => {
    const [created] = await tx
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

    await tx
      .update(postsTable)
      .set({ lastActivityAt: new Date() })
      .where(eq(postsTable.id, postId));

    await publish(
      "forum.comment-created",
      {
        commentId: created.id,
        postId,
        postTitle: post.title,
        postAuthorId: post.authorId,
        parentCommentAuthorId,
        commenterId: userId,
        actorId: effectiveAnonymous ? null : userId,
        actorName: authorNameSnapshot,
      },
      { db: tx },
    );

    return created;
  });

  res.json({
    ...comment,
    authorName: comment.authorNameSnapshot,
    createdAt: comment.createdAt.toISOString(),
  });
});

export default router;
