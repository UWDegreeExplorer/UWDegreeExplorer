import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { subjectBreadth } from "@workspace/db/schema";
import { logger } from "../../../shared/infrastructure/logger";

const router: IRouter = Router();

/**
 * GET /breadth/categories
 * Returns unique breadth categories stored in the database.
 */
router.get("/planner/breadth/categories", async (req, res) => {
  try {
    const categories = await db
      .selectDistinct({ category: subjectBreadth.category })
      .from(subjectBreadth);
    
    const list = categories.map(c => c.category).filter(Boolean);
    return res.json(list);
  } catch (error) {
    logger.error({ error }, "Failed to fetch breadth categories");
    return res.status(500).json({ message: "Failed to fetch categories" });
  }
});

export default router;
