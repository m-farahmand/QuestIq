import {
  Injectable,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Telegraf, Context } from 'telegraf';
import { RankingService } from '../ranking/ranking.service';
import { TelegramPublisherService } from './telegram-publisher.service';
import { PrismaService } from '../database/prisma.service';
import { StackExchangeService } from '../stackexchange/stackexchange.service';
import { DIVERSITY_TAGS } from '../common/constants';
import { startOfDayUTC } from '../common/utils';

@Injectable()
export class TelegramBotService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(TelegramBotService.name);
  private bot: Telegraf;
  private readonly adminIds: number[];

  constructor(
    private readonly config: ConfigService,
    private readonly prisma: PrismaService,
    private readonly ranking: RankingService,
    private readonly publisher: TelegramPublisherService,
    private readonly stackExchange: StackExchangeService,
  ) {
    const token = this.config.get<string>('telegram.botToken', '');
    this.adminIds = this.config.get<number[]>('telegram.adminIds', []);
    this.bot = new Telegraf(token);
  }

  async onModuleInit() {
    const token = this.config.get<string>('telegram.botToken', '');
    if (!token || token === 'your_bot_token_here') {
      this.logger.warn('Telegram bot token not configured — bot disabled');
      return;
    }

    await this.ensureBotConfig();
    this.registerCommands();
    this.bot.launch();
    this.logger.log('Telegram bot started');
  }

  async onModuleDestroy() {
    this.bot?.stop('Application shutdown');
  }

  private registerCommands() {
    this.bot.command('start', (ctx) =>
      ctx.reply(
        'StackAnswer Bot Engine\n\nCommands:\n/latest — Show latest unposted question\n/top — Show top ranked question\n/status — Bot status\n\nAdmin:\n/pause — Pause auto-posting\n/resume — Resume auto-posting\n/tags — View tag filters\n/settags <tags> — Update tag filters',
      ),
    );

    this.bot.command('latest', async (ctx) => {
      const question = await this.prisma.question.findFirst({
        where: { isPosted: false },
        orderBy: { createdAt: 'desc' },
        include: { answers: { orderBy: { rankScore: 'desc' }, take: 1 } },
      });

      if (!question) {
        return ctx.reply('No unposted questions available.');
      }

      const answer = question.answers[0];
      const preview = answer
        ? answer.body.replace(/<[^>]*>/g, '').slice(0, 200) + '...'
        : 'No answer';

      return ctx.reply(
        `Latest: ${question.title}\nScore: ${question.score}\nTags: ${question.tags.join(', ')}\n\n${preview}`,
      );
    });

    this.bot.command('top', async (ctx) => {
      const top = await this.ranking.selectTopQuestions(1);
      if (top.length === 0) {
        return ctx.reply('No ranked questions available.');
      }

      const question = await this.prisma.question.findUnique({
        where: { id: top[0].questionId },
        include: { answers: { orderBy: { rankScore: 'desc' }, take: 1 } },
      });

      if (!question) return ctx.reply('Question not found.');

      return ctx.reply(
        `Top: ${question.title}\nRank Score: ${top[0].rankScore}\nTags: ${question.tags.join(', ')}`,
      );
    });

    this.bot.command('status', async (ctx) => {
      const config = await this.prisma.botConfig.findFirst();
      const today = startOfDayUTC();
      const batch = await this.prisma.dailyBatch.findUnique({
        where: { date: today },
      });
      const totalQuestions = await this.prisma.question.count();
      const postedCount = await this.prisma.question.count({
        where: { isPosted: true },
      });

      return ctx.reply(
        [
          `Status: ${config?.isPaused ? '⏸ Paused' : '▶️ Active'}`,
          `Daily limit: ${config?.dailyPostLimit ?? 5}`,
          `Today's posts: ${batch?.totalPosts ?? 0}`,
          `Total questions: ${totalQuestions}`,
          `Posted: ${postedCount}`,
          `Tags: ${config?.tagsFilter.join(', ')}`,
        ].join('\n'),
      );
    });

    this.bot.command('pause', async (ctx) => {
      if (!this.isAdmin(ctx)) return ctx.reply('Admin only.');
      await this.prisma.botConfig.updateMany({ data: { isPaused: true } });
      return ctx.reply('Bot paused.');
    });

    this.bot.command('resume', async (ctx) => {
      if (!this.isAdmin(ctx)) return ctx.reply('Admin only.');
      await this.prisma.botConfig.updateMany({ data: { isPaused: false } });
      return ctx.reply('Bot resumed.');
    });

    this.bot.command('tags', async (ctx) => {
      const config = await this.prisma.botConfig.findFirst();
      return ctx.reply(`Current tags: ${config?.tagsFilter.join(', ')}`);
    });

    this.bot.command('settags', async (ctx) => {
      if (!this.isAdmin(ctx)) return ctx.reply('Admin only.');

      const text = ctx.message && 'text' in ctx.message ? ctx.message.text : '';
      const tags = text
        .replace('/settags', '')
        .trim()
        .split(/[,;\s]+/)
        .filter(Boolean);

      if (tags.length === 0) {
        return ctx.reply('Usage: /settags grammar, idioms, usage');
      }

      await this.prisma.botConfig.updateMany({ data: { tagsFilter: tags } });
      return ctx.reply(`Tags updated: ${tags.join(', ')}`);
    });

    this.bot.command('fetch', async (ctx) => {
      if (!this.isAdmin(ctx)) return ctx.reply('Admin only.');
      await ctx.reply('Fetching questions...');
      const count = await this.stackExchange.fetchQuestions([
        ...DIVERSITY_TAGS,
      ]);
      return ctx.reply(`Ingested ${count} new questions.`);
    });

    this.bot.command('publish', async (ctx) => {
      if (!this.isAdmin(ctx)) return ctx.reply('Admin only.');
      await ctx.reply('Manual publish triggered...');
      const top = await this.ranking.selectTopQuestions(1);
      if (top.length === 0) return ctx.reply('No questions to publish.');

      const today = startOfDayUTC();
      let batch = await this.prisma.dailyBatch.findUnique({
        where: { date: today },
      });

      if (!batch) {
        batch = await this.prisma.dailyBatch.create({
          data: { date: today, status: 'PENDING' },
        });
      }

      const messageId = await this.publisher.publishPost(
        top[0].questionId,
        batch.id,
      );

      if (messageId) {
        await this.prisma.dailyBatch.update({
          where: { id: batch.id },
          data: { totalPosts: { increment: 1 } },
        });
        return ctx.reply(`Published! Message ID: ${messageId}`);
      }

      return ctx.reply('Publish failed.');
    });
  }

  private isAdmin(ctx: Context): boolean {
    const userId = ctx.from?.id;
    if (!userId) return false;
    if (this.adminIds.length === 0) return true;
    return this.adminIds.includes(userId);
  }

  private async ensureBotConfig() {
    const existing = await this.prisma.botConfig.findFirst();
    if (!existing) {
      await this.prisma.botConfig.create({
        data: {
          tagsFilter: [...DIVERSITY_TAGS],
          dailyPostLimit: this.config.get<number>('dailyPostLimit', 5),
        },
      });
    }
  }
}
