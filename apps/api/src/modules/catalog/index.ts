/**
 * catalog module — Course catalogue search and breadth requirements.
 *
 * Each file in ./features is one vertical slice (one use case = one endpoint).
 * Slices are mounted in order; keep static paths before parameterised ones.
 */
import { Router, type IRouter } from "express";
import searchCourses from "./features/search-courses";
import getCourse from "./features/get-course";
import getBreadthGraph from "./features/get-breadth-graph";
import listBreadthCategories from "./features/list-breadth-categories";

export const catalogModule: IRouter = Router();

catalogModule.use(
  searchCourses,
  getCourse,
  getBreadthGraph,
  listBreadthCategories,
);
