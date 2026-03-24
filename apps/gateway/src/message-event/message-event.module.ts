import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MessageEventEntity } from './message-event.entity';
import { MessageEventService } from './message-event.service';
import { MessageEventController } from './message-event.controller';

@Module({
  imports: [TypeOrmModule.forFeature([MessageEventEntity])],
  providers: [MessageEventService],
  controllers: [MessageEventController],
  exports: [MessageEventService],
})
export class MessageEventModule {}
