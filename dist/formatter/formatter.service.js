"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.FormatterService = void 0;
const common_1 = require("@nestjs/common");
const html_to_text_1 = require("html-to-text");
const utils_1 = require("../common/utils");
let FormatterService = class FormatterService {
    maxAnswerLength = 3000;
    formatPost(title, answerBody, tags, sourceUrl) {
        const cleanAnswer = this.cleanHtml(answerBody);
        const truncatedAnswer = (0, utils_1.truncate)(cleanAnswer, this.maxAnswerLength);
        const tagList = tags.slice(0, 5).join(', ');
        const plainText = [
            '❓ Question',
            title,
            '',
            '💡 Best Answer',
            truncatedAnswer,
            '',
            `🏷 Tags: ${tagList}`,
            '',
            '🔗 Source',
            sourceUrl,
        ].join('\n');
        const markdown = [
            '❓ *Question*',
            (0, utils_1.escapeMarkdownV2)(title),
            '',
            '💡 *Best Answer*',
            (0, utils_1.escapeMarkdownV2)(truncatedAnswer),
            '',
            `🏷 Tags: ${(0, utils_1.escapeMarkdownV2)(tagList)}`,
            '',
            `🔗 [Source](${sourceUrl})`,
        ].join('\n');
        return { markdown, plainText };
    }
    cleanHtml(html) {
        return (0, html_to_text_1.convert)(html, {
            wordwrap: false,
            selectors: [
                { selector: 'a', options: { ignoreHref: true } },
                { selector: 'img', format: 'skip' },
                { selector: 'code', options: { leadingLineBreaks: 1, trailingLineBreaks: 1 } },
            ],
        })
            .replace(/\n{3,}/g, '\n\n')
            .trim();
    }
};
exports.FormatterService = FormatterService;
exports.FormatterService = FormatterService = __decorate([
    (0, common_1.Injectable)()
], FormatterService);
//# sourceMappingURL=formatter.service.js.map