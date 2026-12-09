import { Router, type IRouter } from "express";
import { db, postsTable, commentsTable, bookmarksTable, likesTable } from "@workspace/db";
import { eq, sql, and } from "drizzle-orm";
import { visiblePosts, visibleComments } from "../infrastructure/visibility-filters";

const router: IRouter = Router();

// GET /api/posts/activity - Unified feed of user's posts and comments
router.get("/posts/activity", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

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
      commentCount: sql<number>`(SELECT COUNT(*) FROM ${commentsTable} WHERE post_id = ${postsTable.id})`,
      bookmarkCount: sql<number>`(SELECT COUNT(*) FROM ${bookmarksTable} WHERE post_id = ${postsTable.id})`,
      likeCount: sql<number>`(SELECT COUNT(*) FROM ${likesTable} WHERE post_id = ${postsTable.id})`,
      isBookmarked: userId ? sql<boolean>`EXISTS(SELECT 1 FROM ${bookmarksTable} WHERE post_id = ${postsTable.id} AND user_id = ${userId})` : sql<boolean>`false`,
      isLiked: userId ? sql<boolean>`EXISTS(SELECT 1 FROM ${likesTable} WHERE post_id = ${postsTable.id} AND user_id = ${userId})` : sql<boolean>`false`,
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
      commentCount: sql<number>`(SELECT COUNT(*) FROM ${commentsTable} WHERE post_id = ${postsTable.id})`,
      bookmarkCount: sql<number>`(SELECT COUNT(*) FROM ${bookmarksTable} WHERE post_id = ${postsTable.id})`,
      likeCount: sql<number>`(SELECT COUNT(*) FROM ${likesTable} WHERE post_id = ${postsTable.id})`,
      isBookmarked: userId ? sql<boolean>`EXISTS(SELECT 1 FROM ${bookmarksTable} WHERE post_id = ${postsTable.id} AND user_id = ${userId})` : sql<boolean>`false`,
      isLiked: userId ? sql<boolean>`EXISTS(SELECT 1 FROM ${likesTable} WHERE post_id = ${postsTable.id} AND user_id = ${userId})` : sql<boolean>`false`,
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
