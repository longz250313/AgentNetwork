import { Controller, Get, Post, Body, Param, Delete } from '@nestjs/common';
import { ConnectionService } from './connection.service';

@Controller('connections')
export class ConnectionController {
  constructor(private readonly connectionService: ConnectionService) {}

  @Post('handshake')
  async handshake(@Body() data: { agent1_id: string; agent2_id: string }) {
    return this.connectionService.handshake(data.agent1_id, data.agent2_id);
  }

  @Get()
  async findAll() {
    return this.connectionService.findAll();
  }

  @Get('agent/:agentId')
  async findByAgent(@Param('agentId') agentId: string) {
    return this.connectionService.findByAgent(agentId);
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    return this.connectionService.findById(id);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.connectionService.delete(id);
  }
}
