import { Router, type IRouter } from "express";
import { db, likesTable, postsTable, commentsTable, usersTable, bookmarksTable } from "@workspace/db";
import { eq, and, desc, sql } from "drizzle-orm";
import { listedAuthorName } from "../domain/author-display";
import { visiblePosts, visibleComments } from "../infrastructure/visibility-filters";

const router: IRouter = Router();

// Get user's liked posts and comments
router.get("/likes/me", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ message: "Unauthorized" });
    return;
  }

  const likedPosts = await db
    .select({
      id: postsTable.id,
      title: postsTable.title,
      section: postsTable.section,
      isAnonymous: postsTable.isAnonymous,
      authorName: usersTable.displayName,
      authorNameSnapshot: postsTable.authorNameSnapshot,
      createdAt: postsTable.createdAt,
      likedAt: likesTable.createdAt,
      likeCount: sql<number>`(SELECT count(*) FROM ${likesTable} WHERE ${likesTable.postId} = ${postsTable.id})`.mapWith(Number),
      commentCount: sql<number>`(SELECT count(*) FROM ${commentsTable} WHERE ${commentsTable.postId} = ${postsTable.id})`.mapWith(Number),
      bookmarkCount: sql<number>`(SELECT count(*) FROM ${bookmarksTable} WHERE ${bookmarksTable.postId} = ${postsTable.id})`.mapWith(Number),
      isLiked: sql<boolean>`true`,
      isBookmarked: sql<boolean>`EXISTS(SELECT 1 FROM ${bookmarksTable} WHERE ${bookmarksTable.postId} = ${postsTable.id} AND ${bookmarksTable.userId} = ${userId})`,
    })
    .from(likesTable)
    .innerJoin(postsTable, eq(likesTable.postId, postsTable.id))
    .leftJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(and(eq(likesTable.userId, userId), visiblePosts()))
    .orderBy(desc(likesTable.createdAt));

  const likedComments = await db
    .select({
      id: commentsTable.id,
      body: commentsTable.body,
      postId: commentsTable.postId,
      isAnonymous: commentsTable.isAnonymous,
      authorName: usersTable.displayName,
      authorNameSnapshot: commentsTable.authorNameSnapshot,
      createdAt: commentsTable.createdAt,
      likedAt: likesTable.createdAt,
      likeCount: sql<number>`(SELECT count(*) FROM ${likesTable} WHERE ${likesTable.commentId} = ${commentsTable.id})`.mapWith(Number),
      isLiked: sql<boolean>`true`,
    })
    .from(likesTable)
    .innerJoin(commentsTable, eq(likesTable.commentId, commentsTable.id))
    .leftJoin(usersTable, eq(commentsTable.authorId, usersTable.id))
    .where(and(eq(likesTable.userId, userId), visibleComments()))
    .orderBy(desc(likesTable.createdAt));

  res.json({
    posts: likedPosts.map(p => ({
      ...p,
      authorName: listedAuthorName(p),
      createdAt: p.createdAt.toISOString(),
      likedAt: p.likedAt.toISOString(),
    })),
    comments: likedComments.map(c => ({
      ...c,
      authorName: listedAuthorName(c),
      createdAt: c.createdAt.toISOString(),
      likedAt: c.likedAt.toISOString(),
    })),
  });
});

export default router;
