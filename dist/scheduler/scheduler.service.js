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
var SchedulerService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.SchedulerService = void 0;
const common_1 = require("@nestjs/common");
const schedule_1 = require("@nestjs/schedule");
const config_1 = require("@nestjs/config");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../database/prisma.service");
const stackexchange_service_1 = require("../stackexchange/stackexchange.service");
const ranking_service_1 = require("../ranking/ranking.service");
const telegram_publisher_service_1 = require("../telegram/telegram-publisher.service");
const constants_1 = require("../common/constants");
const utils_1 = require("../common/utils");
let SchedulerService = SchedulerService_1 = class SchedulerService {
    config;
    prisma;
    stackExchange;
    ranking;
    publisher;
    logger = new common_1.Logger(SchedulerService_1.name);
    dailyPostLimit;
    constructor(config, prisma, stackExchange, ranking, publisher) {
        this.config = config;
        this.prisma = prisma;
        this.stackExchange = stackExchange;
        this.ranking = ranking;
        this.publisher = publisher;
        this.dailyPostLimit = this.config.get('dailyPostLimit', 5);
    }
    async handleIngestion() {
        const botConfig = await this.prisma.botConfig.findFirst();
        if (botConfig?.isPaused) {
            this.logger.debug('Bot paused — skipping ingestion');
            return;
        }
        this.logger.log('Running ingestion job');
        try {
            await this.stackExchange.fetchQuestions([...constants_1.DIVERSITY_TAGS]);
        }
        catch (error) {
            this.logger.error('Ingestion job failed', error);
        }
    }
    async handleRanking() {
        this.logger.log('Running ranking job');
        try {
            await this.ranking.rankAllUnposted();
        }
        catch (error) {
            this.logger.error('Ranking job failed', error);
        }
    }
    async handleDailyPublish() {
        const botConfig = await this.prisma.botConfig.findFirst();
        if (botConfig?.isPaused) {
            this.logger.debug('Bot paused — skipping daily publish');
            return;
        }
        this.logger.log('Running daily publish job');
        const jobLog = await this.prisma.jobLog.create({
            data: { type: client_1.JobType.DAILY_SELECT, status: client_1.JobStatus.RETRY },
        });
        try {
            const limit = botConfig?.dailyPostLimit ?? this.dailyPostLimit;
            const today = (0, utils_1.startOfDayUTC)();
            let batch = await this.prisma.dailyBatch.findUnique({
                where: { date: today },
            });
            if (batch && batch.totalPosts >= limit) {
                this.logger.log('Daily post limit already reached');
                await this.prisma.jobLog.update({
                    where: { id: jobLog.id },
                    data: {
                        status: client_1.JobStatus.SUCCESS,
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
                        status: client_1.JobStatus.SUCCESS,
                        metadata: { published: 0, reason: 'no_candidates' },
                    },
                });
                return;
            }
            const published = await this.publisher.publishDailyBatch(questionIds, batch.id);
            const batchStatus = published === remaining ? 'COMPLETED' : published > 0 ? 'PARTIAL' : 'PENDING';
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
                    status: client_1.JobStatus.SUCCESS,
                    metadata: { published, selected: questionIds.length, batchId: batch.id },
                },
            });
            this.logger.log(`Daily publish complete: ${published}/${remaining} posts`);
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            await this.prisma.jobLog.update({
                where: { id: jobLog.id },
                data: { status: client_1.JobStatus.FAILED, error: message },
            });
            this.logger.error('Daily publish job failed', error);
        }
    }
};
exports.SchedulerService = SchedulerService;
__decorate([
    (0, schedule_1.Cron)(process.env.CRON_INGEST ?? '*/15 * * * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SchedulerService.prototype, "handleIngestion", null);
__decorate([
    (0, schedule_1.Cron)(process.env.CRON_RANK ?? '0 2 * * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SchedulerService.prototype, "handleRanking", null);
__decorate([
    (0, schedule_1.Cron)(process.env.CRON_PUBLISH ?? '0 8 * * *'),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", Promise)
], SchedulerService.prototype, "handleDailyPublish", null);
exports.SchedulerService = SchedulerService = SchedulerService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService,
        prisma_service_1.PrismaService,
        stackexchange_service_1.StackExchangeService,
        ranking_service_1.RankingService,
        telegram_publisher_service_1.TelegramPublisherService])
], SchedulerService);
//# sourceMappingURL=scheduler.service.js.map