import { StackExchangeService } from './stackexchange.service';
export declare class StackExchangeController {
    private readonly stackExchange;
    constructor(stackExchange: StackExchangeService);
    fetchQuestions(): Promise<{
        success: boolean;
        ingested: number;
    }>;
}
