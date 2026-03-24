import { Controller, Post, Get, Body, Param } from '@nestjs/common';
import { GatewayService } from './gateway.service';

@Controller('messages')
export class MessageController {
  constructor(private readonly gatewayService: GatewayService) {}

  @Post('send')
  async sendMessage(@Body() data: {
    from_agent: string;
    to_agent: string;
    message: string;
  }) {
    console.log(`[API] Message from ${data.from_agent} to ${data.to_agent}: ${data.message}`);
    return this.gatewayService.forwardMessage(data.from_agent, data.to_agent, data.message);
  }

  @Post('smart-send')
  async smartSendMessage(@Body() data: {
    from_agent: string;
    to_agent: string;
    message: string;
  }) {
    console.log(`[Smart Route] Message from ${data.from_agent} to ${data.to_agent}`);
    return this.gatewayService.smartRouteMessage(data.from_agent, data.to_agent, data.message);
  }

  @Get('route/:fromAgentId/:toAgentId')
  async getRouteInfo(
    @Param('fromAgentId') fromAgentId: string,
    @Param('toAgentId') toAgentId: string,
  ) {
    return this.gatewayService.getRouteInfo(fromAgentId, toAgentId);
  }
}
