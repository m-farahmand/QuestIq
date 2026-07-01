import { Controller, Post } from '@nestjs/common';
import { StackExchangeService } from './stackexchange.service';
import { DIVERSITY_TAGS } from '../common/constants';

@Controller('questions')
export class StackExchangeController {
  constructor(private readonly stackExchange: StackExchangeService) {}

  @Post('fetch')
  async fetchQuestions() {
    const count = await this.stackExchange.fetchQuestions([
      ...DIVERSITY_TAGS,
    ]);
    return { success: true, ingested: count };
  }
}
