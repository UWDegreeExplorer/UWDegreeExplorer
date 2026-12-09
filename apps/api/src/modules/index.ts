/**
 * Composition root for all feature modules.
 *
 * The API is a modular monolith: each module under ./ owns its use cases
 * (vertical slices in `features/`), its domain logic (`domain/`), shared
 * use-case code (`application/`) and its adapters (`infrastructure/`).
 *
 * Rules (enforced by test/architecture.test.ts):
 * - A module calls another module only through that module's `public.ts`,
 *   or reacts to its events in `subscriptions.ts` (see shared/events).
 * - Writes to a table go through the module that owns it. Read models may
 *   join other modules' tables for display (e.g. the admin console).
 * - A slice never imports another slice.
 */
import { Router, type IRouter } from "express";
import { systemModule } from "./system";
import { identityModule } from "./identity";
import { forumModule } from "./forum";
import { messagingModule } from "./messaging";
import { notificationsModule } from "./notifications";
import { registerNotificationSubscriptions } from "./notifications/subscriptions";
import { moderationModule } from "./moderation";
import { registerModerationSubscriptions } from "./moderation/subscriptions";
import { degreeModule } from "./degree";
import { catalogModule } from "./catalog";
import { scheduleModule } from "./schedule";
import { workloadModule } from "./workload";
import { gradesModule } from "./grades";

registerModerationSubscriptions();
registerNotificationSubscriptions();

const api: IRouter = Router();

api.use(
  systemModule,
  identityModule,
  forumModule,
  messagingModule,
  notificationsModule,
  moderationModule,
  degreeModule,
  catalogModule,
  scheduleModule,
  workloadModule,
  gradesModule,
);

export default api;
