/**
 * Pure schedule normalization and back-to-back commute stress calculation.
 * No I/O — walking-time lookup is injected.
 */

export type CommuteStress = "impossible" | "high" | "low" | "none";

export interface CommuteSegment {
  to: string | undefined;
  walk: number;
  gap: number;
  stress: CommuteStress;
  day: string;
}

export interface CourseRatingsSummary {
  liked?: number | null;
  easy?: number | null;
  useful?: number | null;
}

export interface ProfRatingsSummary {
  liked?: number | null;
  clear?: number | null;
  engaging?: number | null;
}

export interface WorkloadCourseInput {
  courseCode?: string;
  type?: string;
  isOnline?: boolean;
  days?: string[] | string;
  startTime?: string;
  endTime?: string;
  time?: string;
  room?: string;
  instructor?: string | null;
  courseRatings?: CourseRatingsSummary;
  profRatings?: ProfRatingsSummary;
  commute?: CommuteSegment[];
  individualWorkload?: number;
  [key: string]: unknown;
}

export type WalkingTimeLookup = (
  fromBuilding: string,
  fromFloor: string,
  toBuilding: string,
  toFloor: string,
) => number;

interface DailySlot {
  start: Date;
  end: Date;
  bCode: string;
  bFloor: string;
  ref: WorkloadCourseInput;
}

export function normalizeScheduleCourses(courses: WorkloadCourseInput[]): WorkloadCourseInput[] {
  return courses.map((c) => {
    const dayStr = Array.isArray(c.days) ? c.days.join("") : c.days || "";
    if (!c.time && dayStr && c.startTime && c.endTime) {
      return { ...c, time: `${dayStr} ${c.startTime} ${c.endTime}` };
    }
    return c;
  });
}

export function attachCommuteStress(
  courses: WorkloadCourseInput[],
  lookupWalkingTime: WalkingTimeLookup,
): void {
  const dayMap: Record<string, string> = { MO: "Mon", TU: "Tue", WE: "Wed", TH: "Thu", FR: "Fri" };
  const dayStruct: Record<string, DailySlot[]> = { Mon: [], Tue: [], Wed: [], Thu: [], Fri: [] };

  courses.forEach((c) => {
    const timeStr = c.time || "";
    const parts = timeStr.split(" ");
    if (parts.length < 3) return;
    const daysStr = parts[0];
    const startStr = parts[1];
    const endStr = parts[parts.length - 1];

    const roomStr = c.room || "Unknown";
    const bParts = roomStr.split(" ");
    const bCode = bParts[0];
    const bFloor = (bParts[1] && bParts[1][0]) || "1";

    let i = 0;
    while (i < daysStr.length) {
      let dKey = "";
      const nextTwo = daysStr.substring(i, i + 2);
      if (["MO", "TU", "WE", "TH", "FR"].includes(nextTwo)) {
        dKey = nextTwo;
        i += 2;
      } else if (daysStr[i] === "T" && daysStr[i + 1] === "h") {
        dKey = "TH";
        i += 2;
      } else {
        const singleMap: Record<string, string> = { M: "MO", T: "TU", W: "WE", F: "FR" };
        dKey = singleMap[daysStr[i]] || daysStr[i];
        i += 1;
      }

      const dayName = dayMap[dKey];
      if (dayName) {
        const startDate = new Date(`1970-01-01T${startStr}:00`);
        const endDate = new Date(`1970-01-01T${endStr}:00`);

        if (!isNaN(startDate.getTime()) && !isNaN(endDate.getTime())) {
          dayStruct[dayName].push({
            start: startDate,
            end: endDate,
            bCode,
            bFloor,
            ref: c,
          });
        }
      }
    }
  });

  Object.keys(dayStruct).forEach((day) => {
    const dailyCourses = dayStruct[day].sort((a, b) => a.start.getTime() - b.start.getTime());
    for (let i = 0; i < dailyCourses.length - 1; i++) {
      const curr = dailyCourses[i];
      const nxt = dailyCourses[i + 1];
      if (curr.bCode !== "ONLN" && nxt.bCode !== "ONLN") {
        const wTime = lookupWalkingTime(curr.bCode, curr.bFloor, nxt.bCode, nxt.bFloor);
        const gap = (nxt.start.getTime() - curr.end.getTime()) / 60000;
        const stress: CommuteStress =
          wTime > gap ? "impossible" : wTime > 15 || gap - wTime < 5 ? "high" : "low";

        if (!curr.ref.commute) curr.ref.commute = [];
        curr.ref.commute.push({ to: nxt.ref.courseCode, walk: wTime, gap, stress, day });
      }
    }
  });
}
