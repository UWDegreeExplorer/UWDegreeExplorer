/**
 * schedule module — Importing Quest class schedules, saving them per term, and exporting them as iCalendar files.
 *
 * Each file in ./features is one vertical slice (one use case = one endpoint).
 * Slices are mounted in order; keep static paths before parameterised ones.
 */
import { Router, type IRouter } from "express";
import parseSchedule from "./features/parse-schedule";
import generateIcs from "./features/generate-ics";
import listSchedules from "./features/list-schedules";
import saveSchedule from "./features/save-schedule";
import getSchedule from "./features/get-schedule";
import deleteSchedule from "./features/delete-schedule";

export const scheduleModule: IRouter = Router();

scheduleModule.use(
  parseSchedule,
  generateIcs,
  listSchedules,
  saveSchedule,
  getSchedule,
  deleteSchedule,
);
