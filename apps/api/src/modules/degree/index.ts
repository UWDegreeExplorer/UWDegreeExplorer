/**
 * degree module — Degree requirements and transcript audits.
 *
 * Each file in ./features is one vertical slice (one use case = one endpoint).
 * Slices are mounted in order; keep static paths before parameterised ones.
 */
import { Router, type IRouter } from "express";
import listPrograms from "./features/list-programs";
import getProgramRules from "./features/get-program-rules";
import runAudit from "./features/run-audit";
import getAuditState from "./features/get-audit-state";
import saveAuditState from "./features/save-audit-state";
import parseTranscript from "./features/parse-transcript";

export const degreeModule: IRouter = Router();

degreeModule.use(
  listPrograms,
  getProgramRules,
  runAudit,
  getAuditState,
  saveAuditState,
  parseTranscript,
);
