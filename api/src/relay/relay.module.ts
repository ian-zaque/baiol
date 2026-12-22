import { Module } from '@nestjs/common';
import { RelayGateway } from './relay.gateway';
import { RelayService } from './relay.service';
import { SharedController } from './shared.controller';

@Module({
  controllers: [SharedController],
  providers: [RelayService, RelayGateway],
})
export class RelayModule {}
