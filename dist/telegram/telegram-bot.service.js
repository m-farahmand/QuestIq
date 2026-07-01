"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var TelegramBotService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TelegramBotService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const telegraf_1 = require("telegraf");
const ranking_service_1 = require("../ranking/ranking.service");
const telegram_publisher_service_1 = require("./telegram-publisher.service");
const prisma_service_1 = require("../database/prisma.service");
const stackexchange_service_1 = require("../stackexchange/stackexchange.service");
const constants_1 = require("../common/constants");
const utils_1 = require("../common/utils");
let TelegramBotService = TelegramBotService_1 = class TelegramBotService {
    config;
    prisma;
    ranking;
    publisher;
    stackExchange;
    logger = new common_1.Logger(TelegramBotService_1.name);
    bot;
    adminIds;
    constructor(config, prisma, ranking, publisher, stackExchange) {
        this.config = config;
        this.prisma = prisma;
        this.ranking = ranking;
        this.publisher = publisher;
        this.stackExchange = stackExchange;
        const token = this.config.get('telegram.botToken', '');
        this.adminIds = this.config.get('telegram.adminIds', []);
        this.bot = new telegraf_1.Telegraf(token);
    }
    async onModuleInit() {
        const token = this.config.get('telegram.botToken', '');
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
    registerCommands() {
        this.bot.command('start', (ctx) => ctx.reply('StackAnswer Bot Engine\n\nCommands:\n/latest — Show latest unposted question\n/top — Show top ranked question\n/status — Bot status\n\nAdmin:\n/pause — Pause auto-posting\n/resume — Resume auto-posting\n/tags — View tag filters\n/settags <tags> — Update tag filters'));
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
            return ctx.reply(`Latest: ${question.title}\nScore: ${question.score}\nTags: ${question.tags.join(', ')}\n\n${preview}`);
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
            if (!question)
                return ctx.reply('Question not found.');
            return ctx.reply(`Top: ${question.title}\nRank Score: ${top[0].rankScore}\nTags: ${question.tags.join(', ')}`);
        });
        this.bot.command('status', async (ctx) => {
            const config = await this.prisma.botConfig.findFirst();
            const today = (0, utils_1.startOfDayUTC)();
            const batch = await this.prisma.dailyBatch.findUnique({
                where: { date: today },
            });
            const totalQuestions = await this.prisma.question.count();
            const postedCount = await this.prisma.question.count({
                where: { isPosted: true },
            });
            return ctx.reply([
                `Status: ${config?.isPaused ? '⏸ Paused' : '▶️ Active'}`,
                `Daily limit: ${config?.dailyPostLimit ?? 5}`,
                `Today's posts: ${batch?.totalPosts ?? 0}`,
                `Total questions: ${totalQuestions}`,
                `Posted: ${postedCount}`,
                `Tags: ${config?.tagsFilter.join(', ')}`,
            ].join('\n'));
        });
        this.bot.command('pause', async (ctx) => {
            if (!this.isAdmin(ctx))
                return ctx.reply('Admin only.');
            await this.prisma.botConfig.updateMany({ data: { isPaused: true } });
            return ctx.reply('Bot paused.');
        });
        this.bot.command('resume', async (ctx) => {
            if (!this.isAdmin(ctx))
                return ctx.reply('Admin only.');
            await this.prisma.botConfig.updateMany({ data: { isPaused: false } });
            return ctx.reply('Bot resumed.');
        });
        this.bot.command('tags', async (ctx) => {
            const config = await this.prisma.botConfig.findFirst();
            return ctx.reply(`Current tags: ${config?.tagsFilter.join(', ')}`);
        });
        this.bot.command('settags', async (ctx) => {
            if (!this.isAdmin(ctx))
                return ctx.reply('Admin only.');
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
            if (!this.isAdmin(ctx))
                return ctx.reply('Admin only.');
            await ctx.reply('Fetching questions...');
            const count = await this.stackExchange.fetchQuestions([
                ...constants_1.DIVERSITY_TAGS,
            ]);
            return ctx.reply(`Ingested ${count} new questions.`);
        });
        this.bot.command('publish', async (ctx) => {
            if (!this.isAdmin(ctx))
                return ctx.reply('Admin only.');
            await ctx.reply('Manual publish triggered...');
            const top = await this.ranking.selectTopQuestions(1);
            if (top.length === 0)
                return ctx.reply('No questions to publish.');
            const today = (0, utils_1.startOfDayUTC)();
            let batch = await this.prisma.dailyBatch.findUnique({
                where: { date: today },
            });
            if (!batch) {
                batch = await this.prisma.dailyBatch.create({
                    data: { date: today, status: 'PENDING' },
                });
            }
            const messageId = await this.publisher.publishPost(top[0].questionId, batch.id);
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
    isAdmin(ctx) {
        const userId = ctx.from?.id;
        if (!userId)
            return false;
        if (this.adminIds.length === 0)
            return true;
        return this.adminIds.includes(userId);
    }
    async ensureBotConfig() {
        const existing = await this.prisma.botConfig.findFirst();
        if (!existing) {
            await this.prisma.botConfig.create({
                data: {
                    tagsFilter: [...constants_1.DIVERSITY_TAGS],
                    dailyPostLimit: this.config.get('dailyPostLimit', 5),
                },
            });
        }
    }
};
exports.TelegramBotService = TelegramBotService;
exports.TelegramBotService = TelegramBotService = TelegramBotService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService,
        prisma_service_1.PrismaService,
        ranking_service_1.RankingService,
        telegram_publisher_service_1.TelegramPublisherService,
        stackexchange_service_1.StackExchangeService])
], TelegramBotService);
//# sourceMappingURL=telegram-bot.service.js.map