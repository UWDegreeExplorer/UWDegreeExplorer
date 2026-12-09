import { Router, type IRouter } from "express";
import { z } from "zod";
import { generateICS } from "../domain/ics-generator";
import type { ParsedCourse } from "../domain/schedule-parser";

const router: IRouter = Router();

const GenerateIcsBody = z.object({
  courses: z.array(z.unknown()),
});

/**
 * POST /generate-ics
 * Converts a list of course sessions into a downloadable iCalendar (.ics) file.
 */
router.post("/planner/generate-ics", (req, res) => {
  const parsed = GenerateIcsBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ message: "Invalid courses data" });
    return;
  }
  try {
    const ics = generateICS(parsed.data.courses as ParsedCourse[]);
    res.setHeader("Content-Type", "text/calendar");
    res.setHeader("Content-Disposition", "attachment; filename=uw_schedule.ics");
    res.send(ics);
  } catch (error) {
    res.status(500).json({ message: "Failed to generate ICS" });
  }
});

export default router;
