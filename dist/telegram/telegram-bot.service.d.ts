import { OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { RankingService } from '../ranking/ranking.service';
import { TelegramPublisherService } from './telegram-publisher.service';
import { PrismaService } from '../database/prisma.service';
import { StackExchangeService } from '../stackexchange/stackexchange.service';
export declare class TelegramBotService implements OnModuleInit, OnModuleDestroy {
    private readonly config;
    private readonly prisma;
    private readonly ranking;
    private readonly publisher;
    private readonly stackExchange;
    private readonly logger;
    private bot;
    private readonly adminIds;
    constructor(config: ConfigService, prisma: PrismaService, ranking: RankingService, publisher: TelegramPublisherService, stackExchange: StackExchangeService);
    onModuleInit(): Promise<void>;
    onModuleDestroy(): Promise<void>;
    private registerCommands;
    private isAdmin;
    private ensureBotConfig;
}
