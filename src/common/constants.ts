export const RANKING_WEIGHTS = {
  ACCEPTED_ANSWER: 50,
  MAX_VOTE_SCORE: 30,
  CLARITY_SCORE: 10,
  EXAMPLE_SCORE: 10,
} as const;

export const QUALITY_THRESHOLDS = {
  MIN_ANSWER_LENGTH: 100,
  MIN_QUESTION_SCORE: 5,
  DAILY_POST_LIMIT: 6,
} as const;

export const DIVERSITY_TAGS = [
  'grammar',
  'idioms',
  'usage',
  'vocabulary',
  'common-mistakes',
] as const;

export const STACKEXCHANGE_API_BASE = 'https://api.stackexchange.com/2.3';

export const TELEGRAM_RATE_LIMIT_MS = 1500;

export const MAX_PUBLISH_RETRIES = 3;
