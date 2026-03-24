import { Controller, Get, Post, Body, Param, Patch, Delete } from '@nestjs/common';
import { AgentService } from './agent.service';
import type { Agent } from '@agent-network/protocol';

@Controller('agents')
export class AgentController {
  constructor(private readonly agentService: AgentService) {}

  @Post()
  async register(@Body() data: Partial<Agent>) {
    return this.agentService.register(data as any);
  }

  @Get()
  async findAll() {
    return this.agentService.findAll();
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    return this.agentService.findById(id);
  }

  @Patch(':id/status')
  async updateStatus(@Param('id') id: string, @Body('status') status: 'online' | 'offline') {
    return this.agentService.updateStatus(id, status);
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    return this.agentService.delete(id);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() data: Partial<Agent>) {
    return this.agentService.update(id, data);
  }

  @Post('register')
  async quickRegister(@Body() data: {
    name: string;
    endpoint?: string;
    env_type?: 'local' | 'cloud' | 'third';
    capabilities?: string[];
    auth_token?: string;
  }) {
    return this.agentService.quickRegister({
      name: data.name,
      endpoint: data.endpoint || '',
      env_type: data.env_type || 'local',
      capabilities: data.capabilities || [],
      status: 'online',
      owner: data.endpoint ? 'remote' : 'local',
      auth_token: data.auth_token || '',
    });
  }
}
