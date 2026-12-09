import { parseQuestSchedule } from "../../schedule/public";
import { fetchUWFlowRatings, fetchUWFlowProfRatings } from "../../catalog/public";
import { getWalkingTime } from "../infrastructure/campus-geo";
import { attachCommuteStress, normalizeScheduleCourses } from "../domain/commute-analysis";
import { calculateWorkloadScore } from "../domain/workload-score";

export interface AnalyzeWorkloadInput {
  text?: string;
  courses?: any[];
  term?: string;
}

export async function analyzeWorkload(input: AnalyzeWorkloadInput) {
  const data =
    input.courses && input.term
      ? { term: input.term, courses: normalizeScheduleCourses(input.courses) }
      : parseQuestSchedule(input.text!);

  const courseResults = await Promise.all(
    data.courses.map(async (c: any) => {
      const code = c.courseCode || "Unknown Unknown";
      const [subject, catalog] = code.split(" ");
      const [courseRatings, profRatings] = await Promise.all([
        fetchUWFlowRatings(subject || "Unknown", catalog || "Unknown"),
        fetchUWFlowProfRatings(c.instructor || ""),
      ]);
      return { ...c, time: c.time || "", courseRatings, profRatings };
    }),
  );

  attachCommuteStress(courseResults, getWalkingTime);

  const score = calculateWorkloadScore(data.term, courseResults);
  return { term: data.term, courses: courseResults, score };
}
