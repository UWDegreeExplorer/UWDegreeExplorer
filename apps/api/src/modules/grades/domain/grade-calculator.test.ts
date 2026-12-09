import { describe, expect, it } from "vitest";
import { calculateCourseGradeSummary } from "./grade-calculator";

describe("calculateCourseGradeSummary", () => {
  it("computes recursive weighted score and top-level weight for a course", () => {
    const nodes = [
      // Assignments group (40%): A1 50% -> 80, A2 50% -> 100 => group = 90 => 36
      { id: 1, courseGradeId: 10, parentId: null, weight: 40, score: null, isLeaf: false },
      { id: 2, courseGradeId: 10, parentId: 1, weight: 50, score: 80, isLeaf: true },
      { id: 3, courseGradeId: 10, parentId: 1, weight: 50, score: 100, isLeaf: true },
      // Final exam (60%): 85 => 51
      { id: 4, courseGradeId: 10, parentId: null, weight: 60, score: 85, isLeaf: true },
      // Unrelated course node
      { id: 5, courseGradeId: 99, parentId: null, weight: 100, score: 10, isLeaf: true },
    ];

    const summary = calculateCourseGradeSummary(nodes, 10);
    expect(summary.totalWeight).toBe(100);
    expect(summary.currentGrade).toBeCloseTo(87, 5);
  });

  it("returns 0 for courses without components", () => {
    expect(calculateCourseGradeSummary([], 10)).toEqual({ currentGrade: 0, totalWeight: 0 });
  });
});
