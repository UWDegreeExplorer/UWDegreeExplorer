/**
 * identity module — Accounts, sessions, registration, password and student-email verification.
 *
 * Each file in ./features is one vertical slice (one use case = one endpoint).
 * Slices are mounted in order; keep static paths before parameterised ones.
 */
import { Router, type IRouter } from "express";
import register from "./features/register";
import login from "./features/login";
import googleLogin from "./features/google-login";
import logout from "./features/logout";
import getCurrentUser from "./features/get-current-user";
import updateCurrentUser from "./features/update-current-user";
import requestRegistrationCode from "./features/request-registration-code";
import completeRegistration from "./features/complete-registration";
import deleteAccount from "./features/delete-account";
import requestPasswordReset from "./features/request-password-reset";
import resetPassword from "./features/reset-password";
import changePassword from "./features/change-password";
import requestStudentVerification from "./features/request-student-verification";
import confirmStudentVerification from "./features/confirm-student-verification";

export const identityModule: IRouter = Router();

identityModule.use(
  register,
  login,
  googleLogin,
  logout,
  getCurrentUser,
  updateCurrentUser,
  requestRegistrationCode,
  completeRegistration,
  deleteAccount,
  requestPasswordReset,
  resetPassword,
  changePassword,
  requestStudentVerification,
  confirmStudentVerification,
);
