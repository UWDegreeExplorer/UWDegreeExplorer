/** Default wiring of the degree module's use cases to their adapters. */
import { drizzleProgramRepository } from "../infrastructure/drizzle-program-repository";
import { drizzleCourseFacts } from "../infrastructure/drizzle-course-facts";
import { drizzleAuditStateRepository } from "../infrastructure/drizzle-audit-state-repository";

export const degreeDeps = {
  programs: drizzleProgramRepository,
  courses: drizzleCourseFacts,
  auditStates: drizzleAuditStateRepository,
};

export { runAudit, NoMatchingProgramsError } from "./run-audit";
