import { Router, type IRouter } from "express";
import { summarizeProgram } from "@workspace/planner-engine/degree-audit";
import { logger } from "../../../shared/infrastructure/logger";
import { degreeDeps } from "../application";

const router: IRouter = Router();

/** GET /planner/degree-rules/:program — one program's rules and summary. */
router.get("/planner/degree-rules/:program", async (req, res) => {
  try {
    const program = await degreeDeps.programs.findBySlug(req.params.program);
    if (!program) {
      res.status(404).json({ message: "Program rules not found" });
      return;
    }
    res.json({ program: summarizeProgram(program), rules: program.rules });
  } catch (error) {
    logger.error({ error }, "Failed to read degree rules from DB");
    res.status(500).json({ message: "Failed to read degree rules" });
  }
});

export default router;
