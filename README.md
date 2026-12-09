<div align="center">

# Land of Fortune

**A multiplayer empire-building strategy game that lives inside Telegram.**

Build villages, grow an economy, train an army and fight for territory on a shared hexagonal world map,
all from a chat app, with no install.

![NestJS](https://img.shields.io/badge/NestJS-10-E0234E?logo=nestjs&logoColor=white)
![Angular](https://img.shields.io/badge/Angular-18-DD0031?logo=angular&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Redis](https://img.shields.io/badge/Redis-7-DC382D?logo=redis&logoColor=white)
![Telegram](https://img.shields.io/badge/Telegram-Mini%20App-26A5E4?logo=telegram&logoColor=white)
![License](https://img.shields.io/badge/license-MIT-green)

</div>

---

<p align="center">
  <img src="docs/screenshots/overview.png" width="200" alt="Player overview" />
  <img src="docs/screenshots/village.png" width="200" alt="Village view" />
  <img src="docs/screenshots/world-map.png" width="200" alt="Hexagonal world map" />
  <img src="docs/screenshots/palace.png" width="200" alt="Palace upgrade dialog" />
</p>

## Why we built it

Strategy games usually ask a lot before you play a single turn: a store download, an account, a
tutorial. We wanted the opposite. Land of Fortune opens straight from a Telegram link, signs you in
with your Telegram identity, and drops you into your first village a few seconds later.

Under that simple front door sits a full game server: a persistent world shared by every player,
real-time resource production, scheduled battles, AI rivals that wake up and attack on their own, and
a referral economy that rewards players for bringing friends.

We built and ran it as a small team in 2024, shipping 360+ commits across backend and frontend.

## What you can do in the game

| | |
|---|---|
| **Build** | 12 building types (Palace, Farm, Barracks, Granary, Sawmill, Blacksmith, Embassy, Bakery, Fortress, Prison, Walls, Mine), each with upgrade levels and requirements |
| **Produce** | Wood, Stone, Iron and Food accumulate every hour against storage limits; Coins drive the economy |
| **Trade** | A market to buy and sell resources, and a treasury that protects coins from raids |
| **Train** | 8 unit types, from Scouts and Swordsmen to Heavy Cavalry, plus Settlers to found new villages |
| **Conquer** | Claim hex tiles for forestry, mining, agriculture and fishing; attack rivals to capture, destroy or raid |
| **Read the war** | Detailed battle reports and a kingdom-wide battle news feed |
| **Grow together** | Referral rewards (10% of friends' hourly coins, 5% from their friends), tasks and an airdrop track |
| **Play for luck** | A chance machine with a free roll every 12 hours |

The whole interface is translated into **12 languages**, including right-to-left Arabic and Persian.

<p align="center">
  <img src="docs/screenshots/login.png" width="180" alt="Sign in" />
  <img src="docs/screenshots/welcome.png" width="180" alt="Welcome" />
  <img src="docs/screenshots/resources.png" width="180" alt="Storage and market" />
  <img src="docs/screenshots/tasks.png" width="180" alt="Tasks" />
  <img src="docs/screenshots/friends.png" width="180" alt="Referrals" />
</p>

## Engineering highlights

- **Protocol Buffers for the heavy payloads.** The world map, battle reports and battle news travel as
  protobuf, not JSON. A full 9-block viewport (324 hex tiles with owners, villages and resources)
  arrives in about **2 KB gzipped**.
- **Redis in front of everything hot.** Static game rules, map blocks, villages and scores are cached
  with per-domain TTLs, so most reads never touch PostgreSQL.
- **A world that moves without you.** Cron jobs settle finished attacks in batches, AI villages
  upgrade themselves, and AI raiders may strike in two daily windows at randomised times.
- **Defensive by default.** Telegram `initData` signature validation, JWT access and refresh tokens,
  route whitelisting, two-tier rate limiting, Helmet, and server-side validation on every input.
- **Three ways in.** Telegram Mini App login, Google sign-in, or plain email and password.
- **One-command deployment.** Docker Compose for API, PostgreSQL and Redis; Nginx in front; GitHub
  Actions deploys on every push to `master`.

## Performance

Measured on a single Node.js process on a developer laptop (AMD Ryzen 7 5800H, Windows 11), with
PostgreSQL and Redis in Docker, 50 concurrent clients for 20 seconds each:

| Endpoint | What it does | Throughput | p50 | p99 | Errors |
|---|---|---|---|---|---|
| `GET /configs/statics` | All game rules a client needs at start | **585 req/s** | 83 ms | 131 ms | 0 |
| `POST /maps` (9 blocks) | One full map viewport, 324 tiles | **402 req/s** (3,600 blocks/s) | 122 ms | 175 ms | 0 |

That is a single process on a laptop, before any scaling work. Request handling is stateless (JWT plus
Redis), so reads scale out by adding API instances; the scheduled jobs would then need to run on one
leader instance only.

## Repository layout

```
.
├── backend/     NestJS API, Prisma schema and migrations, seeds, Docker setup  → backend/README.md
├── frontend/    Angular client (git submodule: land-of-fortune-web)            → frontend/README.md
└── docs/        Screenshots used in this README
```

Clone with the frontend included:

```bash
git clone --recurse-submodules https://github.com/amin-norollah/land-of-fortune.git
```

Already cloned? Run `git submodule update --init`.

## Run it locally in five minutes

You need Node.js 20 and Docker.

```bash
# 1. Databases
docker run -d --name lof-pg -e POSTGRES_USER=lof -e POSTGRES_PASSWORD=lof -e POSTGRES_DB=lof -p 5432:5432 postgres:17
docker run -d --name lof-redis -p 6379:6379 redis:7.4 redis-server --requirepass lof

# 2. Backend
cd backend
cp .nofoz.env.example .nofoz.env
npm install
npx dotenv -e .nofoz.env -- npx prisma migrate deploy
npm run prisma:generate
npm run prisma:seed
npm run start:dev          # API on http://localhost:3000, Swagger on /swagger

# 3. Frontend (new terminal)
cd frontend
npm install
npm start                  # http://localhost:4200
```

Heads-up: outside Telegram, the dev build signs in with sample Telegram users that only validate
against the original bot token. To register with email against your local API, follow
[Signing in locally](frontend/README.md#signing-in-locally).

Details, configuration and gotchas live in the two component READMEs:
[backend/README.md](backend/README.md) and [frontend/README.md](frontend/README.md).

## Project status

The public servers are currently offline and the code is published as-is for anyone who wants to
learn from it, run their own world or build on it. Ideas that were on the roadmap and are open for
contributors:

- Alliances (the `squad` module exists in the backend but is not wired into the app yet)
- TON blockchain integration for the in-game coin
- More buildings, units and map features

## License

[MIT](LICENSE) © Amin Norollah
