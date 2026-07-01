import { Controller, Post, Body } from '@nestjs/common';
import { TelegramPublisherService } from './telegram-publisher.service';
import { RankingService } from '../ranking/ranking.service';
import { PrismaService } from '../database/prisma.service';
import { startOfDayUTC } from '../common/utils';

@Controller('telegram')
export class TelegramController {
  constructor(
    private readonly publisher: TelegramPublisherService,
    private readonly ranking: RankingService,
    private readonly prisma: PrismaService,
  ) {}

  @Post('send')
  async sendMessage(@Body() body: { count?: number }) {
    const limit = body.count ?? 1;
    const today = startOfDayUTC();

    let batch = await this.prisma.dailyBatch.findUnique({
      where: { date: today },
    });

    if (!batch) {
      batch = await this.prisma.dailyBatch.create({
        data: { date: today, status: 'PENDING' },
      });
    }

    const top = await this.ranking.selectTopQuestions(limit);
    const questionIds = top.map((t) => t.questionId);
    const published = await this.publisher.publishDailyBatch(
      questionIds,
      batch.id,
    );

    await this.prisma.dailyBatch.update({
      where: { id: batch.id },
      data: {
        totalPosts: { increment: published },
        status: published > 0 ? 'COMPLETED' : 'PENDING',
      },
    });

    return { success: true, published };
  }
}
