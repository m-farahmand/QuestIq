import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';
import { JobStatus, JobType, Prisma } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import { contentHash, sleep } from '../common/utils';
import { STACKEXCHANGE_API_BASE } from '../common/constants';
import {
  StackExchangeAnswer,
  StackExchangeApiResponse,
  StackExchangeQuestion,
} from './stackexchange.types';

@Injectable()
export class StackExchangeService {
  private readonly logger = new Logger(StackExchangeService.name);
  private readonly client: AxiosInstance;
  private readonly site: string;
  private readonly apiKey: string;
  private readonly minScore: number;

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    this.site = this.config.get<string>('stackexchange.site', 'english');
    this.apiKey = this.config.get<string>('stackexchange.apiKey', '');
    this.minScore = this.config.get<number>('stackexchange.minScore', 5);
    this.client = axios.create({
      baseURL: STACKEXCHANGE_API_BASE,
      timeout: 30000,
    });
  }

  async fetchQuestions(tags: string[]): Promise<number> {
    const jobLog = await this.createJobLog(JobType.INGEST);

    try {
      const config = await this.prisma.botConfig.findFirst();
      const tagsFilter = config?.tagsFilter ?? tags;
      const minScore = config?.minScoreThreshold ?? this.minScore;

      let totalIngested = 0;
      let page = 1;
      let hasMore = true;

      while (hasMore && page <= 5) {
        const response = await this.requestWithBackoff<
          StackExchangeApiResponse<StackExchangeQuestion>
        >('/questions', {
          site: this.site,
          tagged: tagsFilter.join(';'),
          order: 'desc',
          sort: 'activity',
          min: minScore,
          pagesize: 50,
          page,
          filter: 'withbody',
          ...(this.apiKey ? { key: this.apiKey } : {}),
        });

        for (const question of response.items) {
          if (!question.is_answered) continue;

          const ingested = await this.ingestQuestion(question);
          if (ingested) totalIngested++;
        }

        hasMore = response.has_more;
        page++;
        await sleep(1000);
      }

      await this.updateJobLog(jobLog.id, JobStatus.SUCCESS, null, {
        ingested: totalIngested,
      });
      this.logger.log(`Ingested ${totalIngested} new questions`);
      return totalIngested;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await this.updateJobLog(jobLog.id, JobStatus.FAILED, message);
      this.logger.error(`Ingestion failed: ${message}`);
      throw error;
    }
  }

  private async ingestQuestion(
    question: StackExchangeQuestion,
  ): Promise<boolean> {
    const hash = contentHash(question.title, question.tags);

    const existing = await this.prisma.question.findFirst({
      where: {
        OR: [{ stackexchangeId: question.question_id }, { contentHash: hash }],
      },
    });
    if (existing) return false;

    const answers = await this.fetchAnswers(question.question_id);
    if (answers.length === 0) return false;

    const validAnswers = answers.filter(
      (a) => a.body && a.body.replace(/<[^>]*>/g, '').trim().length >= 50,
    );
    if (validAnswers.length === 0) return false;

    const savedQuestion = await this.prisma.question.create({
      data: {
        stackexchangeId: question.question_id,
        title: question.title,
        tags: question.tags,
        score: question.score,
        contentHash: hash,
        answers: {
          create: validAnswers.map((a) => ({
            stackexchangeId: a.answer_id,
            body: a.body,
            score: a.score,
            isAccepted: a.is_accepted,
          })),
        },
      },
    });

    this.logger.debug(`Stored question: ${savedQuestion.title}`);
    return true;
  }

  private async fetchAnswers(
    questionId: number,
  ): Promise<StackExchangeAnswer[]> {
    const response = await this.requestWithBackoff<
      StackExchangeApiResponse<StackExchangeAnswer>
    >(`/questions/${questionId}/answers`, {
      site: this.site,
      order: 'desc',
      sort: 'votes',
      filter: 'withbody',
      pagesize: 10,
      ...(this.apiKey ? { key: this.apiKey } : {}),
    });

    return response.items;
  }

  private async requestWithBackoff<T>(
    path: string,
    params: Record<string, unknown>,
    retries = 3,
  ): Promise<T> {
    for (let attempt = 0; attempt < retries; attempt++) {
      try {
        const { data } = await this.client.get<T>(path, { params });
        const apiData = data as StackExchangeApiResponse<unknown>;

        if (apiData.backoff) {
          const waitMs = (apiData.backoff + 1) * 1000;
          this.logger.warn(`API backoff: waiting ${waitMs}ms`);
          await sleep(waitMs);
        }

        return data;
      } catch (error) {
        if (attempt === retries - 1) throw error;
        const waitMs = Math.pow(2, attempt) * 1000;
        this.logger.warn(`Request failed, retrying in ${waitMs}ms`);
        await sleep(waitMs);
      }
    }
    throw new Error('Request failed after retries');
  }

  getQuestionUrl(questionId: number): string {
    return `https://${this.site}.stackexchange.com/questions/${questionId}`;
  }

  private async createJobLog(type: JobType) {
    return this.prisma.jobLog.create({
      data: { type, status: JobStatus.RETRY },
    });
  }

  private async updateJobLog(
    id: string,
    status: JobStatus,
    error: string | null,
    metadata?: Prisma.InputJsonValue,
  ) {
    await this.prisma.jobLog.update({
      where: { id },
      data: { status, error, metadata: metadata ?? undefined },
    });
  }
}
