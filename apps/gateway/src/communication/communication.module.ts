import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CommunicationEntity, BroadcastEntity, AgentCommCodeEntity, BroadcastResponseEntity, CollaborationInvitationEntity } from './communication.entity';
import { CommunicationService } from './communication.service';
import { CommunicationController } from './communication.controller';
import { AgentModule } from '../agent/agent.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([CommunicationEntity, BroadcastEntity, AgentCommCodeEntity, BroadcastResponseEntity, CollaborationInvitationEntity]),
    AgentModule,
  ],
  providers: [CommunicationService],
  controllers: [CommunicationController],
  exports: [CommunicationService],
})
export class CommunicationModule {}
