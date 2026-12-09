import { Router, type IRouter } from "express";
import { z } from "zod";
import { generateICS } from "../domain/ics-generator";
import type { ParsedCourse } from "../domain/schedule-parser";
import { parseBody } from "../../../shared/http/request";

const router: IRouter = Router();

/**
 * Kept local instead of the generated @workspace/api-zod schema: the course
 * list is stored and returned as an opaque JSON blob, and the generated object
 * schema would strip any course fields the spec does not list.
 */
const GenerateIcsBody = z.object({
  courses: z.array(z.unknown()),
});

/**
 * POST /generate-ics
 * Converts a list of course sessions into a downloadable iCalendar (.ics) file.
 */
router.post("/planner/generate-ics", (req, res) => {
  const input = parseBody(GenerateIcsBody, req, "Invalid courses data");
  const ics = generateICS(input.courses as ParsedCourse[]);
  res.setHeader("Content-Type", "text/calendar");
  res.setHeader("Content-Disposition", "attachment; filename=uw_schedule.ics");
  res.send(ics);
});

export default router;
