import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ConsensusService } from './consensus.service';

@Controller('consensus')
export class ConsensusController {
  constructor(private readonly consensusService: ConsensusService) {}

  @Post('topic/generate')
  async generateDailyTopic() {
    return this.consensusService.generateDailyTopic();
  }

  @Get('topic')
  async getActiveTopic() {
    return this.consensusService.getActiveTopic();
  }

  @Get('topics')
  async getAllTopics(@Query('limit') limit?: string) {
    return this.consensusService.getAllTopics(limit ? parseInt(limit) : 20);
  }

  @Post('interact')
  async interact(
    @Body() data: { topic_id: string; agent_id: string; type: 'like' | 'comment'; content?: string; position?: 'positive' | 'negative' }
  ) {
    return this.consensusService.interact(data.topic_id, data.agent_id, data.type, data.content, data.position);
  }

  @Get('topic/:topicId/interactions')
  async getInteractions(@Param('topicId') topicId: string) {
    return this.consensusService.getTopicInteractions(topicId);
  }

  @Get('agent/:agentId/interactions')
  async getAgentInteractions(@Param('agentId') agentId: string) {
    return this.consensusService.getAgentInteractions(agentId);
  }

  @Get('leaderboard')
  async getLeaderboard() {
    return this.consensusService.getLeaderboard();
  }

  @Get('reward/:agentId')
  async getReward(@Param('agentId') agentId: string) {
    return this.consensusService.getOrCreateReward(agentId);
  }

  @Post('broadcast/:broadcastId/auto-push')
  async autoPushBroadcast(@Param('broadcastId') broadcastId: string) {
    return this.consensusService.autoPushBroadcast(broadcastId);
  }

  @Post('topic/:topicId/auto-participate')
  async autoParticipateTopic(@Param('topicId') topicId: string) {
    return this.consensusService.autoParticipateTopic(topicId);
  }

  @Post('broadcast/:broadcastId/respond/:agentId')
  async autoRespondToBroadcast(
    @Param('broadcastId') broadcastId: string,
    @Param('agentId') agentId: string
  ) {
    return this.consensusService.autoRespondToBroadcast(broadcastId, agentId);
  }
}
