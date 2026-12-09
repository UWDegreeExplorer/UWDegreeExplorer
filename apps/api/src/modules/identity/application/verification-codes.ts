import { db, emailVerificationsTable } from "@workspace/db";
import { eq } from "drizzle-orm";
import crypto from "crypto";
import { sendVerificationEmail } from "../../../shared/infrastructure/email";
import { logger } from "../../../shared/infrastructure/logger";
import { MAX_VERIFICATION_ATTEMPTS } from "../domain/auth-policy";
import { normalizeEmail } from "../domain/student-email";

export type VerificationPurpose = "register" | "reset_password" | "student_verification";

function safeCodeEquals(a: string, b: string): boolean {
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function requestVerificationCode(
  email: string,
  purpose: VerificationPurpose,
  pendingUserData?: unknown,
): Promise<{ success: boolean; message: string }> {
  const normalizedEmail = normalizeEmail(email);
  const now = new Date();
  const fiveMinutesAgo = new Date(now.getTime() - 5 * 60 * 1000);
  const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);

  const [attempt] = await db
    .select()
    .from(emailVerificationsTable)
    .where(eq(emailVerificationsTable.email, normalizedEmail))
    .limit(1);

  if (attempt) {
    if (attempt.resetAt < now) {
      await db
        .update(emailVerificationsTable)
        .set({ dailyCount: 0, resetAt: tomorrow })
        .where(eq(emailVerificationsTable.email, normalizedEmail));
      attempt.dailyCount = 0;
    }

    if (attempt.dailyCount >= 5) {
      return {
        success: false,
        message: "Daily verification limit reached (5 per day). Please try again tomorrow.",
      };
    }

    if (attempt.lastAttemptAt && attempt.lastAttemptAt > fiveMinutesAgo) {
      const waitSeconds = Math.ceil((attempt.lastAttemptAt.getTime() + 5 * 60 * 1000 - now.getTime()) / 1000);
      return {
        success: false,
        message: `Please wait ${waitSeconds} seconds before requesting another code.`,
      };
    }
  }

  const code = crypto.randomInt(100000, 999999).toString();
  const expiresAt = new Date(now.getTime() + 5 * 60 * 1000);
  const serializedPending = pendingUserData ? JSON.stringify(pendingUserData) : null;

  if (attempt) {
    await db
      .update(emailVerificationsTable)
      .set({
        purpose,
        code,
        expiresAt,
        failedAttempts: 0,
        dailyCount: attempt.dailyCount + 1,
        lastAttemptAt: now,
        pendingUserData: serializedPending,
      })
      .where(eq(emailVerificationsTable.email, normalizedEmail));
  } else {
    await db.insert(emailVerificationsTable).values({
      email: normalizedEmail,
      purpose,
      code,
      expiresAt,
      failedAttempts: 0,
      dailyCount: 1,
      lastAttemptAt: now,
      resetAt: tomorrow,
      pendingUserData: serializedPending,
    });
  }

  try {
    await sendVerificationEmail(normalizedEmail, code);
    return { success: true, message: "Verification code sent." };
  } catch (err) {
    logger.error({ err, email: normalizedEmail }, "Failed to send verification email");
    return { success: false, message: "Failed to send email. Please try again later." };
  }
}

export async function verifyCode(
  email: string,
  code: string,
  purpose: VerificationPurpose,
): Promise<{ success: boolean; message: string; pendingUserData?: any }> {
  const normalizedEmail = normalizeEmail(email);
  const [attempt] = await db
    .select()
    .from(emailVerificationsTable)
    .where(eq(emailVerificationsTable.email, normalizedEmail))
    .limit(1);

  if (
    !attempt ||
    !attempt.code ||
    attempt.purpose !== purpose ||
    attempt.expiresAt < new Date() ||
    attempt.failedAttempts >= MAX_VERIFICATION_ATTEMPTS
  ) {
    return { success: false, message: "Invalid or expired verification code." };
  }

  if (!safeCodeEquals(attempt.code, code.trim())) {
    const nextFailures = attempt.failedAttempts + 1;
    await db
      .update(emailVerificationsTable)
      .set({
        failedAttempts: nextFailures,
        ...(nextFailures >= MAX_VERIFICATION_ATTEMPTS ? { code: "", expiresAt: new Date(0) } : {}),
      })
      .where(eq(emailVerificationsTable.email, normalizedEmail));
    return { success: false, message: "Invalid or expired verification code." };
  }

  await db
    .update(emailVerificationsTable)
    .set({ code: "", expiresAt: new Date(0), failedAttempts: 0 })
    .where(eq(emailVerificationsTable.email, normalizedEmail));

  return {
    success: true,
    message: "Verified.",
    pendingUserData: attempt.pendingUserData ? JSON.parse(attempt.pendingUserData) : null,
  };
}
