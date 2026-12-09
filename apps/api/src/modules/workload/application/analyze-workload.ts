import { parseQuestSchedule } from "../../schedule/public";
import { fetchUWFlowRatings, fetchUWFlowProfRatings } from "../../catalog/public";
import { getWalkingTime } from "../infrastructure/campus-geo";
import {
  attachCommuteStress,
  normalizeScheduleCourses,
  type WorkloadCourseInput,
} from "../domain/commute-analysis";
import { calculateWorkloadScore } from "../domain/workload-score";

export interface AnalyzeWorkloadInput {
  text?: string;
  courses?: unknown[];
  term?: string;
}

export async function analyzeWorkload(input: AnalyzeWorkloadInput) {
  const data =
    input.courses && input.term
      ? { term: input.term, courses: normalizeScheduleCourses(input.courses as WorkloadCourseInput[]) }
      : parseQuestSchedule(input.text!);

  const courseResults: WorkloadCourseInput[] = await Promise.all(
    data.courses.map(async (c) => {
      const course = c as WorkloadCourseInput;
      const code = course.courseCode || "Unknown Unknown";
      const [subject, catalog] = code.split(" ");
      const [courseRatings, profRatings] = await Promise.all([
        fetchUWFlowRatings(subject || "Unknown", catalog || "Unknown"),
        fetchUWFlowProfRatings(course.instructor || ""),
      ]);
      return { ...course, time: course.time || "", courseRatings, profRatings };
    }),
  );

  attachCommuteStress(courseResults, getWalkingTime);

  const score = calculateWorkloadScore(data.term, courseResults);
  return { term: data.term, courses: courseResults, score };
}
