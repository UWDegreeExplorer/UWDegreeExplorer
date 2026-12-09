import { Router, type IRouter } from "express";
import { idParam } from "../../../shared/http/request";
import { db, postsTable, commentsTable, usersTable, postViewsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { snapshotAuthorName, visibleAuthorId } from "../domain/author-display";
import { canRemoveContent, canViewPost } from "../domain/content-visibility";
import { visibleComments } from "../infrastructure/visibility-filters";
import {
  commentIsLikedBy,
  commentLikeCount,
  postBookmarkCount,
  postIsBookmarkedBy,
  postIsLikedBy,
  postLikeCount,
} from "../infrastructure/post-counters";
import { optionalViewer } from "../../access/public";
import { notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

router.get("/posts/:id", async (req, res) => {
  const id = idParam(req);

  const viewer = optionalViewer(req);

  const [postData] = await db
    .select({
      post: postsTable,
      isStudentVerified: usersTable.isStudentVerified,
    })
    .from(postsTable)
    .leftJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(eq(postsTable.id, id))
    .limit(1);
  const post = postData ? { ...postData.post, isStudentVerified: postData.isStudentVerified } : null;

  if (!post || !canViewPost(post, { id: viewer?.id ?? null, isAdmin: viewer?.isAdmin ?? false })) throw notFound("Post not found");

  if (viewer) {
    await db
      .insert(postViewsTable)
      .values({ userId: viewer.id, postId: id, viewedAt: new Date() })
      .onConflictDoUpdate({
        target: [postViewsTable.userId, postViewsTable.postId],
        set: { viewedAt: new Date() },
      });
  }

  const comments = await db
    .select({
      comment: commentsTable,
      isStudentVerified: usersTable.isStudentVerified,
      likeCount: commentLikeCount(),
      isLiked: commentIsLikedBy(viewer?.id),
    })
    .from(commentsTable)
    .leftJoin(usersTable, eq(commentsTable.authorId, usersTable.id))
    .where(and(eq(commentsTable.postId, id), visibleComments()))
    .orderBy(commentsTable.createdAt);

  const [engagement] = await db
    .select({
      bookmarkCount: postBookmarkCount(),
      isBookmarked: postIsBookmarkedBy(viewer?.id),
      likeCount: postLikeCount(),
      isLiked: postIsLikedBy(viewer?.id),
    })
    .from(postsTable)
    .where(eq(postsTable.id, id));

  res.json({
    post: {
      ...post,
      bookmarkCount: engagement?.bookmarkCount ?? 0,
      isBookmarked: Boolean(engagement?.isBookmarked),
      likeCount: engagement?.likeCount ?? 0,
      isLiked: Boolean(engagement?.isLiked),
      authorId: visibleAuthorId(post, viewer),
      authorName: snapshotAuthorName(post),
      createdAt: post.createdAt.toISOString(),
      canDelete: canRemoveContent(post, viewer),
    },
    comments: comments.map(({ comment, isStudentVerified, likeCount, isLiked }) => ({
      ...comment,
      isStudentVerified,
      likeCount,
      isLiked: Boolean(isLiked),
      authorId: visibleAuthorId(comment, viewer),
      authorName: snapshotAuthorName(comment),
      createdAt: comment.createdAt.toISOString(),
    })),
  });
});

export default router;
