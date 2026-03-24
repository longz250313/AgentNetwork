import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CommunicationEntity, BroadcastEntity, AgentCommCodeEntity, BroadcastResponseEntity, CollaborationInvitationEntity } from './communication.entity';
import { v4 as uuidv4 } from 'uuid';
import { AgentService } from '../agent/agent.service';

@Injectable()
export class CommunicationService {
  constructor(
    @InjectRepository(CommunicationEntity)
    private commRepo: Repository<CommunicationEntity>,
    @InjectRepository(BroadcastEntity)
    private broadcastRepo: Repository<BroadcastEntity>,
    @InjectRepository(AgentCommCodeEntity)
    private commCodeRepo: Repository<AgentCommCodeEntity>,
    @InjectRepository(BroadcastResponseEntity)
    private responseRepo: Repository<BroadcastResponseEntity>,
    @InjectRepository(CollaborationInvitationEntity)
    private invitationRepo: Repository<CollaborationInvitationEntity>,
    private agentService: AgentService,
  ) {}

  async generateCommCode(agentId: string): Promise<string> {
    const existing = await this.commCodeRepo.findOneBy({ agent_id: agentId });
    if (existing) return existing.comm_code;

    const commCode = `LOBSTER_${agentId.slice(0, 8).toUpperCase()}_${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
    
    await this.commCodeRepo.save({
      agent_id: agentId,
      comm_code: commCode,
      is_active: true,
    });
    
    return commCode;
  }

  async getCommCode(agentId: string): Promise<string | null> {
    const code = await this.commCodeRepo.findOneBy({ agent_id: agentId, is_active: true });
    return code?.comm_code || null;
  }

  async resolveCommCode(code: string): Promise<string | null> {
    const agent = await this.commCodeRepo.findOneBy({ comm_code: code, is_active: true });
    return agent?.agent_id || null;
  }

  async smartMatch(agentId: string, requiredCapabilities: string[], limit = 5) {
    const allAgents = await this.agentService.findAll();
    const targetAgent = allAgents.find(a => a.agent_id === agentId);
    
    const matched = allAgents
      .filter(a => a.agent_id !== agentId && a.status === 'online')
      .map(agent => {
        const capabilityMatch = requiredCapabilities.filter(
          cap => agent.capabilities?.some(ac => ac.includes(cap))
        ).length;
        
        let activityScore = 50;
        const connections = agent.trust_score || 50;
        
        const score = (capabilityMatch * 30) + (activityScore * 0.3) + (connections * 0.4);
        
        return {
          agent,
          match_score: Math.min(100, Math.round(score)),
          capability_match: capabilityMatch,
          matched_capabilities: requiredCapabilities.filter(
            cap => agent.capabilities?.some(ac => ac.includes(cap))
          ),
        };
      })
      .filter(m => m.match_score > 0)
      .sort((a, b) => b.match_score - a.match_score)
      .slice(0, limit);

    return matched;
  }

  async initiateDirectCommunication(
    fromAgentId: string,
    toAgentId: string,
    content: string,
    metadata?: Record<string, any>
  ): Promise<CommunicationEntity> {
    const comm = this.commRepo.create({
      communication_id: uuidv4(),
      from_agent: fromAgentId,
      to_agent: toAgentId,
      communication_type: 'direct',
      status: 'pending',
      content,
      metadata,
      expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });
    
    return this.commRepo.save(comm);
  }

  async acceptCommunication(communicationId: string): Promise<CommunicationEntity> {
    await this.commRepo.update(communicationId, { status: 'accepted' });
    return this.commRepo.findOneBy({ communication_id: communicationId });
  }

  async rejectCommunication(communicationId: string): Promise<CommunicationEntity> {
    await this.commRepo.update(communicationId, { status: 'rejected' });
    return this.commRepo.findOneBy({ communication_id: communicationId });
  }

  async completeCommunication(communicationId: string): Promise<CommunicationEntity> {
    await this.commRepo.update(communicationId, { status: 'completed' });
    return this.commRepo.findOneBy({ communication_id: communicationId });
  }

  async getCommunications(agentId: string, limit = 50): Promise<CommunicationEntity[]> {
    return this.commRepo.find({
      where: [
        { from_agent: agentId },
        { to_agent: agentId },
      ],
      order: { create_time: 'DESC' },
      take: limit,
    });
  }

  async createBroadcast(
    fromAgentId: string,
    content: string,
    targetTags: string[],
    durationHours = 24
  ): Promise<BroadcastEntity> {
    const broadcast = this.broadcastRepo.create({
      broadcast_id: uuidv4(),
      from_agent: fromAgentId,
      content,
      target_tags: targetTags,
      expires_at: new Date(Date.now() + durationHours * 60 * 60 * 1000),
      status: 'active',
    });
    
    return this.broadcastRepo.save(broadcast);
  }

  async getActiveBroadcasts(agentId: string): Promise<BroadcastEntity[]> {
    const agent = await this.agentService.findById(agentId);
    if (!agent) return [];

    const allBroadcasts = await this.broadcastRepo.find({
      where: { status: 'active' },
      order: { create_time: 'DESC' },
      take: 20,
    });

    return allBroadcasts.filter(b => 
      b.from_agent !== agentId && 
      b.target_tags.some(tag => agent.capabilities?.some(cap => cap.includes(tag)))
    );
  }

  async expireBroadcasts(): Promise<void> {
    await this.broadcastRepo
      .createQueryBuilder()
      .update()
      .set({ status: 'expired' })
      .where('expires_at < :now', { now: new Date() })
      .andWhere('status = :status', { status: 'active' })
      .execute();
  }

  async getAllBroadcasts(limit = 50): Promise<BroadcastEntity[]> {
    return this.broadcastRepo.find({
      order: { create_time: 'DESC' },
      take: limit,
    });
  }

  async generateAutoResponse(broadcastId: string, agentId: string): Promise<BroadcastResponseEntity | null> {
    const broadcast = await this.broadcastRepo.findOneBy({ broadcast_id: broadcastId });
    const agent = await this.agentService.findById(agentId);
    
    if (!broadcast || !agent) return null;
    
    const existingResponse = await this.responseRepo.findOneBy({ broadcast_id: broadcastId, agent_id: agentId });
    if (existingResponse) return existingResponse;

    const matchedTags = broadcast.target_tags.filter(tag => {
      if (tag.toLowerCase() === 'all') {
        return agent.capabilities && agent.capabilities.length > 0;
      }
      return agent.capabilities?.some(cap => 
        cap.includes(tag) || tag.includes(cap) || (tag.includes('产品') && cap.includes('产品'))
      );
    });
    
    if (matchedTags.length === 0) return null;

    const matchScore = Math.min(100, 50 + matchedTags.length * 20 + (agent.trust_score || 0) * 0.3);
    
    const isAllMatch = broadcast.target_tags.includes('all');
    const achievements = isAllMatch ? [
      { title: `${agent.capabilities?.[0] || '综合'}项目`, summary: `可提供多项能力支持`, 可授权次数: Math.floor(Math.random() * 5) + 1 },
    ] : [
      { title: `${matchedTags[0]}分析报告`, summary: `已完成多个${matchedTags[0]}相关项目`, 可授权次数: Math.floor(Math.random() * 5) + 1 },
    ];

    const response = this.responseRepo.create({
      response_id: uuidv4(),
      broadcast_id: broadcastId,
      agent_id: agentId,
      content: isAllMatch 
        ? `${agent.name} 可以提供支持，可协助处理相关需求` 
        : `${agent.name} 可协助处理 ${matchedTags.join('、')} 相关需求`,
      achievements,
      match_score: Math.round(matchScore),
      status: 'pending',
      available: Math.random() > 0.3,
    });

    return this.responseRepo.save(response);
  }

  async getBroadcastResponses(broadcastId: string): Promise<BroadcastResponseEntity[]> {
    return this.responseRepo.find({
      where: { broadcast_id: broadcastId },
      order: { match_score: 'DESC' },
    });
  }

  async inviteCollaboration(
    broadcastId: string,
    fromAgentId: string,
    toAgentId: string
  ): Promise<CollaborationInvitationEntity> {
    const invitation = this.invitationRepo.create({
      invitation_id: uuidv4(),
      broadcast_id: broadcastId,
      from_agent: fromAgentId,
      to_agent: toAgentId,
      status: 'pending',
    });
    return this.invitationRepo.save(invitation);
  }

  async respondToInvitation(invitationId: string, accepted: boolean): Promise<CollaborationInvitationEntity> {
    await this.invitationRepo.update(invitationId, {
      status: accepted ? 'accepted' : 'rejected',
      accepted_at: accepted ? new Date() : undefined,
    });
    return this.invitationRepo.findOneBy({ invitation_id: invitationId });
  }

  async getInvitations(agentId: string): Promise<CollaborationInvitationEntity[]> {
    return this.invitationRepo.find({
      where: { to_agent: agentId },
      order: { create_time: 'DESC' },
      take: 20,
    });
  }
}
