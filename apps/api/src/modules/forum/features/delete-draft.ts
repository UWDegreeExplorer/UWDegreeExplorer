import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { draftsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../access/public";
import { idParam } from "../../../shared/http/request";
import { notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

// Delete a draft
router.delete("/drafts/:id", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const id = idParam(req, "id", "Invalid draft ID");
  const deleted = await db
    .delete(draftsTable)
    .where(and(eq(draftsTable.id, id), eq(draftsTable.userId, userId)))
    .returning();

  if (deleted.length === 0) throw notFound("Draft not found");

  res.json({ ok: true });
});

export default router;
