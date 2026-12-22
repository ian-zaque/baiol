import { Module } from '@nestjs/common';
import { JoinController } from './join.controller';
import { RelayGateway } from './relay.gateway';
import { RelayService } from './relay.service';
import { SharedController } from './shared.controller';

@Module({
  controllers: [SharedController, JoinController],
  providers: [RelayService, RelayGateway],
})
export class RelayModule {}
