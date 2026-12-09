import { Router, type IRouter } from "express";
import { z } from "zod";
import { analyzeWorkload } from "../application/analyze-workload";
import { parseBody } from "../../../shared/http/request";

const router: IRouter = Router();

/**
 * Kept local instead of the generated @workspace/api-zod schema: the course
 * list is stored and returned as an opaque JSON blob, and the generated object
 * schema would strip any course fields the spec does not list.
 */
const AnalyzeWorkloadBody = z
  .object({
    text: z.string().min(1).optional(),
    courses: z.array(z.unknown()).optional(),
    term: z.string().min(1).optional(),
  })
  .refine((d) => Boolean(d.text) || (Array.isArray(d.courses) && Boolean(d.term)), {
    message: "No text or course data provided",
  });

router.post("/planner/workload/analyze", async (req, res) => {
  const input = parseBody(AnalyzeWorkloadBody, req, "No text or course data provided");

  const result = await analyzeWorkload(input);
  return res.json(result);
});

export default router;
