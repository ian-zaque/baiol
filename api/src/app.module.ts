import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { HealthController } from './health.controller';
import { RelayModule } from './relay/relay.module';

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true }), RelayModule],
  controllers: [HealthController],
})
export class AppModule {}
