import { Router, type IRouter } from "express";
import { db } from "@workspace/db";
import { subjectBreadth } from "@workspace/db/schema";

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
    console.error("[Categories API Error]", error);
    return res.status(500).json({ error: "Failed to fetch categories" });
  }
});

export default router;
