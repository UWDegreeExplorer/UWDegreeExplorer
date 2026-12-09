import { describe, expect, it } from "vitest";
import { runAudit, NoMatchingProgramsError } from "./run-audit";
import type { CourseFacts, ProgramRepository } from "../domain/ports";

const programs: ProgramRepository = {
  list: async () => [],
  findBySlug: async () => null,
  findBySlugs: async (slugs) =>
    slugs.includes("p")
      ? [{ slug: "p", label: "P", checklistFile: null, rules: [{ id: "core", name: "Core", type: "exact", unitsRequired: 0.5, exactCourses: ["CS 135"], satisfiedUnits: 0, consumedCourses: [] }] }]
      : [],
};
const courses: CourseFacts = {
  describe: async (code) => ({ courseCode: code, subject: code.split(" ")[0]!, catalog: code.split(" ")[1]!, units: 0.5 }),
};

describe("runAudit (use case, no database)", () => {
  it("audits parsed transcript courses against each program", async () => {
    const [result] = await runAudit({ programSlugs: ["p"], transcriptText: "CS 135\nMATH 135" }, { programs, courses });
    expect(result!.report.isComplete).toBe(true);
    expect(result!.report.unusedCourses.map((c: any) => c.courseCode)).toEqual(["MATH 135"]);
  });

  it("fails when no program matches", async () => {
    await expect(runAudit({ programSlugs: ["x"], transcriptText: "CS 135" }, { programs, courses })).rejects.toBeInstanceOf(NoMatchingProgramsError);
  });
});
