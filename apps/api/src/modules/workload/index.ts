/**
 * workload module — Term workload ("misery index") analysis from ratings and walking time between classes.
 *
 * Each file in ./features is one vertical slice (one use case = one endpoint).
 * Slices are mounted in order; keep static paths before parameterised ones.
 */
import { Router, type IRouter } from "express";
import { initGeoData } from "./infrastructure/campus-geo";
import analyzeWorkload from "./features/analyze-workload";
import listWorkloads from "./features/list-workloads";
import saveWorkload from "./features/save-workload";
import getWorkload from "./features/get-workload";
import deleteWorkload from "./features/delete-workload";

// Load campus geography once for walking-time analysis.
initGeoData();

export const workloadModule: IRouter = Router();

workloadModule.use(
  analyzeWorkload,
  listWorkloads,
  saveWorkload,
  getWorkload,
  deleteWorkload,
);
