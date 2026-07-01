-- CreateEnum
CREATE TYPE "PostStatus" AS ENUM ('PENDING', 'POSTED', 'FAILED');

-- CreateEnum
CREATE TYPE "BatchStatus" AS ENUM ('PENDING', 'COMPLETED', 'PARTIAL');

-- CreateEnum
CREATE TYPE "JobType" AS ENUM ('INGEST', 'RANK', 'DAILY_SELECT', 'TELEGRAM_PUBLISH');

-- CreateEnum
CREATE TYPE "JobStatus" AS ENUM ('SUCCESS', 'FAILED', 'RETRY');

-- CreateTable
CREATE TABLE "questions" (
    "id" TEXT NOT NULL,
    "stackexchange_id" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "tags" TEXT[],
    "score" INTEGER NOT NULL DEFAULT 0,
    "content_hash" TEXT NOT NULL,
    "is_posted" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "questions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "answers" (
    "id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "stackexchange_id" INTEGER NOT NULL,
    "body" TEXT NOT NULL,
    "score" INTEGER NOT NULL DEFAULT 0,
    "is_accepted" BOOLEAN NOT NULL DEFAULT false,
    "rank_score" DOUBLE PRECISION NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "answers_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "posts" (
    "id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "daily_batch_id" TEXT,
    "telegram_message_id" TEXT,
    "scheduled_at" TIMESTAMP(3),
    "posted_at" TIMESTAMP(3),
    "status" "PostStatus" NOT NULL DEFAULT 'PENDING',

    CONSTRAINT "posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "daily_batches" (
    "id" TEXT NOT NULL,
    "date" DATE NOT NULL,
    "status" "BatchStatus" NOT NULL DEFAULT 'PENDING',
    "total_posts" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "daily_batches_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "jobs_log" (
    "id" TEXT NOT NULL,
    "type" "JobType" NOT NULL,
    "status" "JobStatus" NOT NULL,
    "error" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "jobs_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "failed_posts" (
    "id" TEXT NOT NULL,
    "question_id" TEXT NOT NULL,
    "daily_batch_id" TEXT NOT NULL,
    "error" TEXT NOT NULL,
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "failed_posts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bot_config" (
    "id" TEXT NOT NULL,
    "is_paused" BOOLEAN NOT NULL DEFAULT false,
    "tags_filter" TEXT[] DEFAULT ARRAY['grammar', 'usage', 'idioms', 'vocabulary', 'common-mistakes']::TEXT[],
    "min_score_threshold" INTEGER NOT NULL DEFAULT 5,
    "daily_post_limit" INTEGER NOT NULL DEFAULT 5,
    "timezone" TEXT NOT NULL DEFAULT 'UTC',
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bot_config_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "questions_stackexchange_id_key" ON "questions"("stackexchange_id");

-- CreateIndex
CREATE UNIQUE INDEX "questions_content_hash_key" ON "questions"("content_hash");

-- CreateIndex
CREATE UNIQUE INDEX "answers_stackexchange_id_key" ON "answers"("stackexchange_id");

-- CreateIndex
CREATE UNIQUE INDEX "posts_question_id_key" ON "posts"("question_id");

-- CreateIndex
CREATE UNIQUE INDEX "daily_batches_date_key" ON "daily_batches"("date");

-- AddForeignKey
ALTER TABLE "answers" ADD CONSTRAINT "answers_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "posts" ADD CONSTRAINT "posts_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "questions"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "posts" ADD CONSTRAINT "posts_daily_batch_id_fkey" FOREIGN KEY ("daily_batch_id") REFERENCES "daily_batches"("id") ON DELETE SET NULL ON UPDATE CASCADE;
