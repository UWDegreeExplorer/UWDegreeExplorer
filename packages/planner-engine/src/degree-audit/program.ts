import type { DegreeRule } from "./degree-engine";

/** A degree program (major, minor, specialization) and its requirement rules. */
export interface Program {
  slug: string;
  label: string;
  checklistFile: string | null;
  rules: DegreeRule[];
}

export interface ProgramSummary {
  slug: string;
  label: string;
  checklistFile: string | null;
  /** Units needed across all non-constraint rules. */
  creditUnits: number;
  constraintCount: number;
}

export function summarizeProgram(program: Program): ProgramSummary {
  const creditUnits = program.rules
    .filter((rule) => !rule.isConstraint)
    .reduce((sum, rule) => sum + Number(rule.unitsRequired || 0), 0);
  return {
    slug: program.slug,
    label: program.label,
    checklistFile: program.checklistFile,
    creditUnits,
    constraintCount: program.rules.filter((rule) => !!rule.isConstraint).length,
  };
}
