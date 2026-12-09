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

> [!WARNING]
> **This repository is no longer maintained.** It holds the original core of Land of Fortune and is
> kept public as-is for reference. The live version of the game is built from a private repository,
> an upgraded version of this project. Changes made there are not published here, and issues and pull
> requests in this repository will not be answered.

> **The story continues in [Kinhold](https://toyfox.app/en/apps/kinhold/).** Land of Fortune was our
> first take on a living kingdom. Kinhold is the next version of that idea and goes much further:
> instead of tapping through menus, you play a character in the world, rescue ducklings from fox
> camps and lead them home, then watch the animals build, research, marry and rule a kingdom of their
> own while you guide their Leader. It is an Android game in active development.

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
cp .env.example .env
npm install
npx dotenv -e .env -- npx prisma migrate deploy
npm run prisma:generate
npm run prisma:seed
npm run start:dev          # API on http://localhost:3000, Swagger on /swagger

# 3. Frontend (new terminal)
cd frontend
npm install
npm start                  # http://localhost:4200
```

Heads-up: outside Telegram, the dev build signs in with sample Telegram users whose data is only a
placeholder. To register with email against your local API, follow
[Signing in locally](frontend/README.md#signing-in-locally).

Details, configuration and gotchas live in the two component READMEs:
[backend/README.md](backend/README.md) and [frontend/README.md](frontend/README.md).

## Make it yours

This public core carries none of the live game's servers, domains, Telegram bot, social channels or
keys. Everything project-specific in the code is now a placeholder you can
search for and replace with your own:

| Placeholder | Where | Replace with |
|---|---|---|
| `api.example.com`, `app.example.com` | `backend/src/main.ts` (CORS), `backend/nginx.conf`, `frontend/src/environments/environment.prod.ts`, frontend `nginx*.conf` | Your API and app domains |
| `https://t.me/your_bot/your_app` | `frontend/src/environments/*.ts`, `backend/src/modules/telegram-bot/telegram-bot.service.ts` | Your Telegram bot and Mini App link |
| `YOUR_GOOGLE_CLIENT_ID` | `frontend/src/environments/*.ts`, plus `GOOGLE_CLIENT_ID` in `backend/.env` | Your Google OAuth client ID |
| `your-channel`, `your_account`, `your_channel` | `backend/prisma/seed.ts` (social tasks) | Your YouTube, X and Telegram channels |
| `REPLACE_WITH_HASH_SIGNED_BY_YOUR_BOT` | `frontend/src/app/pages/login/login.component.ts` (dev sign-in) | Telegram `initData` signed by your bot |
| `change-me`, `lof` passwords | `backend/.env.example` | Your own secrets |
| `vars.SSH_PORT` and other secrets | `.github/workflows/ci.yml` in both repos | Your server's repository secrets and variables |

You only need the ones for the features you use: playing locally with email sign-in needs none of them.

## Project status

This repository is the original core of Land of Fortune and is no longer supported. Development
continues in a private repository that builds on this code; nothing from it is published here.

The code stays here as-is under the MIT license for anyone who wants to learn from it, run their own
world or fork it and build on it.

## License

[MIT](LICENSE) © Amin Norollah
