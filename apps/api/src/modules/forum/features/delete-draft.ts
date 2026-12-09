import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { draftsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { requireAuth, currentUserId } from "../../../shared/http/auth";

const router: IRouter = Router();

// Delete a draft
router.delete("/drafts/:id", requireAuth, async (req, res) => {
  const userId = currentUserId(req);

  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    res.status(400).json({ message: "Invalid draft ID" });
    return;
  }
  const deleted = await db
    .delete(draftsTable)
    .where(and(eq(draftsTable.id, id), eq(draftsTable.userId, userId)))
    .returning();

  if (deleted.length === 0) {
    res.status(404).json({ message: "Draft not found" });
    return;
  }

  res.json({ ok: true });
});

export default router;
