import { Module } from '@nestjs/common';
import { JoinController } from './join.controller';
import { RateLimitService } from './rate-limit';
import { RelayGateway } from './relay.gateway';
import { RelayService } from './relay.service';
import { SharedController } from './shared.controller';

@Module({
  controllers: [SharedController, JoinController],
  providers: [RelayService, RelayGateway, RateLimitService],
})
export class RelayModule {}
