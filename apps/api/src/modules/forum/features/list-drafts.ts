import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { draftsTable, postsTable } from "@workspace/db";
import { eq, desc } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../../shared/http/auth";
import { logger } from "../../../shared/infrastructure/logger";

const router: IRouter = Router();

// Get all drafts for current user
router.get("/drafts", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  try {
    const drafts = await db
      .select({
        id: draftsTable.id,
        userId: draftsTable.userId,
        section: draftsTable.section,
        title: draftsTable.title,
        body: draftsTable.body,
        postId: draftsTable.postId,
        parentId: draftsTable.parentId,
        isAnonymous: draftsTable.isAnonymous,
        createdAt: draftsTable.createdAt,
        updatedAt: draftsTable.updatedAt,
        postTitle: postsTable.title,
      })
      .from(draftsTable)
      .leftJoin(postsTable, eq(draftsTable.postId, postsTable.id))
      .where(eq(draftsTable.userId, userId))
      .orderBy(desc(draftsTable.updatedAt));

    res.json(drafts);
  } catch (error) {
    logger.error({ error }, "Failed to fetch drafts");
    res.status(500).json({ message: "Internal server error" });
  }
});

export default router;
