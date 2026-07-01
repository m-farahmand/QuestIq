"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.MAX_PUBLISH_RETRIES = exports.TELEGRAM_RATE_LIMIT_MS = exports.STACKEXCHANGE_API_BASE = exports.DIVERSITY_TAGS = exports.QUALITY_THRESHOLDS = exports.RANKING_WEIGHTS = void 0;
exports.RANKING_WEIGHTS = {
    ACCEPTED_ANSWER: 50,
    MAX_VOTE_SCORE: 30,
    CLARITY_SCORE: 10,
    EXAMPLE_SCORE: 10,
};
exports.QUALITY_THRESHOLDS = {
    MIN_ANSWER_LENGTH: 100,
    MIN_QUESTION_SCORE: 5,
    DAILY_POST_LIMIT: 5,
};
exports.DIVERSITY_TAGS = [
    'grammar',
    'idioms',
    'usage',
    'vocabulary',
    'common-mistakes',
];
exports.STACKEXCHANGE_API_BASE = 'https://api.stackexchange.com/2.3';
exports.TELEGRAM_RATE_LIMIT_MS = 1500;
exports.MAX_PUBLISH_RETRIES = 3;
//# sourceMappingURL=constants.js.map