import { Module, forwardRef } from '@nestjs/common';
import { GatewayService } from './gateway.service';
import { GatewayGateway } from './gateway.gateway';
import { AgentModule } from '../agent/agent.module';
import { MessageController } from './message.controller';
import { MessageEventModule } from '../message-event/message-event.module';

@Module({
  imports: [forwardRef(() => AgentModule), MessageEventModule],
  providers: [GatewayService, GatewayGateway],
  controllers: [MessageController],
  exports: [GatewayService],
})
export class GatewayModule {}
