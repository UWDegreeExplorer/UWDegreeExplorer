import { Router, type IRouter } from "express";
import { db, postsTable, usersTable, bookmarksTable } from "@workspace/db";
import { eq, desc, and } from "drizzle-orm";
import { visiblePosts } from "../infrastructure/visibility-filters";
import { postSummaryColumns, toPostSummary } from "../infrastructure/post-summary";
import { requireAuth, currentUserId, currentViewer } from "../../access/public";

const router: IRouter = Router();

// GET /api/posts/bookmarks - Get user's bookmarked posts
router.get("/posts/bookmarks", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const rows = await db
    .select(postSummaryColumns(userId))
    .from(bookmarksTable)
    .innerJoin(postsTable, eq(bookmarksTable.postId, postsTable.id))
    .leftJoin(usersTable, eq(postsTable.authorId, usersTable.id))
    .where(and(eq(bookmarksTable.userId, userId), visiblePosts()))
    .orderBy(desc(bookmarksTable.createdAt));

  res.json(rows.map((r) => toPostSummary(r, currentViewer(req), 160)));
});

export default router;
