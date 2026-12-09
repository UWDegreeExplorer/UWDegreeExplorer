import { Router, type IRouter } from "express";
import { db, postsTable, commentsTable } from "@workspace/db";
import { eq, sql, and } from "drizzle-orm";
import { visiblePosts, visibleComments } from "../infrastructure/visibility-filters";
import { postEngagementCounts, postIsBookmarkedBy, postIsLikedBy } from "../infrastructure/post-counters";
import { requireAuth, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

// GET /api/posts/activity - Unified feed of user's posts and comments
router.get("/posts/activity", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const userPosts = await db
    .select({
      id: postsTable.id,
      postId: postsTable.id,
      section: postsTable.section,
      title: postsTable.title,
      content: postsTable.body,
      isAnonymous: postsTable.isAnonymous,
      authorName: postsTable.authorNameSnapshot,
      createdAt: postsTable.createdAt,
      type: sql<string>`'post'`,
      ...postEngagementCounts(),
      isBookmarked: postIsBookmarkedBy(userId),
      isLiked: postIsLikedBy(userId),
    })
    .from(postsTable)
    .where(and(eq(postsTable.authorId, userId), visiblePosts()));

  const userComments = await db
    .select({
      id: commentsTable.id,
      postId: commentsTable.postId,
      section: postsTable.section,
      title: postsTable.title,
      content: commentsTable.body,
      isAnonymous: commentsTable.isAnonymous,
      authorName: commentsTable.authorNameSnapshot,
      createdAt: commentsTable.createdAt,
      type: sql<string>`'comment'`,
      ...postEngagementCounts(),
      isBookmarked: postIsBookmarkedBy(userId),
      isLiked: postIsLikedBy(userId),
    })
    .from(commentsTable)
    .leftJoin(postsTable, eq(commentsTable.postId, postsTable.id))
    .where(and(eq(commentsTable.authorId, userId), visibleComments()));

  const combined = [...userPosts, ...userComments].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
  );

  res.json(combined.map(item => ({
    ...item,
    commentCount: Number(item.commentCount),
    bookmarkCount: Number(item.bookmarkCount),
    likeCount: Number(item.likeCount),
    isBookmarked: Boolean(item.isBookmarked),
    isLiked: Boolean(item.isLiked),
    createdAt: item.createdAt.toISOString()
  })));
});

export default router;
