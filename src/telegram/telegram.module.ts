import { Module } from '@nestjs/common';
import { TelegramPublisherService } from './telegram-publisher.service';
import { TelegramBotService } from './telegram-bot.service';
import { TelegramController } from './telegram.controller';
import { FormatterModule } from '../formatter/formatter.module';
import { RankingModule } from '../ranking/ranking.module';
import { StackExchangeModule } from '../stackexchange/stackexchange.module';

@Module({
  imports: [FormatterModule, RankingModule, StackExchangeModule],
  controllers: [TelegramController],
  providers: [TelegramPublisherService, TelegramBotService],
  exports: [TelegramPublisherService],
})
export class TelegramModule {}
