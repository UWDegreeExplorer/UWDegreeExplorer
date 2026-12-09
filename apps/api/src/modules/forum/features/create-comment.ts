import { Router, type IRouter } from "express";
import { db, postsTable, commentsTable } from "@workspace/db";
import { publish } from "../../../shared/events/event-bus";
import { and, eq } from "drizzle-orm";
import { CreateCommentBody } from "@workspace/api-zod";
import { findAccount } from "../../identity/public";
import { authorNameSnapshot as toAuthorNameSnapshot } from "../domain/author-display";
import { requireAuth, currentUserId } from "../../access/public";
import { idParam, parseBody } from "../../../shared/http/request";
import { badRequest, notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

router.post("/posts/:id/comments", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const postId = idParam(req, "id", "Invalid post ID");

  const input = parseBody(CreateCommentBody, req, "Invalid comment data");
  const { body, anonymous, parentId } = input;

  const [post] = await db
    .select({ id: postsTable.id, title: postsTable.title, authorId: postsTable.authorId, status: postsTable.status })
    .from(postsTable)
    .where(eq(postsTable.id, postId))
    .limit(1);

  if (!post || post.status === "hidden") throw notFound("Post not found");

  let parentCommentAuthorId: number | null = null;
  if (parentId) {
    const [parentComment] = await db
      .select({ authorId: commentsTable.authorId, postId: commentsTable.postId })
      .from(commentsTable)
      .where(and(eq(commentsTable.id, parentId), eq(commentsTable.postId, postId)))
      .limit(1);
    if (!parentComment) throw badRequest("Invalid parent comment");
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
