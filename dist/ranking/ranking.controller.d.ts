import { RankingService } from './ranking.service';
export declare class RankingController {
    private readonly ranking;
    constructor(ranking: RankingService);
    rankAnswers(): Promise<{
        success: boolean;
        ranked: number;
    }>;
}
