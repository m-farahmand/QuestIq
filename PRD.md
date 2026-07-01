PRD Telegram Q\&A Bot Engine (NestJS + PostgreSQL)

1\. Overview

Product Name



StackAnswer Telegram Bot Engine



Summary



A backend system that automatically fetches high-quality answers from Stack Exchange (specifically English StackExchange), selects the best answer based on quality signals, and publishes it to a Telegram channel via a bot built with NestJS and PostgreSQL.



Goal



Deliver curated, high-quality English language answers dailyreal-time to a Telegram channel using automated retrieval, ranking, and publishing.



2\. Objectives

Fetch questions and answers from StackExchange API

Identify high-quality “accepted” or top-rated answers

Filter spamlow-quality content

Store processed data in PostgreSQL

Publish formatted content to a Telegram channel via Telegram Bot API

Provide scheduling + automation engine

Ensure no duplicate posting

3\. Target Users

Language learners (English improvement)

Developers interested in Q\&A knowledge

Telegram channel subscribers

Content curators

4\. Functional Requirements

4.1 Data Ingestion Module

Fetch questions from StackExchange API

Filters

Tagged questions (e.g., grammar, usage, idioms)

Minimum score threshold

Accepted answer preferred



API Source



StackExchange REST API

4.2 Answer Ranking Engine



Rank answers based on



Factor	Weight

Accepted answer	+50

Score (upvotes)	+0–30

Length quality heuristic	+10

Presence of examples	+10

No duplicatesspam	filter



Output



Best answer per question

4.3 Content Processing Module

Clean HTML → Markdown

Remove links spam

Extract

Question title

Answer body

Tags

Source link

Format Telegram message

❓ Question

{title}



💡 Best Answer

{answer}



🔗 Source

{url}

4.4 Telegram Publisher

Send messages to configured channel

Support

MarkdownV2 formatting

Inline source link

Rate limiting (avoid spam detection)

4.5 Scheduler Engine

Cron-based jobs

Every 10 minutes fetch new questions

Hourly publish best answers batch

Retry failed jobs

Dead-letter queue for failures

4.6 Database (PostgreSQL)



Tables



questions

id

stackexchange\_id

title

tags

score

created\_at

answers

id

question\_id

body

score

is\_accepted

rank\_score

posts

id

question\_id

telegram\_message\_id

posted\_at

jobs\_log

id

type

status

error

created\_at

4.7 Deduplication System

Prevent reposting same question

Hash-based content fingerprinting

5\. Non-Functional Requirements

High availability (99% uptime target)

Scalable ingestion pipeline

Rate-limit safe for StackExchange API

Logging and monitoring (Winston  Prometheus optional)

Secure bot token storage (.env)

6\. System Architecture

Modules (NestJS)

AppModule

StackExchangeModule

RankingModule

TelegramModule

SchedulerModule

DatabaseModule (PostgreSQL via TypeORMPrisma)

Flow

StackExchange API

&#x20;       ↓

Data Ingestion Service

&#x20;       ↓

PostgreSQL Storage

&#x20;       ↓

Ranking Engine

&#x20;       ↓

Formatter Service

&#x20;       ↓

Telegram Bot Sender

&#x20;       ↓

Telegram Channel

7\. API Design (Internal)

GET questionsfetch



Fetch new questions



POST answersrank



Rank answers for a question



POST telegramsend



Send message to channel



8\. Tech Stack

Backend NestJS

Database PostgreSQL

ORM Prisma or TypeORM

Scheduler node-cron  BullMQ

Telegram API Bot API

External API StackExchange API

9\. Telegram Bot Features

Auto-posting mode

Manual trigger command

latest

top

Admin commands

pauseresume bot

change tags filter

adjust posting frequency

10\. Edge Cases

No accepted answer → choose highest score

API limit reached → exponential backoff

Duplicate content → skip

Empty answers → discard

11\. Security Requirements

Bot token encrypted in env

Rate limiting per API client

Input sanitization for HTML

Admin-only commands validation

12\. Future Enhancements

AI summarization of answers

Multi-language translation

Web dashboard for analytics

Topic-based channels (grammar, idioms, slang)

ML-based answer scoring model

13\. Success Metrics

Daily posts without failure

Engagement rate in Telegram channel

% accepted answers posted

API success rate  99%



If you want, I can next step



design database schema (Prisma)

build NestJS module structure

or 

implement full bot skeleton code

or 

design ranking algorithm in detail (production-grade)

with schedule of 5 question a day



Here’s the updated PRD with a strict schedule of 5 questions per day integrated into the system.



PRD Telegram StackExchange Bot Engine (5 PostsDay)

1\. Overview



A backend system built with NestJS and PostgreSQL that fetches high-quality Q\&A from Stack Exchange (English StackExchange), selects the best answers, and publishes exactly 5 curated posts per day to a Telegram channel.



2\. Core Constraint (NEW)

Daily Publishing Limit

Exactly 5 posts per day

No more, no less (unless manual override)

Reset at UTC midnight (configurable timezone)

3\. Content Strategy

Daily Selection Logic



Each day system must



Fetch latest + high-score questions

Rank all candidates

Select top 5 unique questions

Ensure diversity

grammar

idioms

usage

vocabulary

common mistakes

4\. Scheduling Design

Cron Schedule

Step 1 — Ingestion

Every 15 minutes

Fetch new questions from StackExchange API

Store in PostgreSQL

Step 2 — Ranking Batch Job

0200 AM daily

Rank all unposted questions

Assign rank\_score

Step 3 — Daily Publisher (NEW CORE JOB)

0800 AM daily



Process



Select top 5 ranked questions

Ensure not previously posted

Format content

Publish to Telegram channel

Mark as posted

5\. Posting Engine Rules

Selection Rules

Must not exceed 5 postsday

Must not repeat question

Must prioritize

accepted answers

high score answers

clarity of explanation

Fallback Rule



If  5 valid questions exist



Relax tag constraints

Lower score threshold

Fill remaining slots with next best candidates

6\. Database Changes

Additions to posts table

Column	Type	Description

daily\_batch\_id	string	groups 5 posts per day

scheduled\_at	timestamp	planned publish time

New Table daily\_batches

Column	Type

id	uuid

date	date

status	pending  completed

total\_posts	int (max 5)

7\. System Flow (Updated)

StackExchange API

&#x20;       ↓

Ingestion Service (every 15 min)

&#x20;       ↓

PostgreSQL Storage

&#x20;       ↓

Ranking Engine (nightly)

&#x20;       ↓

Daily Selection (Top 5)

&#x20;       ↓

Formatter Service

&#x20;       ↓

Telegram Publisher

&#x20;       ↓

Telegram Channel (5 postsday)

8\. Telegram Output Format



Each post



❓ Question

{title}



💡 Best Answer

{clean\_answer}



🏷 Tags {tags}



🔗 Source

{link}

9\. Business Rules

Hard Limits

Max 5 postsday

No duplicate questions ever

No empty answer posts

Quality Gate



Post only if



score ≥ threshold OR accepted answer exists

answer length  minimum threshold

10\. Scheduler Implementation Detail



Use NestJS scheduler or BullMQ



Job Queue

ingest-job

rank-job

daily-select-job

telegram-publish-job

11\. Ranking Adjustment for 5day



Since output is limited, scoring becomes stricter



final\_score =

&#x20; accepted\_answer\_bonus (50)

\+ vote\_score (0–30)

\+ clarity\_score (0–10)

\+ example\_score (0–10)



Only top 5 overall are selected.



12\. Failure Handling



If publishing fails



Retry up to 3 times

If still failing → store in failed\_posts

Do NOT replace with another question (to preserve “5day rule” consistency)

13\. Monitoring



Track



posts\_per\_day = 5 (SLA metric)

success rate

API failures

duplicate prevention rate

14\. Future Upgrade Paths

Dynamic posting schedule (AI-based engagement timing)

User feedback loop (likes → ranking adjustment)

Multi-channel support

Topic-specific channels (e.g. “English Idioms Daily”)

