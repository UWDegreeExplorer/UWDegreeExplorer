import { Router, type IRouter } from "express";
import { z } from "zod";
import { logger } from "../../../shared/infrastructure/logger";
import { parseQuestSchedule } from "../domain/schedule-parser";
import { parseBody } from "../../../shared/http/request";

const router: IRouter = Router();

const ParseScheduleBody = z.object({
  text: z.string().min(1),
});

/**
 * POST /parse-schedule
 * Parses raw text from Quest (UWaterloo student portal) into a structured schedule object.
 */
router.post("/planner/parse-schedule", (req, res) => {
  const { text } = parseBody(ParseScheduleBody, req, "No text provided");
  logger.info({ textLength: text.length }, "Starting schedule parse");

  const result = parseQuestSchedule(text);
  logger.info({ coursesFound: result.courses.length, term: result.term }, "Schedule parse completed");
  res.json(result);
});

export default router;
