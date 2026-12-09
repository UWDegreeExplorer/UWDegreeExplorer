/**
 * Workload ("misery index") scoring. Pure: no I/O.
 */
import type { CommuteStress, WorkloadCourseInput } from "./commute-analysis";

const TERM_MAP: Record<string, number> = { Fall: 1.2, Winter: 1.5, Spring: 1.0 };
const TIME_MAP = { early: 1.5, late: 1.4, regular: 1.0 } as const;
const SPOT_MAP = { online: 0.7, onsite: 1.0 } as const;
const TYPE_MAP: Record<string, number> = { LEC: 1.0, TUT: 0.6, LAB: 0.8, Other: 0.8 };
const COMMUTE_MAP: Record<CommuteStress, number> = { impossible: 100, high: 40, low: 5, none: 0 };

export function calculateWorkloadScore(term: string, courses: WorkloadCourseInput[]): number {
  const termType = term.split(" ")[0];
  const termCoeff = TERM_MAP[termType] || 1.2;
  let totalScore = 0;

  courses.forEach((c) => {
    const lr = c.courseRatings ?? {};
    const pr = c.profRatings ?? {};

    const lessonScore =
      (100 - (lr.liked ?? 80)) * 2 + (100 - (lr.easy ?? 80)) * 1 + (100 - (lr.useful ?? 80)) * 0.5;
    const profScore =
      (100 - (pr.liked ?? 80)) * 2 + (100 - (pr.clear ?? 80)) * 1 + (100 - (pr.engaging ?? 80)) * 0.5;

    let comVal = 0;
    if (!c.isOnline && c.commute && c.commute.length > 0) {
      comVal = Math.max(...c.commute.map((cm) => COMMUTE_MAP[cm.stress] ?? 0));
    }

    const cTime = c.time || "";
    const isEarly = cTime.includes("08:30");
    const isLate = ["18:", "19:", "20:"].some((t) => cTime.includes(t));
    const tCoeff = isEarly ? TIME_MAP.early : isLate ? TIME_MAP.late : TIME_MAP.regular;
    const sCoeff = SPOT_MAP[c.isOnline ? "online" : "onsite"];
    const typeCoeff = TYPE_MAP[c.type || "Other"] || 0.8;

    const courseWorkload = tCoeff * sCoeff * typeCoeff * (comVal + lessonScore + profScore);
    c.individualWorkload = Math.round(courseWorkload * 100) / 100;
    totalScore += courseWorkload;
  });

  return Math.round(termCoeff * totalScore * 100) / 100;
}
