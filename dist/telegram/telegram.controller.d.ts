import { TelegramPublisherService } from './telegram-publisher.service';
import { RankingService } from '../ranking/ranking.service';
import { PrismaService } from '../database/prisma.service';
export declare class TelegramController {
    private readonly publisher;
    private readonly ranking;
    private readonly prisma;
    constructor(publisher: TelegramPublisherService, ranking: RankingService, prisma: PrismaService);
    sendMessage(body: {
        count?: number;
    }): Promise<{
        success: boolean;
        published: number;
    }>;
}
