import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConsensusTopicEntity, TopicInteractionEntity, AgentRewardEntity } from './consensus.entity';
import { BroadcastEntity } from '../communication/communication.entity';
import { ConsensusService } from './consensus.service';
import { ConsensusController } from './consensus.controller';
import { AgentModule } from '../agent/agent.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([ConsensusTopicEntity, TopicInteractionEntity, AgentRewardEntity, BroadcastEntity]),
    AgentModule,
  ],
  providers: [ConsensusService],
  controllers: [ConsensusController],
  exports: [ConsensusService],
})
export class ConsensusModule {}
