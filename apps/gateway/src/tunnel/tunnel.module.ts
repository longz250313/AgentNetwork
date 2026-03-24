import { Module } from '@nestjs/common';
import { TunnelService } from './tunnel.service';
import { TunnelController } from './tunnel.controller';

@Module({
  providers: [TunnelService],
  controllers: [TunnelController],
  exports: [TunnelService],
})
export class TunnelModule {}
