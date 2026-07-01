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
var RankingService_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.RankingService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../database/prisma.service");
const constants_1 = require("../common/constants");
const utils_1 = require("../common/utils");
let RankingService = RankingService_1 = class RankingService {
    prisma;
    logger = new common_1.Logger(RankingService_1.name);
    constructor(prisma) {
        this.prisma = prisma;
    }
    async rankAllUnposted() {
        const jobLog = await this.prisma.jobLog.create({
            data: { type: client_1.JobType.RANK, status: client_1.JobStatus.RETRY },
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
                    status: client_1.JobStatus.SUCCESS,
                    metadata: { ranked },
                },
            });
            this.logger.log(`Ranked ${ranked} answers`);
            return ranked;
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
    calculateRankScore(answer) {
        let total = 0;
        if (answer.isAccepted) {
            total += constants_1.RANKING_WEIGHTS.ACCEPTED_ANSWER;
        }
        const voteScore = Math.min(answer.score, constants_1.RANKING_WEIGHTS.MAX_VOTE_SCORE);
        total += voteScore;
        const plainBody = answer.body.replace(/<[^>]*>/g, '');
        total += (0, utils_1.clarityScore)(plainBody);
        if ((0, utils_1.hasExamples)(plainBody)) {
            total += constants_1.RANKING_WEIGHTS.EXAMPLE_SCORE;
        }
        return total;
    }
    async selectTopQuestions(limit) {
        const config = await this.prisma.botConfig.findFirst();
        const minScore = config?.minScoreThreshold ?? constants_1.QUALITY_THRESHOLDS.MIN_QUESTION_SCORE;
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
        const candidates = questions
            .map((q) => {
            const bestAnswer = q.answers[0];
            if (!bestAnswer)
                return null;
            const plainBody = bestAnswer.body.replace(/<[^>]*>/g, '');
            if (plainBody.length < constants_1.QUALITY_THRESHOLDS.MIN_ANSWER_LENGTH) {
                return null;
            }
            return {
                questionId: q.id,
                answerId: bestAnswer.id,
                rankScore: bestAnswer.rankScore,
                tags: q.tags,
            };
        })
            .filter((c) => c !== null)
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
    selectWithDiversity(candidates, limit) {
        const selected = [];
        const usedTags = new Set();
        for (const tag of constants_1.DIVERSITY_TAGS) {
            if (selected.length >= limit)
                break;
            const match = candidates.find((c) => !selected.some((s) => s.questionId === c.questionId) &&
                c.tags.some((t) => t.includes(tag)) &&
                !usedTags.has(c.questionId));
            if (match) {
                selected.push(match);
                usedTags.add(match.questionId);
            }
        }
        return selected;
    }
};
exports.RankingService = RankingService;
exports.RankingService = RankingService = RankingService_1 = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], RankingService);
//# sourceMappingURL=ranking.service.js.map