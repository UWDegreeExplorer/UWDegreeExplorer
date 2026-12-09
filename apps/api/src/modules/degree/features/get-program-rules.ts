import { Router, type IRouter } from "express";
import { logger } from "../../../shared/infrastructure/logger";
import { db } from "@workspace/db";
import { degreeRequirements } from "@workspace/db/schema";
import { eq, not } from "drizzle-orm";

const router: IRouter = Router();

router.get("/planner/degree-rules/:program", async (req, res) => {
  try {
    const program = req.params.program;
    const [row] = await db.select().from(degreeRequirements).where(eq(degreeRequirements.slug, program)).limit(1);

    if (!row) {
      res.status(404).json({ error: "Program rules not found" });
      return;
    }

    const rules = row.rules as any[];
    const creditUnits = rules
      .filter((rule: any) => !rule.isConstraint)
      .reduce((sum: number, rule: any) => sum + Number(rule.unitsRequired || 0), 0);
    const constraintCount = rules.filter((rule: any) => !!rule.isConstraint).length;

    return res.json({
      program: {
        slug: row.slug,
        label: row.label,
        checklistFile: row.checklistFile,
        creditUnits,
        constraintCount,
      },
      rules,
    });
  } catch (error) {
    logger.error({ error }, "Failed to read degree rules from DB");
    return res.status(500).json({ error: "Failed to read degree rules" });
  }
});

export default router;
