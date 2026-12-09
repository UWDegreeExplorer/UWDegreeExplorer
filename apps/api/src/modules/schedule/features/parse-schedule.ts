import { Router, type IRouter } from "express";
import { z } from "zod";
import { logger } from "../../../shared/infrastructure/logger";
import { parseQuestSchedule } from "../domain/schedule-parser";

const router: IRouter = Router();

const ParseScheduleBody = z.object({
  text: z.string().min(1),
});

/**
 * POST /parse-schedule
 * Parses raw text from Quest (UWaterloo student portal) into a structured schedule object.
 */
router.post("/planner/parse-schedule", (req, res) => {
  const parsed = ParseScheduleBody.safeParse(req.body);
  if (!parsed.success) {
    logger.warn("Parse schedule called with no text");
    res.status(400).json({ message: "No text provided" });
    return;
  }

  const { text } = parsed.data;
  logger.info({ textLength: text.length }, "Starting schedule parse");

  try {
    const result = parseQuestSchedule(text);
    logger.info({ coursesFound: result.courses.length, term: result.term }, "Schedule parse completed");
    res.json(result);
  } catch (error) {
    logger.error({ error }, "Failed to parse schedule");
    res.status(500).json({ message: "Failed to parse schedule" });
  }
});

export default router;
