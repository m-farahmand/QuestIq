import { Module } from '@nestjs/common';
import { SchedulerService } from './scheduler.service';
import { StackExchangeModule } from '../stackexchange/stackexchange.module';
import { RankingModule } from '../ranking/ranking.module';
import { TelegramModule } from '../telegram/telegram.module';

@Module({
  imports: [StackExchangeModule, RankingModule, TelegramModule],
  providers: [SchedulerService],
})
export class SchedulerModule {}
