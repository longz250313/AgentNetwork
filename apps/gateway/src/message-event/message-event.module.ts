import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MessageEventEntity } from './message-event.entity';
import { MessageEventService } from './message-event.service';
import { MessageEventController } from './message-event.controller';
import { AgentModule } from '../agent/agent.module';

@Module({
  imports: [TypeOrmModule.forFeature([MessageEventEntity]), AgentModule],
  providers: [MessageEventService],
  controllers: [MessageEventController],
  exports: [MessageEventService],
})
export class MessageEventModule {}
