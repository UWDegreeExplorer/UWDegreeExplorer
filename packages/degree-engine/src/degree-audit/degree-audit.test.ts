import { describe, expect, it } from "vitest";
import { DegreeEngine, parseTranscriptText, transcriptPdfTextToEditorText, summarizeProgram, type DegreeRule } from "./index";

const course = (code: string, extra: Record<string, unknown> = {}) => {
  const [subject, catalog] = code.split(" ");
  return { courseCode: code, subject: subject!, catalog: catalog!, units: 0.5, ...extra };
};
const rule = (r: Partial<DegreeRule> & Pick<DegreeRule, "id" | "type" | "unitsRequired">): DegreeRule =>
  ({ name: r.id, satisfiedUnits: 0, consumedCourses: [], ...r }) as DegreeRule;

describe("transcript parsing", () => {
  it("takes the first course code on each line", () => {
    expect(parseTranscriptText("CS 135 0.50\nnoise\nMATH137 A\nSTAT 230 B")).toEqual(["CS 135", "MATH 137", "STAT 230"]);
  });
  it("normalises PDF text and drops non-course tokens and duplicates", () => {
    expect(transcriptPdfTextToEditorText("FALL 2024 CS 135 CS 135 GPA 3 MATH 135")).toBe("CS 135 0.50\nMATH 135 0.50");
  });
});

describe("DegreeEngine", () => {
  it("applies exact rules before free electives and reports leftovers", () => {
    const engine = new DegreeEngine([
      rule({ id: "core", type: "exact", unitsRequired: 0.5, exactCourses: ["CS 135"] }),
      rule({ id: "free", type: "free", unitsRequired: 0.5 }),
    ]);
    const report = engine.evaluate([course("CS 135"), course("ENGL 109"), course("MUSIC 140")]);
    const rules = report.groups[0]!.rules;
    expect(rules[0]).toMatchObject({ consumedCourses: ["CS 135"], isSatisfied: true });
    expect(rules[1]!.consumedCourses).toHaveLength(1);
    expect(report.isComplete).toBe(true);
    expect(report.unusedCourses).toHaveLength(1);
  });

  it("honours manual assignments first", () => {
    const engine = new DegreeEngine([
      rule({ id: "core", type: "exact", unitsRequired: 0.5, exactCourses: ["CS 135"] }),
      rule({ id: "free", type: "free", unitsRequired: 0.5 }),
    ]);
    const report = engine.evaluate([course("CS 135")], { free: ["CS 135"] });
    expect(report.groups[0]!.rules[1]!.consumedCourses).toEqual(["CS 135"]);
    expect(report.groups[0]!.rules[0]!.isSatisfied).toBe(false);
  });

  it("matches breadth categories and communication lists", () => {
    const engine = new DegreeEngine([
      rule({ id: "hum", type: "category", unitsRequired: 0.5, categoryName: "Humanities" }),
      rule({ id: "l1", type: "list1", unitsRequired: 0.5 }),
    ]);
    const report = engine.evaluate([course("PHIL 145", { category: "Humanities" }), course("ENGL 109", { isList1: true })]);
    expect(report.isComplete).toBe(true);
  });
});

describe("program summary", () => {
  it("excludes constraints from credit units", () => {
    expect(
      summarizeProgram({
        slug: "p", label: "P", checklistFile: null,
        rules: [rule({ id: "a", type: "free", unitsRequired: 2 }), rule({ id: "c", type: "free", unitsRequired: 9, isConstraint: true })],
      }),
    ).toMatchObject({ creditUnits: 2, constraintCount: 1 });
  });
});
