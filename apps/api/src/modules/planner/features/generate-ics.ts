import { Router, type IRouter } from "express";
import { generateICS } from "../domain/ics-generator";
import { courses } from "@workspace/db/schema";

const router: IRouter = Router();

/**
 * POST /generate-ics
 * Converts a list of course sessions into a downloadable iCalendar (.ics) file.
 */
router.post("/planner/generate-ics", (req, res) => {
  const { courses } = req.body;
  if (!courses || !Array.isArray(courses)) {
    res.status(400).json({ error: "Invalid courses data" });
    return;
  }
  try {
    const ics = generateICS(courses);
    res.setHeader("Content-Type", "text/calendar");
    res.setHeader("Content-Disposition", "attachment; filename=uw_schedule.ics");
    res.send(ics);
  } catch (error) {
    res.status(500).json({ error: "Failed to generate ICS" });
  }
});

export default router;
