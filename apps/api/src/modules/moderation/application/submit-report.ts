import { db, reportsTable } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { findComment, findPost } from "../../forum/public";

export type ReportTargetType = "post" | "comment";

export type SubmitReportResult =
  | { ok: true }
  | { ok: false; status: 404 | 409; message: string };

export async function submitReport(input: {
  reporterId: number;
  targetType: ReportTargetType;
  targetId: number;
  reason: string;
  details: string | null;
}): Promise<SubmitReportResult> {
  const target =
    input.targetType === "post"
      ? await findPost(input.targetId)
      : await findComment(input.targetId);

  if (!target) {
    const label = input.targetType === "post" ? "Post" : "Comment";
    return { ok: false, status: 404, message: `${label} not found` };
  }

  const [existing] = await db
    .select({ id: reportsTable.id })
    .from(reportsTable)
    .where(
      and(
        eq(reportsTable.reporterId, input.reporterId),
        eq(reportsTable.targetType, input.targetType),
        eq(reportsTable.targetId, input.targetId),
        eq(reportsTable.status, "pending"),
      ),
    )
    .limit(1);

  if (existing) {
    return {
      ok: false,
      status: 409,
      message: `You have already reported this ${input.targetType} and it is pending review.`,
    };
  }

  await db.insert(reportsTable).values({
    reporterId: input.reporterId,
    targetType: input.targetType,
    targetId: input.targetId,
    reason: input.reason,
    details: input.details,
  });

  return { ok: true };
}
