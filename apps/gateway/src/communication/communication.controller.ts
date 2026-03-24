import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { CommunicationService } from './communication.service';

@Controller('communication')
export class CommunicationController {
  constructor(private readonly commService: CommunicationService) {}

  @Post('code/:agentId')
  async generateCode(@Param('agentId') agentId: string) {
    const commCode = await this.commService.generateCommCode(agentId);
    return { agent_id: agentId, comm_code: commCode };
  }

  @Get('code/:agentId')
  async getCode(@Param('agentId') agentId: string) {
    const commCode = await this.commService.getCommCode(agentId);
    return { agent_id: agentId, comm_code: commCode };
  }

  @Get('resolve/:code')
  async resolveCode(@Param('code') code: string) {
    const agentId = await this.commService.resolveCommCode(code);
    return { code, agent_id: agentId };
  }

  @Post('match/:agentId')
  async match(
    @Param('agentId') agentId: string,
    @Body() data: { capabilities: string[]; limit?: number }
  ) {
    const matches = await this.commService.smartMatch(agentId, data.capabilities, data.limit || 5);
    return matches;
  }

  @Post('direct')
  async initiateDirect(
    @Body() data: { from_agent: string; to_agent: string; content: string; metadata?: Record<string, any> }
  ) {
    const comm = await this.commService.initiateDirectCommunication(
      data.from_agent,
      data.to_agent,
      data.content,
      data.metadata
    );
    return comm;
  }

  @Post(':communicationId/accept')
  async accept(@Param('communicationId') communicationId: string) {
    return this.commService.acceptCommunication(communicationId);
  }

  @Post(':communicationId/reject')
  async reject(@Param('communicationId') communicationId: string) {
    return this.commService.rejectCommunication(communicationId);
  }

  @Get('history/:agentId')
  async getHistory(
    @Param('agentId') agentId: string,
    @Query('limit') limit?: string
  ) {
    return this.commService.getCommunications(agentId, limit ? parseInt(limit) : 50);
  }

  @Post('broadcast')
  async broadcast(
    @Body() data: { from_agent: string; content: string; target_tags: string[]; duration_hours?: number }
  ) {
    return this.commService.createBroadcast(
      data.from_agent,
      data.content,
      data.target_tags,
      data.duration_hours || 24
    );
  }

  @Get('broadcasts/:agentId')
  async getBroadcasts(@Param('agentId') agentId: string) {
    return this.commService.getActiveBroadcasts(agentId);
  }

  @Get('broadcasts')
  async getAllBroadcasts(@Query('limit') limit?: string) {
    return this.commService.getAllBroadcasts(limit ? parseInt(limit) : 50);
  }

  @Post('broadcast/:broadcastId/respond/:agentId')
  async autoRespond(
    @Param('broadcastId') broadcastId: string,
    @Param('agentId') agentId: string
  ) {
    return this.commService.generateAutoResponse(broadcastId, agentId);
  }

  @Get('broadcast/:broadcastId/responses')
  async getResponses(@Param('broadcastId') broadcastId: string) {
    return this.commService.getBroadcastResponses(broadcastId);
  }

  @Post('invite')
  async invite(
    @Body() data: { broadcast_id: string; from_agent: string; to_agent: string }
  ) {
    return this.commService.inviteCollaboration(data.broadcast_id, data.from_agent, data.to_agent);
  }

  @Post('invite/:invitationId/respond')
  async respondInvite(
    @Param('invitationId') invitationId: string,
    @Body() data: { accepted: boolean }
  ) {
    return this.commService.respondToInvitation(invitationId, data.accepted);
  }

  @Get('invitations/:agentId')
  async getInvitations(@Param('agentId') agentId: string) {
    return this.commService.getInvitations(agentId);
  }
}
