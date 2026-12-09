import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { draftsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { requireAuth, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

const DraftSchema = z.object({
  title: z.string().optional(),
  body: z.string().optional(),
  section: z.string().optional(),
  postId: z.number().optional().nullable(),
  parentId: z.number().optional().nullable(),
  isAnonymous: z.boolean().optional(),
});

// Create or update a draft
// If ID is provided, update. Otherwise create.
router.post("/drafts", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const parsed = DraftSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid draft data" });
    return;
  }

  const { id } = req.body;

  if (id) {
    // Update existing
    const updated = await db
      .update(draftsTable)
      .set({
        ...parsed.data,
        updatedAt: new Date(),
      })
      .where(and(eq(draftsTable.id, id), eq(draftsTable.userId, userId)))
      .returning();

    if (updated.length === 0) {
      res.status(404).json({ message: "Draft not found" });
      return;
    }
    res.json(updated[0]);
  } else {
    // Create new
    const inserted = await db
      .insert(draftsTable)
      .values({
        ...parsed.data,
        userId,
      })
      .returning();
    res.json(inserted[0]);
  }
});

export default router;
