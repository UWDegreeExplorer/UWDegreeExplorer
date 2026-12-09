import { db, userSchedules } from "@workspace/db";
import { eq } from "drizzle-orm";

/** Every term schedule the user has saved. `data` is the list of parsed course sections. */
export async function listSavedSchedules(userId: number) {
  return db.select().from(userSchedules).where(eq(userSchedules.userId, userId));
}

/** Every (term, course code) pair across the user's saved schedules. */
export async function listScheduledCourses(userId: number): Promise<{ term: string; courseCode: string }[]> {
  const schedules = await listSavedSchedules(userId);
  return schedules.flatMap((schedule) =>
    ((schedule.data as { courseCode?: string }[] | null) ?? [])
      .filter((course) => course.courseCode)
      .map((course) => ({ term: schedule.term, courseCode: course.courseCode! })),
  );
}
