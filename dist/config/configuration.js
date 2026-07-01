"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.default = () => ({
    port: parseInt(process.env.PORT ?? '3000', 10),
    database: {
        url: process.env.DATABASE_URL,
    },
    stackexchange: {
        apiKey: process.env.STACKEXCHANGE_API_KEY ?? '',
        site: process.env.STACKEXCHANGE_SITE ?? 'english',
        minScore: parseInt(process.env.STACKEXCHANGE_MIN_SCORE ?? '5', 10),
    },
    telegram: {
        botToken: process.env.TELEGRAM_BOT_TOKEN ?? '',
        channelId: process.env.TELEGRAM_CHANNEL_ID ?? '',
        adminIds: (process.env.TELEGRAM_ADMIN_IDS ?? '')
            .split(',')
            .map((id) => id.trim())
            .filter(Boolean)
            .map(Number),
    },
    scheduler: {
        ingest: process.env.CRON_INGEST ?? '*/15 * * * *',
        rank: process.env.CRON_RANK ?? '0 2 * * *',
        publish: process.env.CRON_PUBLISH ?? '0 8 * * *',
    },
    dailyPostLimit: parseInt(process.env.DAILY_POST_LIMIT ?? '5', 10),
    timezone: process.env.TIMEZONE ?? 'UTC',
});
//# sourceMappingURL=configuration.js.map