# DDD monorepo architecture (HabitMaker)

This document describes the Domain-Driven Design (DDD) structure adopted in the HabitMaker Nx monorepo and how it enables Nx caching/affected-task performance.

## Goals

- Split the codebase into small, cohesive, independently buildable/testable libraries.
- Make dependencies explicit so Nx can cache and rebuild only what is affected.
- Keep domain logic framework-agnostic where possible.
- Keep the Angular app (`HabitMakerApp`) and NestJS API (`HabitMakerApi`) as composition shells.

## Layering

```
Frontend:
  feature -> data-access -> domain

Backend:
  api -> application -> domain
                  \-> infrastructure -> domain
```

Frontend `domain` is framework-free; data-access owns HTTP and state; features own screens and route-level behavior. Backend `domain` owns framework-free contracts, `application` owns use cases, `infrastructure` owns persistence/external integrations, and `api` owns Nest controllers, guards, and modules. The Nx boundary rule enforces the allowed project dependencies. Backend application services still use TypeORM entities/repositories directly in places; extracting repository ports/adapters is a follow-up rather than a completed claim.

## Workspace layout

Applications are composition roots; product code is grouped under the app or API that consumes it, then by domain and layer. Nx project names remain independent of these nested filesystem paths.

```
apps/
  habit-maker-api/          # NestJS API composition
  habit-maker-app/          # Angular PWA composition
  habit-maker-desktop/      # Tauri desktop shell
  habit-maker-landing/      # Astro marketing site

libs/
  habit-maker-app/
    admin/{data-access,domain}/
    auth/{data-access,domain,feature}/
    desktop/data-access/
    habits/{data-access,domain,feature}/
    i18n/data-access/
    settings/{data-access,domain,feature}/
    today/feature/
  habit-maker-api/
    admin/{api,application,domain,infrastructure}/
    auth/{api,application,domain,infrastructure}/
    habits/{api,application,domain,infrastructure}/
    platform/infrastructure/
    push/{api,application,domain,infrastructure}/
    settings/{api,domain,infrastructure}/
    version/{api,application,domain,infrastructure}/
  shared/
    config/
    data-access/
    test-support/

packages/
  habit-maker-ui/            # Shared Angular UI primitives
```

## Nx project conventions

- Frontend libraries use `<domain>-<layer>` project names (for example, `habit-domain`, `habit-data-access`, `habits-feature`, and `auth-data-access`).
- API libraries use `api-<domain>-<layer>` names (for example, `api-auth-application` and `api-settings-api`).
- The `desktop-data-access` project provides desktop-specific integrations; shared frontend, API, and test utilities live under `libs/shared/`.
- Tags:
  - `type:domain`, `type:data-access`, `type:feature`, `type:shared`
  - backend adds `type:application`, `type:infrastructure`, `type:api`
  - `platform:frontend` and `platform:backend` keep the two applications isolated
  - frontend scopes: `scope:habits`, `scope:auth`, `scope:i18n`, `scope:settings`, `scope:admin`, `scope:today`, `scope:shared`
  - backend scopes: `scope:api-auth`, `scope:api-habits`, `scope:api-admin`, `scope:api-push`, `scope:api-version`, `scope:api-platform`
- `domain` libraries are non-buildable, pure TypeScript (`bundler: none`).
- Angular `data-access`/`feature` libraries are non-buildable and consumed by the app bundler.
- Each library has its own `outDir` (`dist/out-tsc/<lib>`) to avoid declaration/tsbuildinfo collisions.
- Each library has a unique `dist/out-tsc/<project>` output and explicit TypeScript project references.
- The Nx ESLint plugin runs `@nx/enforce-module-boundaries` through inferred `lint` targets. Its constraints enforce platform separation and the frontend/backend layer directions.

## Ports and configuration

- `API_BASE_URL`: base URL for the API. Provided in `app.config.ts`; libraries fall back to `/api` when absent (useful in unit tests).
- `AUTH_TOKEN_PROVIDER`: minimal auth port `{ getAuthToken(): string | null }`. `AuthService` is registered via `useExisting`, so `habits-data-access` does not depend on `auth-data-access`.

## Completed migration

- Frontend habits, auth, settings, admin, i18n, Today, and desktop integrations are grouped under `libs/habit-maker-app/` by domain and layer.
- Backend auth, habits, admin, push, and version libraries are grouped under `libs/habit-maker-api/`; settings has API, domain, and infrastructure projects.
- Shared config, data-access, and test utilities live under `libs/shared/`.
- Backend database configuration is in `api-platform-infrastructure`; `HabitMakerApi` composes the Nest modules.

The apps retain composition responsibilities (providers, routes, root Nest module). Feature and backend source now live in independently addressable Nx projects and are imported through workspace aliases.
Unit specs for migrated screens, services, guards, and modules now live beside their implementations and run through their owning Nx projects. App projects retain only shell/composition tests (`HabitMakerApp`; `HabitMakerApi`, root controller/service).

## Next steps

1. Extract repository ports from backend application services and implement them in infrastructure so application no longer imports TypeORM entities directly.
2. Consider buildable/publishable libraries only where measured cache hits justify the extra build step.
3. Run `nx sync` after moving/adding libraries so TypeScript project references stay aligned.

## Caching benefits

Because each layer/domain is its own project with explicit inputs/outputs, Nx can:

- Cache typecheck/test/build per library.
- Rebuild only affected projects on change.
- Avoid recompiling the whole app when a single domain changes.
