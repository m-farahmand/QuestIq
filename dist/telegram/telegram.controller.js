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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.TelegramController = void 0;
const common_1 = require("@nestjs/common");
const telegram_publisher_service_1 = require("./telegram-publisher.service");
const ranking_service_1 = require("../ranking/ranking.service");
const prisma_service_1 = require("../database/prisma.service");
const utils_1 = require("../common/utils");
let TelegramController = class TelegramController {
    publisher;
    ranking;
    prisma;
    constructor(publisher, ranking, prisma) {
        this.publisher = publisher;
        this.ranking = ranking;
        this.prisma = prisma;
    }
    async sendMessage(body) {
        const limit = body.count ?? 1;
        const today = (0, utils_1.startOfDayUTC)();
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
        const published = await this.publisher.publishDailyBatch(questionIds, batch.id);
        await this.prisma.dailyBatch.update({
            where: { id: batch.id },
            data: {
                totalPosts: { increment: published },
                status: published > 0 ? 'COMPLETED' : 'PENDING',
            },
        });
        return { success: true, published };
    }
};
exports.TelegramController = TelegramController;
__decorate([
    (0, common_1.Post)('send'),
    __param(0, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], TelegramController.prototype, "sendMessage", null);
exports.TelegramController = TelegramController = __decorate([
    (0, common_1.Controller)('telegram'),
    __metadata("design:paramtypes", [telegram_publisher_service_1.TelegramPublisherService,
        ranking_service_1.RankingService,
        prisma_service_1.PrismaService])
], TelegramController);
//# sourceMappingURL=telegram.controller.js.map