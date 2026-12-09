import { Router, type IRouter } from "express";
import { db, postsTable, usersTable, bookmarksTable } from "@workspace/db";
import { eq, desc, sql, and } from "drizzle-orm";
import { listedAuthorName } from "../domain/author-display";
import { visiblePosts } from "../infrastructure/visibility-filters";
import { postEngagementCounts, postIsLikedBy } from "../infrastructure/post-counters";
import { requireAuth, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

// GET /api/posts/bookmarks - Get user's bookmarked posts
router.get("/posts/bookmarks", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const rows = await db
    .select({
      id: postsTable.id,
      title: postsTable.title,
      section: postsTable.section,
      authorId: postsTable.authorId,
      body: postsTable.body,
      isAnonymous: postsTable.isAnonymous,
      authorName: usersTable.displayName,
      authorNameSnapshot: postsTable.authorNameSnapshot,
      createdAt: postsTable.createdAt,
      lastActivityAt: postsTable.lastActivityAt,
      ...postEngagementCounts(),
      isBookmarked: sql<boolean>`true`,
      isLiked: postIsLikedBy(userId),
    })
    .from(bookmarksTable)
    .innerJoin(postsTable, eq(bookmarksTable.postId, postsTable.id))
    .leftJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(and(eq(bookmarksTable.userId, userId), visiblePosts()))
    .orderBy(desc(bookmarksTable.createdAt));

  res.json(rows.map(r => ({
    ...r,
    authorName: listedAuthorName(r),
    excerpt: r.body.slice(0, 160) + (r.body.length > 160 ? "..." : ""),
    commentCount: Number(r.commentCount),
    bookmarkCount: Number(r.bookmarkCount),
    likeCount: Number(r.likeCount),
    isBookmarked: Boolean(r.isBookmarked),
    isLiked: Boolean(r.isLiked),
    createdAt: r.createdAt.toISOString(),
    lastActivityAt: r.lastActivityAt.toISOString(),
  })));
});

export default router;
