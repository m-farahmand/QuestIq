declare const _default: () => {
    port: number;
    database: {
        url: string | undefined;
    };
    stackexchange: {
        apiKey: string;
        site: string;
        minScore: number;
    };
    telegram: {
        botToken: string;
        channelId: string;
        adminIds: number[];
    };
    scheduler: {
        ingest: string;
        rank: string;
        publish: string;
    };
    dailyPostLimit: number;
    timezone: string;
};
export default _default;
