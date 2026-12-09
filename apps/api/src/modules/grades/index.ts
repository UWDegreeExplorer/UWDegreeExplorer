/**
 * grades module — Per-course grade tracking with weighted, nested components.
 *
 * Each file in ./features is one vertical slice (one use case = one endpoint).
 * Slices are mounted in order; keep static paths before parameterised ones.
 */
import { Router, type IRouter } from "express";
import listGrades from "./features/list-grades";
import syncGrades from "./features/sync-grades";
import getCourseGrade from "./features/get-course-grade";
import saveGradeComponent from "./features/save-grade-component";
import deleteGradeComponent from "./features/delete-grade-component";
import deleteCourseGrade from "./features/delete-course-grade";
import updateCourseGrade from "./features/update-course-grade";

export const gradesModule: IRouter = Router();

gradesModule.use(
  listGrades,
  syncGrades,
  getCourseGrade,
  saveGradeComponent,
  deleteGradeComponent,
  deleteCourseGrade,
  updateCourseGrade,
);
