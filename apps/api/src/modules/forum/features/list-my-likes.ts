import { Router, type IRouter } from "express";
import { db, likesTable, postsTable, commentsTable, usersTable } from "@workspace/db";
import { eq, and, desc, sql } from "drizzle-orm";
import { listedAuthorName } from "../domain/author-display";
import { visiblePosts, visibleComments } from "../infrastructure/visibility-filters";
import { commentLikeCount, postEngagementCounts, postIsBookmarkedBy } from "../infrastructure/post-counters";
import { requireAuth, currentUserId } from "../../access/public";

const router: IRouter = Router();

// Get user's liked posts and comments
router.get("/likes/me", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const [likedPosts, likedComments] = await Promise.all([
    db
      .select({
        id: postsTable.id,
        title: postsTable.title,
        section: postsTable.section,
        isAnonymous: postsTable.isAnonymous,
        authorName: usersTable.displayName,
        authorNameSnapshot: postsTable.authorNameSnapshot,
        createdAt: postsTable.createdAt,
        likedAt: likesTable.createdAt,
        ...postEngagementCounts(),
        isLiked: sql<boolean>`true`,
        isBookmarked: postIsBookmarkedBy(userId),
      })
      .from(likesTable)
      .innerJoin(postsTable, eq(likesTable.postId, postsTable.id))
      .leftJoin(usersTable, eq(postsTable.authorId, usersTable.id))
      .where(and(eq(likesTable.userId, userId), visiblePosts()))
      .orderBy(desc(likesTable.createdAt)),
    db
      .select({
        id: commentsTable.id,
        body: commentsTable.body,
        postId: commentsTable.postId,
        isAnonymous: commentsTable.isAnonymous,
        authorName: usersTable.displayName,
        authorNameSnapshot: commentsTable.authorNameSnapshot,
        createdAt: commentsTable.createdAt,
        likedAt: likesTable.createdAt,
        likeCount: commentLikeCount(),
        isLiked: sql<boolean>`true`,
      })
      .from(likesTable)
      .innerJoin(commentsTable, eq(likesTable.commentId, commentsTable.id))
      .leftJoin(usersTable, eq(commentsTable.authorId, usersTable.id))
      .where(and(eq(likesTable.userId, userId), visibleComments()))
      .orderBy(desc(likesTable.createdAt)),
  ]);

  res.json({
    posts: likedPosts.map((p) => ({
      ...p,
      authorName: listedAuthorName(p),
      createdAt: p.createdAt.toISOString(),
      likedAt: p.likedAt.toISOString(),
    })),
    comments: likedComments.map((c) => ({
      ...c,
      authorName: listedAuthorName(c),
      createdAt: c.createdAt.toISOString(),
      likedAt: c.likedAt.toISOString(),
    })),
  });
});

export default router;
