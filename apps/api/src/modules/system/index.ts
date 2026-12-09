/**
 * system module — Operational endpoints (health checks).
 *
 * Each file in ./features is one vertical slice (one use case = one endpoint).
 * Slices are mounted in order; keep static paths before parameterised ones.
 */
import { Router, type IRouter } from "express";
import healthCheck from "./features/health-check";

export const systemModule: IRouter = Router();

systemModule.use(
  healthCheck,
);
