# OctoFit Tracker architecture

OctoFit Tracker is a three-tier application for a school fitness program. The starter code includes API contracts and intentionally incomplete implementation points so you can use GitHub Copilot agent mode in a test-driven loop.

![Three-tier OctoFit architecture](../.github/images/octofit-architecture.svg)

## Tier boundaries

- **Presentation tier**: React 19, Vite, React Router, Bootstrap, and a shared API client in `octofit-tracker/frontend/src`.
- **Logic tier**: Express and TypeScript routes/services in `octofit-tracker/backend/src` expose `/api/*` behavior on port `8000`.
- **Data tier**: Mongoose models and seed data in `octofit-tracker/backend/src/models` and `src/scripts/seed.ts` persist to MongoDB on port `27017`.

## Ports and environment rules

- MongoDB: `27017`
- Express API: `8000`
- Vite frontend: `5173`
- The browser calls relative `/api` paths. Vite proxies them to `http://localhost:8000`, so the unauthenticated API port stays private in Codespaces. `VITE_API_BASE_URL` can override the base URL.

## API contract

| Capability | Method and path | Expected behavior |
| --- | --- | --- |
| Activity tracking | `GET /api/activities`, `POST /api/activities` | List and create valid activity records. POST accepts `userId`, `teamId`, `type`, and `minutes`; `userId` and `teamId` must be well-formed IDs for an existing user and team; otherwise respond with a deliberate 4xx (never a 500 from a cast error). A created activity stores the submitted `user`, `team`, `type`, and `minutes` plus computed `points` and `occurredAt`. |
| Teams | `GET /api/teams`, `POST /api/teams` | List and create teams with members. Created and listed teams keep the submitted `name` and `mascot`. Reject a team without a name with `400`. |
| Leaderboard | `GET /api/leaderboard` | Return teams ordered by the sum of their activity points, highest first. Each entry has `teamName`, `totalPoints`, and a 1-based `rank`. |
| Workout suggestions | `GET /api/workouts/suggestions/:userEmail` | Recommend workouts from recent activity patterns for the matching seeded user's email address. The first suggestion's `focus` matches that user's goal or recent activity, with a `reason` explaining why. An email with no matching user returns a deliberate 4xx (for example, `404`). |

## Implementation decisions

Record your plan here before editing code.

- Presentation tier decision: Render React routes for each capability with Bootstrap UI and the shared API client, including loading, empty, success, and accessible error states.
- Logic tier decision: Implement Express `/api/*` routes and explicit services that validate input, perform Mongoose operations, and return deliberate 4xx responses.
- Data tier decision: Define Mongoose schemas for all entities and seed stable demo records with upserts while preserving unrelated records and existing team membership data.
- Activity tracking approach: Validate user/team ObjectIds and existing references, create activities with submitted fields plus positive points and an occurrence timestamp, and list persisted activities.
- Team management approach: Require a team name and mascot, default members to an empty array, validate member ObjectIds, and expose created/listed teams with their member IDs.
- Leaderboard approach: Sum each team's activity points, sort teams from highest to lowest, and return team name, total points, and a 1-based rank.
- Workout suggestions approach: Resolve a user's fitness goal and recent activity by email, select matching workout suggestions with explanatory reasons, and return a 4xx for unknown users.

## Test plan

Record the commands you run and what each failure means.

- Data-tier command: `npm run test:data --prefix octofit-tracker/backend` — Failure means a Mongoose model, seed fixture, idempotency rule, or data relationship is broken.
- API command: `npm run test:api --prefix octofit-tracker/backend` — Failure means an Express route, service behavior, validation response, or API contract is incorrect.
- Frontend command: `npm test --prefix octofit-tracker/frontend` — Failure means a route or presentation state does not meet the React, API, loading, empty, or accessible error contract.
- Backend build command: `npm run build --prefix octofit-tracker/backend` — Failure means the Express or TypeScript backend has a compilation or type-checking error.
- Frontend build command: `npm run build --prefix octofit-tracker/frontend` — Failure means the React/Vite frontend has a compilation or bundling error.
