import { Router, type IRouter } from "express";
import { summarizeProgram } from "@workspace/planner-engine/degree-audit";
import { degreeDeps } from "../application";
import { notFound } from "../../../shared/http/errors";

const router: IRouter = Router();

/** GET /planner/degree-rules/:program — one program's rules and summary. */
router.get("/planner/degree-rules/:program", async (req, res) => {
  const program = await degreeDeps.programs.findBySlug(req.params.program);
  if (!program) throw notFound("Program rules not found");
  res.json({ program: summarizeProgram(program), rules: program.rules });
});

export default router;
