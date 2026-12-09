import express, { type Express } from "express";
import api from "./modules";
import { corsMiddleware } from "./shared/http/cors";
import { sameOriginWrites } from "./shared/http/same-origin-writes";
import { sessionMiddleware } from "./shared/http/session";
import { apiLimiter, loginLimiter } from "./shared/http/rate-limit";
import { identifyViewer } from "./modules/access/public";
import { errorHandler } from "./shared/http/error-handler";
import { requestLogger } from "./shared/http/request-logger";

function trustProxySetting(value: string | undefined): number | string {
  if (!value) return 1;
  return /^\d+$/.test(value) ? Number(value) : value;
}

const app: Express = express();
// How many reverse proxies sit in front of the API (nginx on the VM = 1).
// req.ip, and so rate limiting, depends on this being exact.
app.set("trust proxy", trustProxySetting(process.env.TRUST_PROXY));

app.use(requestLogger);
app.use(corsMiddleware);
app.use(sameOriginWrites);
app.use(express.json({ limit: "5mb" }));
app.use(sessionMiddleware);

app.use(
  [
    "/api/auth/login",
    "/api/auth/google",
    "/api/auth/register",
    "/api/auth/register/send-code",
    "/api/auth/register/verify",
    "/api/auth/reset-password/send-code",
    "/api/auth/reset-password/verify",
    "/api/auth/student-verification/send-code",
    "/api/auth/student-verification/verify-code",
  ],
  loginLimiter,
);
app.use("/api", apiLimiter);
app.use("/api", identifyViewer);
app.use("/api", api);

app.use(errorHandler);

export default app;
