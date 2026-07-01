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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
var StackExchangeService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.StackExchangeService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const axios_1 = __importDefault(require("axios"));
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../database/prisma.service");
const utils_1 = require("../common/utils");
const constants_1 = require("../common/constants");
let StackExchangeService = StackExchangeService_1 = class StackExchangeService {
    config;
    prisma;
    logger = new common_1.Logger(StackExchangeService_1.name);
    client;
    site;
    apiKey;
    minScore;
    constructor(config, prisma) {
        this.config = config;
        this.prisma = prisma;
        this.site = this.config.get('stackexchange.site', 'english');
        this.apiKey = this.config.get('stackexchange.apiKey', '');
        this.minScore = this.config.get('stackexchange.minScore', 5);
        this.client = axios_1.default.create({
            baseURL: constants_1.STACKEXCHANGE_API_BASE,
            timeout: 30000,
        });
    }
    async fetchQuestions(tags) {
        const jobLog = await this.createJobLog(client_1.JobType.INGEST);
        try {
            const config = await this.prisma.botConfig.findFirst();
            const tagsFilter = config?.tagsFilter ?? tags;
            const minScore = config?.minScoreThreshold ?? this.minScore;
            let totalIngested = 0;
            let page = 1;
            let hasMore = true;
            while (hasMore && page <= 5) {
                const response = await this.requestWithBackoff('/questions', {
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
                    if (!question.is_answered)
                        continue;
                    const ingested = await this.ingestQuestion(question);
                    if (ingested)
                        totalIngested++;
                }
                hasMore = response.has_more;
                page++;
                await (0, utils_1.sleep)(1000);
            }
            await this.updateJobLog(jobLog.id, client_1.JobStatus.SUCCESS, null, {
                ingested: totalIngested,
            });
            this.logger.log(`Ingested ${totalIngested} new questions`);
            return totalIngested;
        }
        catch (error) {
            const message = error instanceof Error ? error.message : String(error);
            await this.updateJobLog(jobLog.id, client_1.JobStatus.FAILED, message);
            this.logger.error(`Ingestion failed: ${message}`);
            throw error;
        }
    }
    async ingestQuestion(question) {
        const hash = (0, utils_1.contentHash)(question.title, question.tags);
        const existing = await this.prisma.question.findFirst({
            where: {
                OR: [{ stackexchangeId: question.question_id }, { contentHash: hash }],
            },
        });
        if (existing)
            return false;
        const answers = await this.fetchAnswers(question.question_id);
        if (answers.length === 0)
            return false;
        const validAnswers = answers.filter((a) => a.body && a.body.replace(/<[^>]*>/g, '').trim().length >= 50);
        if (validAnswers.length === 0)
            return false;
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
    async fetchAnswers(questionId) {
        const response = await this.requestWithBackoff(`/questions/${questionId}/answers`, {
            site: this.site,
            order: 'desc',
            sort: 'votes',
            filter: 'withbody',
            pagesize: 10,
            ...(this.apiKey ? { key: this.apiKey } : {}),
        });
        return response.items;
    }
    async requestWithBackoff(path, params, retries = 3) {
        for (let attempt = 0; attempt < retries; attempt++) {
            try {
                const { data } = await this.client.get(path, { params });
                const apiData = data;
                if (apiData.backoff) {
                    const waitMs = (apiData.backoff + 1) * 1000;
                    this.logger.warn(`API backoff: waiting ${waitMs}ms`);
                    await (0, utils_1.sleep)(waitMs);
                }
                return data;
            }
            catch (error) {
                if (attempt === retries - 1)
                    throw error;
                const waitMs = Math.pow(2, attempt) * 1000;
                this.logger.warn(`Request failed, retrying in ${waitMs}ms`);
                await (0, utils_1.sleep)(waitMs);
            }
        }
        throw new Error('Request failed after retries');
    }
    getQuestionUrl(questionId) {
        return `https://${this.site}.stackexchange.com/questions/${questionId}`;
    }
    async createJobLog(type) {
        return this.prisma.jobLog.create({
            data: { type, status: client_1.JobStatus.RETRY },
        });
    }
    async updateJobLog(id, status, error, metadata) {
        await this.prisma.jobLog.update({
            where: { id },
            data: { status, error, metadata: metadata ?? undefined },
        });
    }
};
exports.StackExchangeService = StackExchangeService;
exports.StackExchangeService = StackExchangeService = StackExchangeService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [config_1.ConfigService,
        prisma_service_1.PrismaService])
], StackExchangeService);
//# sourceMappingURL=stackexchange.service.js.map