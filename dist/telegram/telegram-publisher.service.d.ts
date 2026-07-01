import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { FormatterService } from '../formatter/formatter.service';
import { StackExchangeService } from '../stackexchange/stackexchange.service';
export declare class TelegramPublisherService {
    private readonly config;
    private readonly prisma;
    private readonly formatter;
    private readonly stackExchange;
    private readonly logger;
    private readonly bot;
    private readonly channelId;
    constructor(config: ConfigService, prisma: PrismaService, formatter: FormatterService, stackExchange: StackExchangeService);
    publishPost(questionId: string, dailyBatchId: string): Promise<string | null>;
    publishDailyBatch(postIds: string[], dailyBatchId: string): Promise<number>;
    private recordFailedPost;
}
