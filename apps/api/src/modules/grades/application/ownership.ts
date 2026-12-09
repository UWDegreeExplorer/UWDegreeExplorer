import { db } from "@workspace/db";
import { userCourseGrades, userGradeComponents } from "@workspace/db/schema";
import { and, eq } from "drizzle-orm";

/** Whether the course grade entry belongs to the user. */
export async function ownsCourseGrade(userId: number, courseGradeId: number): Promise<boolean> {
  const [row] = await db
    .select({ id: userCourseGrades.id })
    .from(userCourseGrades)
    .where(and(eq(userCourseGrades.id, courseGradeId), eq(userCourseGrades.userId, userId)))
    .limit(1);
  return Boolean(row);
}

/** Whether the grade component belongs to one of the user's course grades. */
export async function ownsGradeComponent(userId: number, componentId: number): Promise<boolean> {
  const [row] = await db
    .select({ id: userGradeComponents.id })
    .from(userGradeComponents)
    .innerJoin(userCourseGrades, eq(userGradeComponents.courseGradeId, userCourseGrades.id))
    .where(and(eq(userGradeComponents.id, componentId), eq(userCourseGrades.userId, userId)))
    .limit(1);
  return Boolean(row);
}
