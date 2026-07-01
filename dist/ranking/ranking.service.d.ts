import { PrismaService } from '../database/prisma.service';
interface RankedQuestion {
    questionId: string;
    answerId: string;
    rankScore: number;
    tags: string[];
}
export declare class RankingService {
    private readonly prisma;
    private readonly logger;
    constructor(prisma: PrismaService);
    rankAllUnposted(): Promise<number>;
    calculateRankScore(answer: {
        score: number;
        isAccepted: boolean;
        body: string;
    }): number;
    selectTopQuestions(limit: number): Promise<RankedQuestion[]>;
    private selectWithDiversity;
}
export {};
