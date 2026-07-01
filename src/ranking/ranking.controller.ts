import { Controller, Post } from '@nestjs/common';
import { RankingService } from './ranking.service';

@Controller('answers')
export class RankingController {
  constructor(private readonly ranking: RankingService) {}

  @Post('rank')
  async rankAnswers() {
    const count = await this.ranking.rankAllUnposted();
    return { success: true, ranked: count };
  }
}
