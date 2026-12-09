import { Router, type IRouter } from "express";
import { logger } from "../../../shared/infrastructure/logger";
import { db } from "@workspace/db";
import { degreeRequirements } from "@workspace/db/schema";

const router: IRouter = Router();

router.get("/planner/degree-rules", async (_req, res) => {
  try {
    const results = await db.select({ slug: degreeRequirements.slug, label: degreeRequirements.label }).from(degreeRequirements).orderBy(degreeRequirements.label);
    return res.json({ programs: results });
  } catch (error) {
    logger.error({ error }, "Failed to list degree rules from DB");
    return res.status(500).json({ error: "Failed to list degree rules" });
  }
});

export default router;
