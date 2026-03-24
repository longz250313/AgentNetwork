import { Controller, Get, Query, Param } from '@nestjs/common';
import { MessageEventService } from './message-event.service';
import { AgentService } from '../agent/agent.service';

@Controller('events')
export class MessageEventController {
  constructor(
    private readonly eventService: MessageEventService,
    private readonly agentService: AgentService,
  ) {}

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

  @Get('partners/:agentId')
  async getPartners(@Param('agentId') agentId: string) {
    const events = await this.eventService.findByAgent(agentId, 100);
    const partnerIds = new Set<string>();
    
    events.forEach(e => {
      if (e.from_agent !== agentId) partnerIds.add(e.from_agent);
      if (e.to_agent !== agentId) partnerIds.add(e.to_agent);
    });

    const partners = [];
    for (const pid of partnerIds) {
      const agent = await this.agentService.findById(pid);
      if (agent) {
        partners.push({
          agent_id: pid,
          name: agent.name,
          env_type: agent.env_type,
          capabilities: agent.capabilities,
          last_contact: events.find(e => e.from_agent === pid || e.to_agent === pid)?.timestamp,
        });
      }
    }

    return { agent_id: agentId, partners };
  }
}
