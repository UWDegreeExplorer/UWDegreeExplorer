import { Router, type IRouter } from "express";
import { db, postsTable, postViewsTable } from "@workspace/db";
import { desc, sql, and, eq, notExists } from "drizzle-orm";
import { visiblePosts } from "../infrastructure/visibility-filters";
import { logger } from "../../../shared/infrastructure/logger";
import { optionalViewer } from "../../access/public";

const router: IRouter = Router();

// GET /api/stats/recent-activity
// Logged out: latest 5 visible posts. Logged in: latest 5 visible posts the user has not opened.
router.get("/stats/recent-activity", async (req, res) => {
  try {
    const userId = optionalViewer(req)?.id;
    const filters = [visiblePosts()];

    if (userId) {
      filters.push(
        notExists(
          db
            .select({ value: sql`1` })
            .from(postViewsTable)
            .where(and(
              eq(postViewsTable.userId, userId),
              eq(postViewsTable.postId, postsTable.id),
            )),
        ),
      );
    }

    const recentPosts = await db
      .select({
        kind: sql<string>`'post'`,
        postId: postsTable.id,
        postTitle: postsTable.title,
        section: postsTable.section,
        authorName: postsTable.authorNameSnapshot,
        snippet: sql<string>`substring(${postsTable.body}, 1, 120)`,
        createdAt: postsTable.createdAt,
      })
      .from(postsTable)
      .where(and(...filters))
      .orderBy(desc(postsTable.createdAt))
      .limit(5);

    res.json(recentPosts);
  } catch (err) {
    logger.error({ err }, "stats/recent-activity error");
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
