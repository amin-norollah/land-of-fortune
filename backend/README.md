# Land of Fortune: backend

The game server behind [Land of Fortune](../README.md). A NestJS API that owns the world, the
economy and the war: every village, tile, coin and battle lives here.

> Its successor, [Kinhold](https://toyfox.app/en/apps/kinhold/), takes the idea much further. See
> the [main README](../README.md).

**At a glance:** 44 REST endpoints · 40 Prisma models · 16 feature modules · 7 scheduled jobs ·
protobuf for map and battle data · Redis cache in front of PostgreSQL.

<p align="center"><img src="docs/swagger.png" width="720" alt="Swagger UI of the API" /></p>

## Stack

| Layer | Choice |
|---|---|
| Runtime | Node.js 20 |
| Framework | NestJS 10 (Express) |
| Database | PostgreSQL 17 via Prisma 5 |
| Cache | Redis 7 (`cache-manager-redis-store`) |
| Auth | JWT access and refresh tokens (Passport), Telegram `initData` validation, Google ID tokens, bcrypt for email accounts |
| Wire format | JSON envelope; Protocol Buffers (`protobufjs`) for map blocks, battle reports and battle news |
| Jobs | `@nestjs/schedule` cron |
| Bot | `node-telegram-bot-api` (welcome messages on `/start`) |
| Docs | Swagger at `/swagger` (non-production only) |

## How it is organised

Each game concept is one Nest module under `src/modules`:

| Module | Owns |
|---|---|
| `auth` | Telegram, Google and email sign-in; token refresh; JWT guard |
| `users` | Player profile, settings, notifications, scores, chance machine |
| `village` | Villages, their names and aspects |
| `buildings` | The 12 building types, upgrades, requirements and gifts |
| `people` | Unit types, training queues, settlers, dismissal |
| `resource` | Production, storage, the market, coins and the treasury (bank) |
| `map` | Hex map blocks, neighbours, tile conquest and tile upgrades |
| `attack` | Sending attacks, resolving them, battle reports and battle news |
| `AI` | Computer-controlled villages that grow and attack |
| `tasks` | Airdrop and tutorial tasks, completion tracking |
| `friends` | Referral tree and referral rewards |
| `configuration` | One cached call that hands the client every static game rule |
| `telegram-bot` | The bot that greets new and returning players |
| `cache`, `rate-limit` | Shared Redis cache service; throttler setup |
| `squad` | Alliances; built but **not yet imported** in `app.module.ts` |

Cross-cutting code lives in `src/shared`: the response interceptor, exception filter, route
whitelist middleware, validation pipes, Prisma service and the protobuf services with their `.proto`
files.

### Life of a request

1. **Whitelist middleware** rejects any path outside the known API prefixes.
2. **Helmet** and **compression** wrap the response.
3. **Throttler** applies per-route limits (sign-up and login are capped at 5 per minute).
4. **JwtGuard** checks the bearer token on everything except `auth` and `health`.
5. **ValidationPipe** checks the body against the DTO's `class-validator` rules.
6. The service reads from **Redis** first and falls back to **PostgreSQL** through Prisma.
7. **ResponseInterceptor** wraps the result as `{ "status": 200, "data": ... }`.

Errors go through `HttpExceptionFilter`, which returns the same envelope. As a small bonus for
scanners, 401 and 403 responses carry `X-Powered-By: PHP/7.4.3`.

### The world keeps turning

| Schedule | Job |
|---|---|
| Every 6 hours | Settle finished attacks in batches of 100, write battle reports, update villages and tiles |
| Daily, 00:00 | Delete battle reports older than 12 days |
| Daily, 06:00 | Delete battle news older than 7 days |
| Daily, 06:00 and 15:00 | 50% chance of an AI raid, delayed by up to 2 hours |
| Every 16 days, 12:00 | AI villages upgrade defences and traps |
| Daily, 00:00 and 00:30 | Squad maintenance (inactive until `squad` is wired in) |

### Data model

`prisma/schema.prisma` holds 40 models, grouped roughly as:

- **Players:** `User`, `UserTelegram`, `UserSecret`, `UserConfig`, `UserNotification`, `Score`, `Friend`
- **Economy:** `Coin`, `Bank`, `Resource`, `ResourceTypes`, `ResourceConsumption`
- **Villages:** `Villages`, `Buildings`, `BuildingTypes`, `BuildingReqs`, `BuildingGifts`, `BuildingUpdate`, `People`, `PeopleTypes`, `PeopleReqs`
- **World:** `Maps`, `MapBlocks`, `MapTileUpgradeQueue`, `MapTileUpgradeBenefits`
- **War:** `Attacks`, `AttackPeople`, `BattleReports`, `BattleNews`
- **Social:** `Squad`, `SquadMember`, `SquadRequest`, `SquadPolicy`, `SquadPolicyRole`, `ChatMessage`, `Royals`, `RoyalUpdates`
- **Progress:** `Tasks`, `UserTasks`, `UserTasksCompleted`

Map blocks store their tiles as a protobuf blob, so a block is one row and one cache entry, not 36.

## Getting started

Requirements: **Node.js 20**, PostgreSQL, Redis (Docker is the easy way to get both).

```bash
docker run -d --name lof-pg -e POSTGRES_USER=lof -e POSTGRES_PASSWORD=lof -e POSTGRES_DB=lof -p 5432:5432 postgres:17
docker run -d --name lof-redis -p 6379:6379 redis:7.4 redis-server --requirepass lof

cp .nofoz.env.example .nofoz.env
npm install
npx dotenv -e .nofoz.env -- npx prisma migrate deploy
npm run prisma:generate
npm run prisma:seed        # game rules, map, tasks: everything the game needs to start
npm run start:dev
```

Open <http://localhost:3000/swagger>, call `POST /api/v1.2/auth/manual/signup`, then
`POST /api/v1.2/users/config` to create a character.

Want neighbours on the map? With the API running, `npm run test:addUsers` signs up 100 players and
gives each a village. Sign-up is rate limited to 5 per minute, so expect it to pause along the way.

### Scripts

| Script | Does |
|---|---|
| `start:dev` | Run with watch mode |
| `build` / `start` | Compile to `dist/` / run |
| `prisma:migrate` | Create and apply a new migration |
| `prisma:generate` | Regenerate the Prisma client |
| `prisma:seed` | Load base game data |
| `prisma:reset` | Drop and recreate the schema (destroys data) |
| `prisma:studio` | Browse the database |
| `test:addUsers` | Populate the world with 100 players through the real API |
| `lint`, `prettier:fix` | Code style |
| `docker-compose:build`, `:up`, `:down` | Full stack in Docker |

### Configuration

Everything comes from `.nofoz.env` (see [`.nofoz.env.example`](.nofoz.env.example) for every key):

- **Core:** `NODE_ENV`, `SERVER_PORT`, `DATABASE_URL`
- **Auth:** `JWT_*`, `REFRESH_TOKEN_*`, `TELEGRAM_TOKEN`, `GOOGLE_CLIENT_ID`
- **Redis and cache:** `REDIS_*` plus one `*_CACHE_TTL` per domain, in seconds
- **Game balance:** resource tick and coin claim windows, market bucket size and commission, referral
  share, AI strength and trap limits

`NODE_ENV=development` turns off the Telegram bot and turns on Swagger and open CORS. In production,
CORS is limited to the domains listed in `src/main.ts`.

The original servers, domains, bot and keys are retired, so every project-specific value in the
code (domains, bot link, social links) is a placeholder. The full list, with where to change each
one, is in [Make it yours](../README.md#make-it-yours).

## Deployment

`docker-compose.yml` runs the API, PostgreSQL and Redis with memory and CPU limits. It expects an
external network for sharing PostgreSQL with other services:

```bash
docker network create shared-network
npm run docker-compose:build && npm run docker-compose:up
```

`nginx.conf` is the reverse proxy we used in front of it.

The GitHub Actions workflow (`.github/workflows/ci.yml`) deploys on every push to `master`: it copies
`backend/` to the server over SSH, writes secrets into the env file and rebuilds the containers. It
needs these repository secrets and variables: `SSH_PRIVATE_KEY`, `SSH_USER`, `SSH_HOST`,
`POSTGRES_USER`, `POSTGRES_PASSWORD`, `JWT_SECRET`, `REFRESH_TOKEN_SECRET`, `TELEGRAM_TOKEN`,
`REDIS_PASSWORD`, and the variables `SSH_PORT`, `POSTGRES_HOST`, `POSTGRES_PORT`, `POSTGRES_DB`,
`JWT_EXPIRATION_TIME`, `REFRESH_TOKEN_EXPIRATION_TIME`, `REFRESH_TOKEN_EXPIRATION_SPAN`,
`GOOGLE_CLIENT_ID`. Forks without these secrets should disable the workflow.

`.bash.server.sh` and `.initial.commands.sh` are our notes for preparing a fresh Ubuntu VPS
(Docker, firewall, SSH).

## Good to know

- **Use Node 20.** On much newer Node releases the server crashes at start-up: a JWT dependency
  (`buffer-equal-constant-time`) relies on the removed `SlowBuffer`.
- **A busy port fails silently.** `main.ts` swallows start-up errors, so if port 3000 is taken the
  log still says it started. Check with `curl localhost:3000/api/v1.2/health`.
- **No automated test suite yet.** `test:addUsers` doubles as a smoke test of the sign-up, character
  creation, resource and village flows.
- The API is versioned in the path: everything sits under `/api/v1.2`.
