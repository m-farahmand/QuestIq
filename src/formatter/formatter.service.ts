import { Injectable } from '@nestjs/common';
import { convert } from 'html-to-text';
import { escapeMarkdownV2, truncate } from '../common/utils';

export interface FormattedPost {
  markdown: string;
  plainText: string;
}

@Injectable()
export class FormatterService {
  private readonly maxAnswerLength = 3000;

  formatPost(
    title: string,
    answerBody: string,
    tags: string[],
    sourceUrl: string,
  ): FormattedPost {
    const cleanAnswer = this.cleanHtml(answerBody);
    const truncatedAnswer = truncate(cleanAnswer, this.maxAnswerLength);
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
      escapeMarkdownV2(title),
      '',
      '💡 *Best Answer*',
      escapeMarkdownV2(truncatedAnswer),
      '',
      `🏷 Tags: ${escapeMarkdownV2(tagList)}`,
      '',
      `🔗 [Source](${sourceUrl})`,
    ].join('\n');

    return { markdown, plainText };
  }

  cleanHtml(html: string): string {
    return convert(html, {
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
}
