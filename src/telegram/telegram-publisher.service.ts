import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Telegraf } from 'telegraf';
import { JobStatus, JobType, PostStatus } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { FormatterService } from '../formatter/formatter.service';
import { StackExchangeService } from '../stackexchange/stackexchange.service';
import {
  MAX_PUBLISH_RETRIES,
  TELEGRAM_RATE_LIMIT_MS,
} from '../common/constants';
import { sleep } from '../common/utils';

@Injectable()
export class TelegramPublisherService {
  private readonly logger = new Logger(TelegramPublisherService.name);
  private readonly bot: Telegraf;
  private readonly channelId: string;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly formatter: FormatterService,
    private readonly stackExchange: StackExchangeService,
  ) {
    const token = this.config.get<string>('telegram.botToken', '');
    this.channelId = this.config.get<string>('telegram.channelId', '');
    this.bot = new Telegraf(token);
  }

  async publishPost(
    questionId: string,
    dailyBatchId: string,
  ): Promise<string | null> {
    const question = await this.prisma.question.findUnique({
      where: { id: questionId },
      include: {
        answers: { orderBy: { rankScore: 'desc' }, take: 1 },
      },
    });

    if (!question || question.answers.length === 0) {
      this.logger.warn(`No valid answer for question ${questionId}`);
      return null;
    }

    const bestAnswer = question.answers[0];
    const sourceUrl = this.stackExchange.getQuestionUrl(
      question.stackexchangeId,
    );

    const formatted = this.formatter.formatPost(
      question.title,
      bestAnswer.body,
      question.tags,
      sourceUrl,
    );

    for (let attempt = 1; attempt <= MAX_PUBLISH_RETRIES; attempt++) {
      try {
        const message = await this.bot.telegram.sendMessage(
          this.channelId,
          formatted.plainText,
          { link_preview_options: { is_disabled: false } },
        );

        await this.prisma.post.upsert({
          where: { questionId },
          create: {
            questionId,
            dailyBatchId,
            telegramMessageId: String(message.message_id),
            postedAt: new Date(),
            status: PostStatus.POSTED,
          },
          update: {
            dailyBatchId,
            telegramMessageId: String(message.message_id),
            postedAt: new Date(),
            status: PostStatus.POSTED,
          },
        });

        await this.prisma.question.update({
          where: { id: questionId },
          data: { isPosted: true },
        });

        this.logger.log(`Published question: ${question.title}`);
        return String(message.message_id);
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        this.logger.error(
          `Publish attempt ${attempt}/${MAX_PUBLISH_RETRIES} failed: ${message}`,
        );

        if (attempt === MAX_PUBLISH_RETRIES) {
          await this.recordFailedPost(questionId, dailyBatchId, message);
          return null;
        }

        await sleep(TELEGRAM_RATE_LIMIT_MS * attempt);
      }
    }

    return null;
  }

  async publishDailyBatch(postIds: string[], dailyBatchId: string): Promise<number> {
    const jobLog = await this.prisma.jobLog.create({
      data: { type: JobType.TELEGRAM_PUBLISH, status: JobStatus.RETRY },
    });

    let published = 0;

    try {
      for (const questionId of postIds) {
        const messageId = await this.publishPost(questionId, dailyBatchId);
        if (messageId) published++;
        await sleep(TELEGRAM_RATE_LIMIT_MS);
      }

      await this.prisma.jobLog.update({
        where: { id: jobLog.id },
        data: {
          status: JobStatus.SUCCESS,
          metadata: { published, total: postIds.length },
        },
      });

      return published;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await this.prisma.jobLog.update({
        where: { id: jobLog.id },
        data: { status: JobStatus.FAILED, error: message },
      });
      throw error;
    }
  }

  private async recordFailedPost(
    questionId: string,
    dailyBatchId: string,
    error: string,
  ) {
    await this.prisma.failedPost.create({
      data: { questionId, dailyBatchId, error },
    });

    await this.prisma.post.upsert({
      where: { questionId },
      create: {
        questionId,
        dailyBatchId,
        status: PostStatus.FAILED,
      },
      update: {
        dailyBatchId,
        status: PostStatus.FAILED,
      },
    });
  }
}
