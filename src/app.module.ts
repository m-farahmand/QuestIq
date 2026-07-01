import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ScheduleModule } from '@nestjs/schedule';
import configuration from './config/configuration';
import { DatabaseModule } from './database/database.module';
import { StackExchangeModule } from './stackexchange/stackexchange.module';
import { RankingModule } from './ranking/ranking.module';
import { FormatterModule } from './formatter/formatter.module';
import { TelegramModule } from './telegram/telegram.module';
import { SchedulerModule } from './scheduler/scheduler.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [configuration],
    }),
    ScheduleModule.forRoot(),
    DatabaseModule,
    StackExchangeModule,
    RankingModule,
    FormatterModule,
    TelegramModule,
    SchedulerModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
