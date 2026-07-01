export interface StackExchangeQuestion {
    question_id: number;
    title: string;
    score: number;
    tags: string[];
    link: string;
    is_answered: boolean;
    accepted_answer_id?: number;
    answer_count: number;
}
export interface StackExchangeAnswer {
    answer_id: number;
    question_id: number;
    score: number;
    is_accepted: boolean;
    body: string;
}
export interface StackExchangeApiResponse<T> {
    items: T[];
    has_more: boolean;
    quota_max: number;
    quota_remaining: number;
    backoff?: number;
}
