import { NotFoundError } from "../../../shared/errors";
import { DegreeEngine, parseTranscriptText } from "@workspace/planner-engine/degree-audit";
import type { CourseFacts, ProgramRepository } from "../domain/ports";

export interface RunAuditInput {
  programSlugs: string[];
  transcriptText: string;
  assignments?: Record<string, string[]>;
  options?: Record<string, unknown>;
}

export class NoMatchingProgramsError extends NotFoundError {
  constructor() {
    super("No matching programs found");
  }
}

/** Audits one transcript against one or more programs. */
export async function runAudit(
  input: RunAuditInput,
  deps: { programs: ProgramRepository; courses: CourseFacts },
) {
  const programs = await deps.programs.findBySlugs(input.programSlugs);
  if (programs.length === 0) throw new NoMatchingProgramsError();

  const codes = parseTranscriptText(input.transcriptText);
  const transcript = await Promise.all(codes.map((code) => deps.courses.describe(code)));

  return programs.map((program) => {
    const engine = new DegreeEngine(program.rules);
    return {
      programSlug: program.slug,
      programLabel: program.label,
      report: engine.evaluate(transcript, input.assignments || {}),
      constraintsReport: engine.evaluateConstraints(transcript, input.options || {}),
    };
  });
}
