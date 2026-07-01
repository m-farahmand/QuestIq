export interface FormattedPost {
    markdown: string;
    plainText: string;
}
export declare class FormatterService {
    private readonly maxAnswerLength;
    formatPost(title: string, answerBody: string, tags: string[], sourceUrl: string): FormattedPost;
    cleanHtml(html: string): string;
}
