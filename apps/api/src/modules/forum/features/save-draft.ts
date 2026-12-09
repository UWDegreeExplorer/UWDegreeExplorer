import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { draftsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { z } from "zod";
import { requireAuth, currentUserId } from "../../access/public";
import { parseBody } from "../../../shared/http/request";
import { notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

const DraftSchema = z.object({
  id: z.number().int().positive().optional(),
  title: z.string().optional(),
  body: z.string().optional(),
  section: z.string().optional(),
  postId: z.number().int().positive().optional().nullable(),
  parentId: z.number().int().positive().optional().nullable(),
  isAnonymous: z.boolean().optional(),
});

// Create or update a draft
// If ID is provided, update. Otherwise create.
router.post("/drafts", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const input = parseBody(DraftSchema, req, "Invalid draft data");

  const { id, ...draftData } = input;

  if (id !== undefined) {
    // Update existing
    const updated = await db
      .update(draftsTable)
      .set({
        ...draftData,
        updatedAt: new Date(),
      })
      .where(and(eq(draftsTable.id, id), eq(draftsTable.userId, userId)))
      .returning();

    if (updated.length === 0) throw notFound("Draft not found");
    res.json(updated[0]);
  } else {
    // Create new
    const inserted = await db
      .insert(draftsTable)
      .values({
        ...draftData,
        userId,
      })
      .returning();
    res.json(inserted[0]);
  }
});

export default router;
