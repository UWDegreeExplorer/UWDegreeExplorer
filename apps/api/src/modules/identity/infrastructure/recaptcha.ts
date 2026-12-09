import { logger } from "../../../shared/infrastructure/logger";

export async function verifyRecaptcha(token: string | undefined): Promise<boolean> {
  if (!process.env.RECAPTCHA_SECRET_KEY) {
    logger.warn("RECAPTCHA_SECRET_KEY not set, skipping verification");
    return true;
  }
  if (!token) return false;

  try {
    const response = await fetch("https://www.google.com/recaptcha/api/siteverify", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: `secret=${process.env.RECAPTCHA_SECRET_KEY}&response=${token}`,
    });
    const data = (await response.json()) as { success?: boolean };
    return Boolean(data.success);
  } catch (error) {
    logger.error({ error }, "reCAPTCHA verification error");
    return false;
  }
}
