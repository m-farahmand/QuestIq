import { Module } from '@nestjs/common';
import { StackExchangeService } from './stackexchange.service';
import { StackExchangeController } from './stackexchange.controller';

@Module({
  controllers: [StackExchangeController],
  providers: [StackExchangeService],
  exports: [StackExchangeService],
})
export class StackExchangeModule {}
