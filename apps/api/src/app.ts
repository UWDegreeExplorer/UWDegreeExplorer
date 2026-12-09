import express, { type Express } from "express";
import api from "./modules";
import { corsMiddleware } from "./shared/http/cors";
import { sessionMiddleware } from "./shared/http/session";
import { apiLimiter, loginLimiter } from "./shared/http/rate-limit";
import { createStatusCheck } from "./shared/http/status-check";
import { isAccountBlocked } from "./modules/identity/public";
import { errorHandler } from "./shared/http/error-handler";
import { requestLogger } from "./shared/http/request-logger";

const app: Express = express();
app.set("trust proxy", 1);

app.use(requestLogger);
app.use(corsMiddleware);
app.use(express.json({ limit: "5mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(sessionMiddleware);

app.use(
  [
    "/api/auth/login",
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
app.use("/api", createStatusCheck(isAccountBlocked));
app.use("/api", api);

app.use(errorHandler);

export default app;
