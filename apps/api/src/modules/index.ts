/**
 * Composition root for all feature modules.
 *
 * The API is a modular monolith: each module under ./ owns its use cases
 * (vertical slices in `features/`), its domain logic (`domain/`) and its
 * adapters (`infrastructure/`). Modules talk to each other through
 * `shared/events` rather than by reaching into each other's tables.
 */
import { Router, type IRouter } from "express";
import { systemModule } from "./system";
import { identityModule } from "./identity";
import { forumModule } from "./forum";
import { messagingModule } from "./messaging";
import { notificationsModule } from "./notifications";
import { moderationModule } from "./moderation";
import { degreeModule } from "./degree";
import { catalogModule } from "./catalog";
import { plannerModule } from "./planner";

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
  plannerModule,
);

export default api;
