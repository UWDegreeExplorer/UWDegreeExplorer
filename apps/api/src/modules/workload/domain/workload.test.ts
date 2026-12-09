import { describe, expect, it } from "vitest";
import { attachCommuteStress, normalizeScheduleCourses } from "./commute-analysis";
import { calculateWorkloadScore } from "./workload-score";

describe("workload domain", () => {
  it("normalizes saved course objects into a unified time string", () => {
    const normalized = normalizeScheduleCourses([
      { courseCode: "CS 240", days: ["MO", "WE"], startTime: "10:00", endTime: "11:20" },
      { courseCode: "MATH 239", time: "TUTH 13:00 14:20" },
    ]);

    expect(normalized[0].time).toBe("MOWE 10:00 11:20");
    expect(normalized[1].time).toBe("TUTH 13:00 14:20");
  });

  it("computes commute stress for back-to-back onsite classes and skips online ones", () => {
    const courses: any[] = [
      { courseCode: "CS 240", time: "MO 10:00 11:20", room: "MC 2065" },
      { courseCode: "STAT 230", time: "MO 11:30 12:50", room: "EV3 1408" },
      { courseCode: "ECON 101", time: "MO 13:00 14:20", room: "ONLN ONLINE" },
    ];

    // 12-minute walk vs 10-minute gap => impossible
    attachCommuteStress(courses, () => 12);

    expect(courses[0].commute).toEqual([
      { to: "STAT 230", walk: 12, gap: 10, stress: "impossible", day: "Mon" },
    ]);
    expect(courses[1].commute).toBeUndefined();
  });

  it("calculates higher workload score for Winter early classes with impossible commute", () => {
    const baseCourse = () => ({
      courseCode: "CS 240",
      type: "LEC",
      isOnline: false,
      time: "MO 10:00 11:20",
      courseRatings: { liked: 80, easy: 50, useful: 90 },
      profRatings: { liked: 80, clear: 70, engaging: 70 },
      commute: [],
    });

    const regularFall = calculateWorkloadScore("Fall 2026", [baseCourse()]);
    const earlyWinterImpossible = calculateWorkloadScore("Winter 2027", [
      {
        ...baseCourse(),
        time: "MO 08:30 09:50",
        commute: [{ to: "STAT 230", walk: 12, gap: 10, stress: "impossible", day: "Mon" }],
      },
    ]);

    expect(earlyWinterImpossible).toBeGreaterThan(regularFall);
  });
});
