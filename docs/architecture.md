# Architecture Overview

This project is a `pnpm` Monorepo built as a **Modular Monolith** using **Vertical Slice Architecture (VSA)** and lightweight **Domain-Driven Design (DDD)**.

## Workspace Structure

- **`apps/`**: Deployable applications
  - `api`: Express backend organized as a modular monolith (`src/modules/*`, `src/shared/*`).
  - `web`: User-facing React application (Vite, React Query, Tailwind CSS, `src/features/*` mirroring API modules).
  - `admin`: Moderation / admin React console.
- **`packages/`**: Shared libraries and contracts
  - `planner-engine`: Pure TypeScript degree-audit rule engine and prerequisite parser/evaluator (zero I/O).
  - `db`: Drizzle ORM PostgreSQL schema and migrations.
  - `api-zod`: Zod schemas generated from `lib/api-spec`.
  - `api-client-react` / `admin-api-client`: Orval-generated React Query clients.
- **`lib/api-spec/`**: OpenAPI specifications (`openapi.yaml`, `admin-openapi.yaml`).

## Backend Architecture (`apps/api`)

### Bounded Contexts (`src/modules/*`)
`system`, `identity`, `forum`, `messaging`, `notifications`, `moderation`, `degree`, `catalog`, `schedule`, `workload`, `grades`.

Each module follows a consistent internal layout (only adding layers when complexity justifies them):
- `features/` — Vertical slices (one file per endpoint / use case).
- `domain/` — Pure domain rules, types, and ports (zero DB, ORM, HTTP, or infrastructure imports).
- `application/` — Shared use-case orchestration and DB-backed workflows.
- `infrastructure/` — Database repositories, external API adapters, read models.
- `public.ts` — The sole synchronous entry point other modules may import.
- `subscriptions.ts` — Explicit event handlers registered at the composition root (`src/modules/index.ts`).

### Enforced Module Boundaries
Guarded automatically by `apps/api/test/architecture.test.ts`:
1. A module imports another module only through its `public.ts`.
2. `shared/` never imports a module.
3. Vertical slices never import other slices.
4. `domain/` never imports `@workspace/db`, `drizzle-orm`, `express`, or `infrastructure`/`application`/`features`/`http`/`events`.

Cross-module side effects use the in-process transactional event bus (`src/shared/events/event-bus.ts`), where subscribers receive the publisher's `DbExecutor` so writes commit or roll back atomically.

## Frontend Architecture (`apps/web`)

- Feature directories under `src/features/*` mirror backend modules.
- Cross-feature imports must go through `@/features/<name>` (`index.ts`), enforced by `apps/web/scripts/check-feature-boundaries.mjs`.
