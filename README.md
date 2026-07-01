# StackAnswer Telegram Bot Engine

A NestJS backend that fetches high-quality Q&A from English Stack Exchange, ranks answers, and publishes **one curated question every 4 hours** to a Telegram channel.

## Features

- **Stack Exchange ingestion** — Fetches tagged questions every 15 minutes
- **Answer ranking** — Scores answers by acceptance, votes, clarity, and examples
- **Scheduled publishing** — Posts 1 top-ranked question every 4 hours (6 per day max)
- **Deduplication** — Hash-based fingerprinting prevents duplicate posts
- **Telegram bot** — Admin commands for pause/resume, tag filters, manual publish
- **PostgreSQL storage** — Prisma ORM with full job logging

## Tech Stack

- NestJS 11
- PostgreSQL 16
- Prisma ORM
- Telegraf (Telegram Bot API)
- node-cron via @nestjs/schedule

## Quick Start

### 1. Start PostgreSQL

```bash
npm run db:up
```

### 2. Configure environment

```bash
cp .env.example .env
```

Edit `.env` with your values:

| Variable | Description |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string |
| `TELEGRAM_BOT_TOKEN` | Bot token from [@BotFather](https://t.me/BotFather) |
| `TELEGRAM_CHANNEL_ID` | Channel ID (e.g. `@your_channel`) |
| `TELEGRAM_ADMIN_IDS` | Comma-separated Telegram user IDs |
| `STACKEXCHANGE_API_KEY` | Optional Stack Exchange API key |

### 3. Run migrations

```bash
npm run prisma:migrate
```

### 4. Start the app

```bash
npm run start:dev
```

## Scheduler

| Job | Schedule | Description |
|---|---|---|
| Ingestion | Every 15 min | Fetch new Stack Exchange questions |
| Ranking | 2:00 AM daily | Score all unposted answers |
| Publishing | Every 4 hours | Post 1 top-ranked question to Telegram |

Cron expressions are configurable via `.env`.

## API Endpoints

| Method | Path | Description |
|---|---|---|
| GET | `/health` | Health check |
| POST | `/questions/fetch` | Manually trigger ingestion |
| POST | `/answers/rank` | Manually trigger ranking |
| POST | `/telegram/send` | Manually publish posts |

## Telegram Commands

| Command | Access | Description |
|---|---|---|
| `/start` | All | Show help |
| `/latest` | All | Preview latest unposted question |
| `/top` | All | Show top ranked question |
| `/status` | All | Bot status and stats |
| `/pause` | Admin | Pause auto-posting |
| `/resume` | Admin | Resume auto-posting |
| `/tags` | All | View current tag filters |
| `/settags` | Admin | Update tag filters |
| `/fetch` | Admin | Manual ingestion |
| `/publish` | Admin | Manual single publish |

## Ranking Algorithm

```
final_score = accepted_bonus (50)
            + vote_score (0–30)
            + clarity_score (0–10)
            + example_score (0–10)
```

Daily selection prioritizes tag diversity across grammar, idioms, usage, vocabulary, and common-mistakes.

## Project Structure

```
src/
├── config/           # Environment configuration
├── database/         # Prisma service
├── stackexchange/    # API ingestion module
├── ranking/          # Answer ranking engine
├── formatter/        # HTML → text formatting
├── telegram/         # Bot + publisher
├── scheduler/        # Cron jobs
└── common/           # Shared utilities
```

## License

UNLICENSED
