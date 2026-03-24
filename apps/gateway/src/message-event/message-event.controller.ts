import { Controller, Get, Query, Param } from '@nestjs/common';
import { MessageEventService } from './message-event.service';

@Controller('events')
export class MessageEventController {
  constructor(private readonly eventService: MessageEventService) {}

  @Get()
  async findAll(@Query('limit') limit?: string) {
    const limitNum = limit ? parseInt(limit) : 100;
    return this.eventService.findAll(limitNum);
  }

  @Get('agent/:agentId')
  async findByAgent(@Param('agentId') agentId: string, @Query('limit') limit?: string) {
    const limitNum = limit ? parseInt(limit) : 100;
    return this.eventService.findByAgent(agentId, limitNum);
  }
}
