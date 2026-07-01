import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
import { StackExchangeService } from '../stackexchange/stackexchange.service';
import { RankingService } from '../ranking/ranking.service';
import { TelegramPublisherService } from '../telegram/telegram-publisher.service';
export declare class SchedulerService {
    private readonly config;
    private readonly prisma;
    private readonly stackExchange;
    private readonly ranking;
    private readonly publisher;
    private readonly logger;
    private readonly dailyPostLimit;
    constructor(config: ConfigService, prisma: PrismaService, stackExchange: StackExchangeService, ranking: RankingService, publisher: TelegramPublisherService);
    handleIngestion(): Promise<void>;
    handleRanking(): Promise<void>;
    handleDailyPublish(): Promise<void>;
}
