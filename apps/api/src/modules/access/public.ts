/**
 * access — who is making a request and which global role they hold.
 *
 * Global roles are `member` (any signed-in, unblocked account) and `admin`.
 * Ownership ("only the author may edit") and resource-scoped roles (a
 * project's managers) are decided by the owning module's domain rules,
 * which take a `Viewer` from here.
 */
export type { Viewer } from "./domain/viewer";
export {
  identifyViewer,
  requireAuth,
  requireAdmin,
  optionalViewer,
  currentViewer,
  currentUserId,
} from "./infrastructure/http-guards";
