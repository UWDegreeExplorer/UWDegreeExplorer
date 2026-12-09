/**
 * Runs in every test worker before any app module is imported.
 * Pins all environment variables so that the real `.env` (loaded by dotenv,
 * which never overrides existing keys) cannot leak production values in.
 */
import { vi } from "vitest";

const url = process.env.TEST_DATABASE_URL ?? "postgresql://postgres@127.0.0.1:54329/uwde_test";
if (!/@(127\.0\.0\.1|localhost)[:/]/.test(url)) {
  throw new Error(`Refusing to run tests against non-local database: ${url}`);
}

Object.assign(process.env, {
  DATABASE_URL: url,
  NODE_ENV: "development",
  LOG_LEVEL: "silent",
  SESSION_SECRET: "test-session-secret",
  JWT_SECRET: "test-jwt-secret",
  RECAPTCHA_SECRET_KEY: "",
  RESEND_API_KEY: "",
  SMTP_HOST: "",
  SMTP_PORT: "",
  SMTP_USER: "",
  SMTP_PASS: "",
  GOOGLE_CLIENT_ID: "test-google-client",
});

// Never send real email from tests.
vi.mock("nodemailer", () => {
  const transport = { sendMail: vi.fn(async () => ({ messageId: "test" })) };
  const api = {
    createTransport: vi.fn(() => transport),
    createTestAccount: vi.fn(async () => ({ user: "u", pass: "p" })),
    getTestMessageUrl: vi.fn(() => ""),
  };
  return { default: api, ...api };
});
