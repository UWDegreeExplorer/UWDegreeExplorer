/**
 * planner module — Personal planning: schedules, workload analysis and grade tracking.
 *
 * Each file in ./features is one vertical slice (one use case = one endpoint).
 * Slices are mounted in order; keep static paths before parameterised ones.
 */
import { Router, type IRouter } from "express";
import { initGeoData } from "./domain/workload-analyzer";
import parseSchedule from "./features/parse-schedule";
import generateIcs from "./features/generate-ics";
import listSchedules from "./features/list-schedules";
import saveSchedule from "./features/save-schedule";
import getSchedule from "./features/get-schedule";
import deleteSchedule from "./features/delete-schedule";
import analyzeWorkload from "./features/analyze-workload";
import listWorkloads from "./features/list-workloads";
import saveWorkload from "./features/save-workload";
import getWorkload from "./features/get-workload";
import deleteWorkload from "./features/delete-workload";
import listGrades from "./features/list-grades";
import syncGrades from "./features/sync-grades";
import getCourseGrade from "./features/get-course-grade";
import saveGradeComponent from "./features/save-grade-component";
import deleteGradeComponent from "./features/delete-grade-component";
import deleteCourseGrade from "./features/delete-course-grade";
import updateCourseGrade from "./features/update-course-grade";

// Load campus geography once for walking-distance workload analysis.
initGeoData();

export const plannerModule: IRouter = Router();

plannerModule.use(
  parseSchedule,
  generateIcs,
  listSchedules,
  saveSchedule,
  getSchedule,
  deleteSchedule,
  analyzeWorkload,
  listWorkloads,
  saveWorkload,
  getWorkload,
  deleteWorkload,
  listGrades,
  syncGrades,
  getCourseGrade,
  saveGradeComponent,
  deleteGradeComponent,
  deleteCourseGrade,
  updateCourseGrade,
);
