export declare const RANKING_WEIGHTS: {
    readonly ACCEPTED_ANSWER: 50;
    readonly MAX_VOTE_SCORE: 30;
    readonly CLARITY_SCORE: 10;
    readonly EXAMPLE_SCORE: 10;
};
export declare const QUALITY_THRESHOLDS: {
    readonly MIN_ANSWER_LENGTH: 100;
    readonly MIN_QUESTION_SCORE: 5;
    readonly DAILY_POST_LIMIT: 5;
};
export declare const DIVERSITY_TAGS: readonly ["grammar", "idioms", "usage", "vocabulary", "common-mistakes"];
export declare const STACKEXCHANGE_API_BASE = "https://api.stackexchange.com/2.3";
export declare const TELEGRAM_RATE_LIMIT_MS = 1500;
export declare const MAX_PUBLISH_RETRIES = 3;
