# Architecture Overview

This project is a `pnpm` Monorepo built as a **Modular Monolith** using **Vertical Slice Architecture (VSA)** and lightweight **Domain-Driven Design (DDD)**.

## Workspace Structure

- **`apps/`**: Deployable applications
  - `api`: Express backend organized as a modular monolith (`src/modules/*`, `src/shared/*`).
  - `web`: User-facing React application (Vite, React Query, Tailwind CSS, `src/features/*` mirroring API modules).
  - `admin`: Moderation / admin React console.
- **`packages/`**: Shared libraries and contracts
  - `api-spec`: The OpenAPI specification (`openapi.yaml`) and the orval config that generates the two packages below. Admin routes carry the `admin` tag.
  - `api-client-react`: Generated React Query client, used by both `web` and `admin`.
  - `api-zod`: Generated Zod schemas; the API validates request bodies and queries with them.
  - `db`: Drizzle ORM PostgreSQL schema and migrations.
  - `degree-engine`: Pure TypeScript degree-audit rule engine (zero I/O).
  - `forum-sections`: The forum's section keys and labels, read by the API, `web` and `admin`.

## Backend Architecture (`apps/api`)

### Bounded Contexts (`src/modules/*`)
`access`, `system`, `identity`, `forum`, `messaging`, `notifications`, `moderation`, `degree`, `catalog`, `schedule`, `workload`, `grades`.

Each module follows a consistent internal layout (only adding layers when complexity justifies them):
- `features/` — Vertical slices (one file per endpoint / use case).
- `domain/` — Pure domain rules, types, and ports (zero DB, ORM, HTTP, or infrastructure imports).
- `application/` — Shared use-case orchestration and DB-backed workflows.
- `infrastructure/` — Database repositories, external API adapters, read models.
- `public.ts` — The sole synchronous entry point other modules may import.
- `subscriptions.ts` — Explicit event handlers registered at the composition root (`src/modules/index.ts`).

### Access control (`modules/access`)
- `identifyViewer` runs once per `/api` request: it loads the session's account, signs out blocked accounts, and sets `req.viewer` (`{ id, isAdmin }` or `null`).
- There are two global roles: **member** (any signed-in, unblocked account) and **admin**. Slices use `requireAuth` / `requireAdmin`, and read the viewer with `currentViewer`, `currentUserId` or `optionalViewer`.
- Ownership and resource-scoped roles are decided by the owning module's domain rules, which take a `Viewer`: for example `forum/domain` (`canRemoveContent`, `visibleAuthorId`). A future project module keeps its managers (several per project) in its own table and rules, for example `canManageProject(project, viewer)`.

### HTTP conventions (`src/shared/http`)
- Every error response is `{ message }`. Slices throw `badRequest` / `forbidden` / `notFound` / `HttpError`; use cases and domain rules throw `NotFoundError` / `RuleViolationError` from `src/shared/errors.ts`, which the error handler maps to 404 / 409.
- `idParam`, `parseBody` and `parseQuery` (`shared/http/request.ts`) parse route ids and validate input with the generated `@workspace/api-zod` schemas.
- Express 5 forwards rejected promises to the error handler, so slices do not wrap their work in `try/catch`.

### Enforced Module Boundaries
Guarded automatically by `apps/api/test/architecture.test.ts`:
1. A module imports another module only through its `public.ts`.
2. `shared/` never imports a module.
3. Vertical slices never import other slices (files starting with `_` are helpers for the slices next to them).
4. `domain/` never imports `@workspace/db`, `drizzle-orm`, `express`, or `infrastructure`/`application`/`features`/`http`/`events`.

Cross-module side effects use the in-process transactional event bus (`src/shared/events/event-bus.ts`), where subscribers receive the publisher's `DbExecutor` so writes commit or roll back atomically.

## Frontend Architecture (`apps/web`)

- Feature directories under `src/features/*` mirror backend modules; `navigation` owns the app shell.
- Cross-feature imports must go through `@/features/<name>` (`index.ts`), enforced by `apps/web/scripts/check-feature-boundaries.mjs`.
- `features/navigation/sections.tsx` lists what each section shows and its URL; the desktop, tablet and mobile shells (`ShellLayouts.tsx`) only arrange that content.
