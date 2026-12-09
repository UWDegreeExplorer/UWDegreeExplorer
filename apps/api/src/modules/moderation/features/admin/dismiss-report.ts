/** POST /admin/reports/:id/dismiss — close a report without action. */
import { Router, type IRouter } from "express";
import { db, reportsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { NotFound } from "../../application/errors";
import { intParam, sendModerationError } from "./_http";

const router: IRouter = Router();

router.post("/admin/reports/:id/dismiss", async (req, res) => {
  const id = intParam(req.params.id);
  if (!id) {
    res.status(400).json({ message: "Invalid id" });
    return;
  }
  try {
    const [updated] = await db.update(reportsTable).set({ status: "dismissed" }).where(eq(reportsTable.id, id)).returning();
    if (!updated) throw new NotFound("Report not found");
    res.json(updated);
  } catch (err) {
    sendModerationError(res, err);
  }
});

export default router;
