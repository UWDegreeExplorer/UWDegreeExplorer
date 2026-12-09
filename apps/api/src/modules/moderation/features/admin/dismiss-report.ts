/** POST /admin/reports/:id/dismiss — close a report without action. */
import { Router, type IRouter } from "express";
import { db, reportsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import { NotFoundError } from "../../../../shared/errors";
import { idParam } from "../../../../shared/http/request";

const router: IRouter = Router();

router.post("/admin/reports/:id/dismiss", async (req, res) => {
  const id = idParam(req, "id", "Invalid id");
  const [updated] = await db.update(reportsTable).set({ status: "dismissed" }).where(eq(reportsTable.id, id)).returning();
  if (!updated) throw new NotFoundError("Report not found");
  res.json(updated);
});

export default router;
