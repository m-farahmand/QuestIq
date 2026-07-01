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
var TelegramPublisherService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.TelegramPublisherService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const telegraf_1 = require("telegraf");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../database/prisma.service");
const formatter_service_1 = require("../formatter/formatter.service");
const stackexchange_service_1 = require("../stackexchange/stackexchange.service");
const constants_1 = require("../common/constants");
const utils_1 = require("../common/utils");
let TelegramPublisherService = TelegramPublisherService_1 = class TelegramPublisherService {
    config;
    prisma;
    formatter;
    stackExchange;
    logger = new common_1.Logger(TelegramPublisherService_1.name);
    bot;
    channelId;
    constructor(config, prisma, formatter, stackExchange) {
        this.config = config;
        this.prisma = prisma;
        this.formatter = formatter;
        this.stackExchange = stackExchange;
        const token = this.config.get('telegram.botToken', '');
        this.channelId = this.config.get('telegram.channelId', '');
        this.bot = new telegraf_1.Telegraf(token);
    }
    async publishPost(questionId, dailyBatchId) {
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
        const sourceUrl = this.stackExchange.getQuestionUrl(question.stackexchangeId);
        const formatted = this.formatter.formatPost(question.title, bestAnswer.body, question.tags, sourceUrl);
        for (let attempt = 1; attempt <= constants_1.MAX_PUBLISH_RETRIES; attempt++) {
            try {
                const message = await this.bot.telegram.sendMessage(this.channelId, formatted.plainText, { link_preview_options: { is_disabled: false } });
                await this.prisma.post.upsert({
                    where: { questionId },
                    create: {
                        questionId,
                        dailyBatchId,
                        telegramMessageId: String(message.message_id),
                        postedAt: new Date(),
                        status: client_1.PostStatus.POSTED,
                    },
                    update: {
                        dailyBatchId,
                        telegramMessageId: String(message.message_id),
                        postedAt: new Date(),
                        status: client_1.PostStatus.POSTED,
                    },
                });
                await this.prisma.question.update({
                    where: { id: questionId },
                    data: { isPosted: true },
                });
                this.logger.log(`Published question: ${question.title}`);
                return String(message.message_id);
            }
            catch (error) {
                const message = error instanceof Error ? error.message : String(error);
                this.logger.error(`Publish attempt ${attempt}/${constants_1.MAX_PUBLISH_RETRIES} failed: ${message}`);
                if (attempt === constants_1.MAX_PUBLISH_RETRIES) {
                    await this.recordFailedPost(questionId, dailyBatchId, message);
                    return null;
                }
                await (0, utils_1.sleep)(constants_1.TELEGRAM_RATE_LIMIT_MS * attempt);
            }
        }
        return null;
    }
    async publishDailyBatch(postIds, dailyBatchId) {
        const jobLog = await this.prisma.jobLog.create({
            data: { type: client_1.JobType.TELEGRAM_PUBLISH, status: client_1.JobStatus.RETRY },
        });
        let published = 0;
        try {
            for (const questionId of postIds) {
                const messageId = await this.publishPost(questionId, dailyBatchId);
                if (messageId)
                    published++;
                await (0, utils_1.sleep)(constants_1.TELEGRAM_RATE_LIMIT_MS);
            }
            await this.prisma.jobLog.update({
                where: { id: jobLog.id },
                data: {
                    status: client_1.JobStatus.SUCCESS,
                    metadata: { published, total: postIds.length },
                },
            });
            return published;
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            await this.prisma.jobLog.update({
                where: { id: jobLog.id },
                data: { status: client_1.JobStatus.FAILED, error: message },
            });
            throw error;
        }
    }
    async recordFailedPost(questionId, dailyBatchId, error) {
        await this.prisma.failedPost.create({
            data: { questionId, dailyBatchId, error },
        });
        await this.prisma.post.upsert({
            where: { questionId },
            create: {
                questionId,
                dailyBatchId,
                status: client_1.PostStatus.FAILED,
            },
            update: {
                dailyBatchId,
                status: client_1.PostStatus.FAILED,
            },
        });
    }
};
exports.TelegramPublisherService = TelegramPublisherService;
exports.TelegramPublisherService = TelegramPublisherService = TelegramPublisherService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService,
        prisma_service_1.PrismaService,
        formatter_service_1.FormatterService,
        stackexchange_service_1.StackExchangeService])
], TelegramPublisherService);
//# sourceMappingURL=telegram-publisher.service.js.map