import { Router, type IRouter } from "express";
import { listReports } from "../../infrastructure/admin-read-models";
import { dismissReport } from "../../application/commands";
import { intParam, sendModerationError } from "./_http";

const router: IRouter = Router();

router.get("/admin/reports", async (_req, res) => {
  res.json(await listReports());
});

router.post("/admin/reports/:id/dismiss", async (req, res) => {
  const id = intParam(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Invalid id" });
    return;
  }
  try {
    res.json(await dismissReport(id));
  } catch (err) {
    sendModerationError(res, err);
  }
});

export default router;
