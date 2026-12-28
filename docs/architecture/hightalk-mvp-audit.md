# HighTalk MVP Architecture Audit (LEARN-8)

**Audit date:** 2026-12-14  
**Repository:** [MeirGerby/learn-english-app](https://github.com/MeirGerby/learn-english-app)  
**Audited ref:** `main` at `ceec49c820602f06625bc4cda3e2e70dea30de8c`  
**Scope:** Existing application architecture, reusable components, letter-unit MVP implementation, backend/data gaps, deployment and verification.

## Executive summary

HighTalk is no longer a frontend-only prototype. The current `main` branch is an Nx + pnpm TypeScript monorepo with a React learning app, a Hono/tRPC BFF, shared Zod contracts, a Drizzle/PostgreSQL data layer, authentication, student progress, admin pages, eight separate game experiences, 26 static alphabet stories, and a teacher-managed letter-unit feature.

The core teacher-authored letter-unit path has already been implemented on `main`: an admin can edit one unit per letter, save it as a draft or publish it, students can read published units, and signed-in students can mark a unit complete. The immediate roadmap should therefore **extend and harden the existing implementation**, not introduce a new NestJS/Turborepo stack or rebuild the letter-unit feature.

The current implementation is a useful vertical slice, but it is not yet a complete interactive learning unit: the practice prompt is displayed as text, completion is a single button, and progress records only binary unit completion. There is no per-question attempt model, no content version history, and no media upload flow for letter units.

## 1. Current architecture

### Workspace and tooling

- **Monorepo:** Nx 23 with pnpm workspaces.
- **Runtime:** Node.js 22+ (CI currently uses Node 24).
- **Frontend:** React 19, Vite 8, TypeScript 6, TanStack Router, TanStack Query, Tailwind CSS 4.
- **API/BFF:** Hono with tRPC 11; deployed through a Vercel Node/serverless entry point.
- **Contracts:** Shared Zod schemas and TypeScript types in `apps/english/contract`.
- **Database:** PostgreSQL (configured for Neon use) with Drizzle ORM and SQL migrations.
- **Shared libraries:** `libs/ts/db`, `libs/ts/bff`, `libs/ts/ui`, `libs/ts/logging`.
- **Dependency injection:** Awilix container in the BFF.
- **Frontend server state:** TanStack Query + tRPC; authentication and placement are exposed through React context.

### High-level dependency map

```text
apps/english/web (React)
  ├── @learn-english/english-contract (Zod inputs/outputs)
  ├── @learn-english/english-bff (AppRouter types)
  ├── @learn-english/ui
  └── tRPC client + TanStack Query
             │ HTTP /trpc
             ▼
apps/english/bff (Hono + tRPC routers)
  ├── auth / admin / lessons / letter-units / progress
  ├── domain services (Awilix)
  └── @learn-english/db
             │ Drizzle
             ▼
PostgreSQL
  ├── users / user_stats
  ├── words / user_word_progress / practice_sessions
  ├── lesson_progress
  ├── letter_units
  └── materials / feedback / course_items
```

The repository currently uses a **Hono BFF**, not NestJS. Nx is the active monorepo orchestrator, not Turborepo. These are established project choices and should be preserved unless a measured need justifies a migration.

## 2. Existing product surface

### Frontend routes and features

The frontend is organized by feature under `apps/english/web/src/features` and routes under `src/routes`.

- Authentication: login, registration, password reset, account.
- Student experience: home, placement test, course, lessons, stories.
- Admin experience: overview, students, content, letter units, notes.
- Existing games: flashcards, fill-in-the-blank, listening, scramble, sentence builder, speed round, type-word, word match.
- Materials: student-facing materials and admin upload flow.
- Stories: 26 static letter stories, with local audio assets for letter names and example words.

**Reuse decision:** Keep all existing game feature modules and story/audio content. Integrate them into a lesson/unit flow through explicit entry points; do not replace them with a generic engine as a prerequisite for the first MVP.

### Existing backend capabilities

The BFF already contains routers/services for:

- Authentication and password reset.
- Admin dashboard and student summaries.
- Words and user statistics.
- Game practice sessions and per-word progress.
- Conversation lessons and lesson completion.
- Teacher-authored letter units.
- Course content, feedback and materials.

Authentication uses Argon2 password hashes and signed JWTs. Admin procedures are guarded on the server. Admin status is assigned at registration from the server-side `ADMIN_EMAILS` configuration.

## 3. Existing letter-unit vertical slice

### Teacher flow

The admin area has a dedicated **יחידות אותיות** tab. It supports selecting A–Z and editing:

- Letter, title and story.
- Anchor word and Hebrew translation.
- A practice prompt.
- Optional image URL and audio URL.
- A published checkbox.

Saving writes through `letterUnits.save`. The BFF uses an upsert keyed by letter, so the data model currently supports one current unit per letter. Draft and published states are represented by a boolean.

**Reuse decision:** Keep the current admin tab, Zod contract, router, service and database table. Improve this feature in place rather than creating a second authoring subsystem.

### Student flow

The stories page requests published units. If a published unit exists for the selected letter, it renders that unit; otherwise it renders the existing static story. A published unit displays its story, optional image/audio links, anchor word, translation and practice prompt.

Signed-in students can request completion. The BFF checks that the letter unit is published and writes `letter-unit:<LETTER>` to `lesson_progress`. The progress query is scoped to the authenticated user.

**Reuse decision:** Preserve the existing stories route and static fallback. Add the interactive practice experience to the published-unit rendering path.

### Data model

Migration `0005_letter_units.sql` creates `letter_units` with a unique letter, content fields, optional media URLs, a `published` boolean, and timestamps.

The existing `lesson_progress` table stores a user ID, a free-form lesson ID and completion timestamp. It has a composite primary key on user + lesson ID. Letter-unit completion reuses this table.

## 4. Gaps against the next MVP

| Area | Current state | Gap / recommended next step |
|---|---|---|
| Teacher authoring | Text fields and URL inputs; save draft/publish | Add media upload/storage, preview, clearer publish/unpublish workflow and better save/error states. |
| Publishing | A boolean checkbox is saved together with the content | Separate the publish action from editing; consider confirmation and published-content safeguards. |
| Content history | Upsert overwrites the current row for a letter | Add content versioning or immutable published snapshots before frequent teacher edits. |
| Student practice | A textual prompt is displayed | Implement at least one real interactive exercise type with answer validation and feedback. |
| Games | Eight independent game feature modules | Reuse existing games through adapters/links; a shared exercise engine is not required for the first vertical slice. |
| Progress | One binary completion row per unit | Add attempt/answer records and exercise-level outcomes; retain unit completion as a derived or explicit summary. |
| Progress/content relationship | Completion key is `letter-unit:<LETTER>` | Associate attempts with a specific published content version so edits do not rewrite the meaning of historical progress. |
| Unit structure | Fixed fields for one story, one word and one prompt | Introduce flexible content blocks only when a real lesson requires multiple content types; avoid premature generalization. |
| Authorization | Server-side admin/student procedures; admin email allowlist at registration | Document and operationalize admin provisioning. Changing `ADMIN_EMAILS` is not retroactive for existing accounts. |
| Media | Letter units store external image/audio URLs | Define trusted storage, upload limits, file validation and URL lifecycle. Existing materials upload is a separate PDF feature. |
| Automated coverage | CI runs lint, typecheck, build and tests | Add dedicated tests for letter-unit draft visibility, admin-only mutations, published-only student reads, completion and per-user isolation. |
| Database deployment | SQL migrations are checked in; manual `db:migrate` script exists | Define a controlled production migration step. The GitHub Pages workflow builds the web app and does not run DB migrations. |

## 5. Important implementation observations

1. **Completion is not proof of learning yet.** The student can click “סיימתי את היחידה” without answering the displayed practice prompt. Treat this as a completion acknowledgement, not an assessment result.
2. **Letter progress is binary.** The current letter-unit path does not persist answers, attempts, scores or mastery. The broader app already has `practice_sessions` and `user_word_progress`, but those are not currently wired to letter-unit practice.
3. **Published content is mutable.** Saving the same letter updates the existing row. A student who completed letter A still sees the same completion key after its story or prompt changes. Introduce version-aware progress before relying on historical learning analytics.
4. **No dedicated letter-unit test suite was found.** The current BFF router tests cover generic auth/admin guards and other existing flows, but do not exercise the letter-unit service/router contract directly.
5. **Admin provisioning is configuration-based.** `isAdmin` is computed at registration using `ADMIN_EMAILS`; changing the variable later does not automatically update existing users.
6. **Media upload is not implemented for letter units.** The editor accepts URLs only. Do not assume the existing PDF materials upload is a general-purpose image/audio asset service.
7. **The static alphabet stories remain valuable fallback content.** Keep them available when no published teacher unit exists for a letter.

## 6. Build, CI and deployment observations

- The latest inspected `main` commit is `ceec49c820602f06625bc4cda3e2e70dea30de8c` (Vercel Node serverless entry point).
- The CI workflow runs frozen pnpm install, format check, Nx sync check, then lint, typecheck, build and test targets.
- CI run [49177729303](https://github.com/MeirGerby/learn-english-app/actions/runs/49177729303) completed successfully for the audited `main` commit.
- The GitHub Pages workflow builds `@learn-english/english-web` and points it at the separately hosted BFF. The BFF has a Vercel entry point under `apps/english/bff/api/index.ts`.
- The checked-in deployment workflow does not run database migrations. Production database migration execution and required environment variables must be verified in the deployment environment before relying on the letter-unit API in production.
- The branch `feat/hightalk-letter-unit-mvp` is currently diverged from `main` (31 commits ahead and 9 behind at audit time). Do not merge it wholesale without reconciling the diff; the current `main` already contains a letter-unit implementation.

## 7. Recommended implementation path

Proceed in this order, building on the current code:

1. **Close the data and security gaps:** add letter-unit router/service tests, validate student/admin access, test draft invisibility and completion isolation.
2. **Make practice real:** add one interactive exercise to the published letter-unit page, validate answers on the client/API as appropriate, and show corrective feedback.
3. **Persist attempts:** introduce a small attempt/answer model linked to user, letter unit and content version; do not overbuild a generic course engine yet.
4. **Protect published history:** introduce content versions or immutable published snapshots before enabling edits to published content at scale.
5. **Improve teacher authoring:** add preview and managed image/audio uploads after the storage choice is made.
6. **Verify production operations:** confirm BFF environment variables, database connectivity and migration execution; add an explicit, controlled migration procedure to release operations.

## 8. Acceptance checklist for LEARN-8

- [x] Existing architecture and major request/data flow documented.
- [x] Reusable frontend features and existing games identified.
- [x] Current letter-unit implementation mapped end to end.
- [x] Backend, database, authorization and deployment gaps documented.
- [x] A concrete next implementation path recorded.
- [x] No application code or existing game behavior changed as part of this audit.

## Source files reviewed

- [Nx workspace package](../package.json)
- [Frontend routes and stories page](../apps/english/web/src/features/stories/components/stories-page.tsx)
- [Admin letter-unit editor](../apps/english/web/src/features/admin/components/letter-units-tab.tsx)
- [Letter-unit tRPC router](../apps/english/bff/src/letter-units/letter-units.router.ts)
- [Letter-unit service](../apps/english/bff/src/letter-units/letter-units.service.ts)
- [Zod contract](../apps/english/contract/src/schemas.ts)
- [Database schema](../libs/ts/db/src/schema.ts)
- [Letter-unit migration](../libs/ts/db/migrations/0005_letter_units.sql)
- [CI workflow](../.github/workflows/ci.yml)
- [GitHub Pages deployment workflow](../.github/workflows/deploy.yml)
