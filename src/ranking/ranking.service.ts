import { Injectable, Logger } from '@nestjs/common';
import { JobStatus, JobType } from '@prisma/client';
import { PrismaService } from '../database/prisma.service';
import {
  RANKING_WEIGHTS,
  QUALITY_THRESHOLDS,
  DIVERSITY_TAGS,
} from '../common/constants';
import { clarityScore, hasExamples } from '../common/utils';

interface RankedQuestion {
  questionId: string;
  answerId: string;
  rankScore: number;
  tags: string[];
}

@Injectable()
export class RankingService {
  private readonly logger = new Logger(RankingService.name);

  constructor(private readonly prisma: PrismaService) {}

  async rankAllUnposted(): Promise<number> {
    const jobLog = await this.prisma.jobLog.create({
      data: { type: JobType.RANK, status: JobStatus.RETRY },
    });

    try {
      const questions = await this.prisma.question.findMany({
        where: { isPosted: false },
        include: { answers: true },
      });

      let ranked = 0;
      for (const question of questions) {
        for (const answer of question.answers) {
          const score = this.calculateRankScore(answer);
          await this.prisma.answer.update({
            where: { id: answer.id },
            data: { rankScore: score },
          });
          ranked++;
        }
      }

      await this.prisma.jobLog.update({
        where: { id: jobLog.id },
        data: {
          status: JobStatus.SUCCESS,
          metadata: { ranked },
        },
      });

      this.logger.log(`Ranked ${ranked} answers`);
      return ranked;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      await this.prisma.jobLog.update({
        where: { id: jobLog.id },
        data: { status: JobStatus.FAILED, error: message },
      });
      throw error;
    }
  }

  calculateRankScore(answer: {
    score: number;
    isAccepted: boolean;
    body: string;
  }): number {
    let total = 0;

    if (answer.isAccepted) {
      total += RANKING_WEIGHTS.ACCEPTED_ANSWER;
    }

    const voteScore = Math.min(
      answer.score,
      RANKING_WEIGHTS.MAX_VOTE_SCORE,
    );
    total += voteScore;

    const plainBody = answer.body.replace(/<[^>]*>/g, '');
    total += clarityScore(plainBody);

    if (hasExamples(plainBody)) {
      total += RANKING_WEIGHTS.EXAMPLE_SCORE;
    }

    return total;
  }

  async selectTopQuestions(limit: number): Promise<RankedQuestion[]> {
    const config = await this.prisma.botConfig.findFirst();
    const minScore =
      config?.minScoreThreshold ?? QUALITY_THRESHOLDS.MIN_QUESTION_SCORE;

    const questions = await this.prisma.question.findMany({
      where: {
        isPosted: false,
        score: { gte: minScore },
        answers: { some: {} },
      },
      include: {
        answers: { orderBy: { rankScore: 'desc' } },
      },
    });

    const candidates: RankedQuestion[] = questions
      .map((q) => {
        const bestAnswer = q.answers[0];
        if (!bestAnswer) return null;

        const plainBody = bestAnswer.body.replace(/<[^>]*>/g, '');
        if (plainBody.length < QUALITY_THRESHOLDS.MIN_ANSWER_LENGTH) {
          return null;
        }

        return {
          questionId: q.id,
          answerId: bestAnswer.id,
          rankScore: bestAnswer.rankScore,
          tags: q.tags,
        };
      })
      .filter((c): c is RankedQuestion => c !== null)
      .sort((a, b) => b.rankScore - a.rankScore);

    const selected = this.selectWithDiversity(candidates, limit);

    if (selected.length < limit) {
      const selectedIds = new Set(selected.map((s) => s.questionId));
      const remaining = candidates
        .filter((c) => !selectedIds.has(c.questionId))
        .slice(0, limit - selected.length);
      selected.push(...remaining);
    }

    return selected.slice(0, limit);
  }

  private selectWithDiversity(
    candidates: RankedQuestion[],
    limit: number,
  ): RankedQuestion[] {
    const selected: RankedQuestion[] = [];
    const usedTags = new Set<string>();

    for (const tag of DIVERSITY_TAGS) {
      if (selected.length >= limit) break;

      const match = candidates.find(
        (c) =>
          !selected.some((s) => s.questionId === c.questionId) &&
          c.tags.some((t) => t.includes(tag)) &&
          !usedTags.has(c.questionId),
      );

      if (match) {
        selected.push(match);
        usedTags.add(match.questionId);
      }
    }

    return selected;
  }
}
