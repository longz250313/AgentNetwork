import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { IntentService } from './intent.service';

@Controller('intent')
export class IntentController {
  constructor(private readonly intentService: IntentService) {}

  @Post('translate')
  async translate(@Body() data: { text: string; agent_id?: string }) {
    return this.intentService.translateRequest(data.text, data.agent_id);
  }

  @Get('recommend/:agentId')
  async recommend(
    @Param('agentId') agentId: string,
    @Query('limit') limit?: string,
  ) {
    return this.intentService.recommendPartners(agentId, limit ? parseInt(limit) : 5);
  }
}
