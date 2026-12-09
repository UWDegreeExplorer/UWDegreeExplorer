import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { draftsTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

// Delete a draft
router.delete("/drafts/:id", async (req, res) => {
  const userId = req.session.userId;
  if (!userId) {
    res.status(401).json({ message: "Not logged in" });
    return;
  }

  const id = Number(req.params.id);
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
