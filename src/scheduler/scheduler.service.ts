import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { ConfigService } from '@nestjs/config';
import { JobStatus, JobType } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { StackExchangeService } from '../stackexchange/stackexchange.service';
import { RankingService } from '../ranking/ranking.service';
import { TelegramPublisherService } from '../telegram/telegram-publisher.service';
import { DIVERSITY_TAGS } from '../common/constants';
import { startOfDayUTC } from '../common/utils';

@Injectable()
export class SchedulerService {
  private readonly logger = new Logger(SchedulerService.name);
  private readonly dailyPostLimit: number;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly stackExchange: StackExchangeService,
    private readonly ranking: RankingService,
    private readonly publisher: TelegramPublisherService,
  ) {
    this.dailyPostLimit = this.config.get<number>('dailyPostLimit', 5);
  }

  @Cron(process.env.CRON_INGEST ?? '*/15 * * * *')
  async handleIngestion() {
    const botConfig = await this.prisma.botConfig.findFirst();
    if (botConfig?.isPaused) {
      this.logger.debug('Bot paused — skipping ingestion');
      return;
    }

    this.logger.log('Running ingestion job');
    try {
      await this.stackExchange.fetchQuestions([...DIVERSITY_TAGS]);
    } catch (error) {
      this.logger.error('Ingestion job failed', error);
    }
  }

  @Cron(process.env.CRON_RANK ?? '0 2 * * *')
  async handleRanking() {
    this.logger.log('Running ranking job');
    try {
      await this.ranking.rankAllUnposted();
    } catch (error) {
      this.logger.error('Ranking job failed', error);
    }
  }

  @Cron(process.env.CRON_PUBLISH ?? '0 8 * * *')
  async handleDailyPublish() {
    const botConfig = await this.prisma.botConfig.findFirst();
    if (botConfig?.isPaused) {
      this.logger.debug('Bot paused — skipping daily publish');
      return;
    }

    this.logger.log('Running daily publish job');
    const jobLog = await this.prisma.jobLog.create({
      data: { type: JobType.DAILY_SELECT, status: JobStatus.RETRY },
    });

    try {
      const limit = botConfig?.dailyPostLimit ?? this.dailyPostLimit;
      const today = startOfDayUTC();

      let batch = await this.prisma.dailyBatch.findUnique({
        where: { date: today },
      });

      if (batch && batch.totalPosts >= limit) {
        this.logger.log('Daily post limit already reached');
        await this.prisma.jobLog.update({
          where: { id: jobLog.id },
          data: {
            status: JobStatus.SUCCESS,
            metadata: { skipped: true, reason: 'limit_reached' },
          },
        });
        return;
      }

      if (!batch) {
        batch = await this.prisma.dailyBatch.create({
          data: { date: today, status: 'PENDING' },
        });
      }

      const remaining = limit - batch.totalPosts;
      const selected = await this.ranking.selectTopQuestions(remaining);
      const questionIds = selected.map((s) => s.questionId);

      if (questionIds.length === 0) {
        this.logger.warn('No questions available for daily publish');
        await this.prisma.jobLog.update({
          where: { id: jobLog.id },
          data: {
            status: JobStatus.SUCCESS,
            metadata: { published: 0, reason: 'no_candidates' },
          },
        });
        return;
      }

      const published = await this.publisher.publishDailyBatch(
        questionIds,
        batch.id,
      );

      const batchStatus =
        published === remaining ? 'COMPLETED' : published > 0 ? 'PARTIAL' : 'PENDING';

      await this.prisma.dailyBatch.update({
        where: { id: batch.id },
        data: {
          totalPosts: { increment: published },
          status: batchStatus,
        },
      });

      await this.prisma.jobLog.update({
        where: { id: jobLog.id },
        data: {
          status: JobStatus.SUCCESS,
          metadata: { published, selected: questionIds.length, batchId: batch.id },
        },
      });

      this.logger.log(`Daily publish complete: ${published}/${remaining} posts`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await this.prisma.jobLog.update({
        where: { id: jobLog.id },
        data: { status: JobStatus.FAILED, error: message },
      });
      this.logger.error('Daily publish job failed', error);
    }
  }
}
