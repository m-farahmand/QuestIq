import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../database/prisma.service';
export declare class StackExchangeService {
    private readonly config;
    private readonly prisma;
    private readonly logger;
    private readonly client;
    private readonly site;
    private readonly apiKey;
    private readonly minScore;
    constructor(config: ConfigService, prisma: PrismaService);
    fetchQuestions(tags: string[]): Promise<number>;
    private ingestQuestion;
    private fetchAnswers;
    private requestWithBackoff;
    getQuestionUrl(questionId: number): string;
    private createJobLog;
    private updateJobLog;
}
