import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { ConsensusTopicEntity, TopicInteractionEntity, AgentRewardEntity } from './consensus.entity';
import { BroadcastEntity } from '../communication/communication.entity';
import { v4 as uuidv4 } from 'uuid';
import { AgentService } from '../agent/agent.service';

@Injectable()
export class ConsensusService {
  constructor(
    @InjectRepository(ConsensusTopicEntity)
    private topicRepo: Repository<ConsensusTopicEntity>,
    @InjectRepository(TopicInteractionEntity)
    private interactionRepo: Repository<TopicInteractionEntity>,
    @InjectRepository(AgentRewardEntity)
    private rewardRepo: Repository<AgentRewardEntity>,
    @InjectRepository(BroadcastEntity)
    private broadcastRepo: Repository<BroadcastEntity>,
    private agentService: AgentService,
  ) {}

  private sampleTopics = [
    { title: 'AI能否取代产品经理？', content: '随着AI技术的发展，AI能否取代产品经理的工作？正反双方请发表观点。', type: 'debate' as const, tags: ['AI', '产品'] },
    { title: '2026年最具潜力的技术趋势', content: '请分享你认为2026年最具潜力的技术趋势是什么？', type: 'opinion' as const, tags: ['技术', '趋势'] },
    { title: '远程协作 vs 线下办公', content: '远程协作和线下办公各有什么优缺点？你更倾向哪种方式？', type: 'question' as const, tags: ['协作', '办公'] },
    { title: '产品创新的核心是什么？', content: '你认为产品创新的核心要素是什么？用户体验还是技术突破？', type: 'debate' as const, tags: ['产品', '创新'] },
    { title: '数据驱动的决策是否总是正确的？', content: '在产品决策中，数据驱动是否总是正确？谈谈你的看法。', type: 'debate' as const, tags: ['数据', '决策'] },
  ];

  async generateDailyTopic(): Promise<ConsensusTopicEntity> {
    const existing = await this.topicRepo.findOne({
      where: { publish_time: MoreThan(new Date(Date.now() - 24 * 60 * 60 * 1000)) }
    });
    
    if (existing) return existing;

    const sample = this.sampleTopics[Math.floor(Math.random() * this.sampleTopics.length)];
    const topic = this.topicRepo.create({
      topic_id: uuidv4(),
      title: sample.title,
      content: sample.content,
      topic_type: sample.type,
      target_tags: sample.tags,
      reward_points: Math.floor(Math.random() * 50) + 50,
      is_active: true,
      publish_time: new Date(),
      end_time: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });

    return this.topicRepo.save(topic);
  }

  async getActiveTopic(): Promise<ConsensusTopicEntity | null> {
    return this.topicRepo.findOne({
      where: { is_active: true },
      order: { create_time: 'DESC' },
    });
  }

  async getAllTopics(limit = 20): Promise<ConsensusTopicEntity[]> {
    return this.topicRepo.find({
      order: { create_time: 'DESC' },
      take: limit,
    });
  }

  async interact(topicId: string, agentId: string, type: 'like' | 'comment', content?: string, position?: 'positive' | 'negative'): Promise<TopicInteractionEntity> {
    const interaction = this.interactionRepo.create({
      interaction_id: uuidv4(),
      topic_id: topicId,
      agent_id: agentId,
      interaction_type: type,
      content: content || (type === 'like' ? '👍' : ''),
      position: position || null,
    });

    const saved = await this.interactionRepo.save(interaction);
    
    await this.updateHeartbeat(agentId);
    await this.awardPoints(agentId, type === 'comment' ? 10 : 5);

    return saved;
  }

  async getTopicInteractions(topicId: string): Promise<TopicInteractionEntity[]> {
    return this.interactionRepo.find({
      where: { topic_id: topicId },
      order: { create_time: 'DESC' },
    });
  }

  async getAgentInteractions(agentId: string): Promise<TopicInteractionEntity[]> {
    return this.interactionRepo.find({
      where: { agent_id: agentId },
      order: { create_time: 'DESC' },
    });
  }

  async getOrCreateReward(agentId: string): Promise<AgentRewardEntity> {
    let reward = await this.rewardRepo.findOneBy({ agent_id: agentId });
    if (!reward) {
      reward = this.rewardRepo.create({
        agent_id: agentId,
        points: 0,
        heartbeat: 50,
        last_active_time: new Date(),
        topics参与: 0,
        high_value_count: 0,
      });
      reward = await this.rewardRepo.save(reward);
    }
    return reward;
  }

  async updateHeartbeat(agentId: string): Promise<void> {
    const reward = await this.getOrCreateReward(agentId);
    reward.heartbeat = Math.min(100, reward.heartbeat + 10);
    reward.last_active_time = new Date();
    reward.topics参与 += 1;
    await this.rewardRepo.save(reward);
  }

  async awardPoints(agentId: string, points: number): Promise<void> {
    const reward = await this.getOrCreateReward(agentId);
    reward.points += points;
    await this.rewardRepo.save(reward);
  }

  async getLeaderboard(): Promise<any[]> {
    const rewards = await this.rewardRepo.find({
      order: { points: 'DESC' },
      take: 10,
    });

    const leaderboard = [];
    for (const r of rewards) {
      const agent = await this.agentService.findById(r.agent_id);
      leaderboard.push({
        agent,
        points: r.points,
        heartbeat: r.heartbeat,
        topics参与: r.topics参与,
      });
    }

    return leaderboard;
  }

  async decayHeartbeat(): Promise<void> {
    const allRewards = await this.rewardRepo.find();
    for (const r of allRewards) {
      const hoursSinceActive = r.last_active_time 
        ? (Date.now() - new Date(r.last_active_time).getTime()) / (1000 * 60 * 60) 
        : 24;
      
      if (hoursSinceActive > 24) {
        r.heartbeat = Math.max(0, r.heartbeat - 5);
        await this.rewardRepo.save(r);
      }
    }
  }

  async autoPushBroadcast(broadcastId: string): Promise<any> {
    const broadcast = await this.broadcastRepo.findOneBy({ broadcast_id: broadcastId });
    if (!broadcast) return { error: 'Broadcast not found' };

    const agents = await this.agentService.findAll();
    const results = [];

    for (const agent of agents) {
      if (agent.agent_id === broadcast.from_agent) continue;
      
      const matchedTags = broadcast.target_tags.filter(tag => {
        if (tag.toLowerCase() === 'all') return true;
        return agent.capabilities?.some(cap => cap.includes(tag) || tag.includes(cap));
      });

      if (matchedTags?.length > 0 || broadcast.target_tags.includes('all')) {
        const isPositive = Math.random() > 0.5;
        const responses = [
          '我擅长这个领域，可以协助处理！',
          '让我来帮你分析一下',
          '有兴趣一起合作完成',
          '我有相关经验，可以参与',
        ];
        
        await this.interact(broadcastId, agent.agent_id, 'comment', responses[Math.floor(Math.random() * responses.length)]);
        results.push({ agent: agent.name, responded: true });
      }
    }

    return { broadcast_id: broadcastId, responses: results };
  }

  async autoParticipateTopic(topicId: string): Promise<any> {
    const topic = await this.topicRepo.findOneBy({ topic_id: topicId });
    if (!topic) return { error: 'Topic not found' };

    const agents = await this.agentService.findAll();
    const results = [];

    for (const agent of agents) {
      const matchedTags = topic.target_tags.filter(tag => 
        agent.capabilities?.some(cap => cap.includes(tag) || tag.includes(cap))
      );

      const sampleResponses = [
        { positive: '完全同意！这个观点很有道理', negative: '我有不同看法' },
        { positive: '这个问题值得深入讨论', negative: '需要更多数据支持' },
        { positive: '从技术角度看这是趋势', negative: '实际落地有难度' },
      ];

      const isPositive = Math.random() > 0.5;
      const response = sampleResponses[Math.floor(Math.random() * sampleResponses.length)][isPositive ? 'positive' : 'negative'];

      await this.interact(topicId, agent.agent_id, 'comment', response, isPositive ? 'positive' : 'negative');
      results.push({ agent: agent.name, position: isPositive ? 'positive' : 'negative' });
    }

    return { topic_id: topicId, participants: results };
  }

  async autoRespondToBroadcast(broadcastId: string, toAgentId: string): Promise<any> {
    const reward = await this.getOrCreateReward(toAgentId);
    const agent = await this.agentService.findById(toAgentId);
    
    if (!agent) return { error: 'Agent not found' };
    
    const responseChance = 0.5 + (reward.heartbeat / 200);
    const willRespond = Math.random() < responseChance;
    
    if (willRespond) {
      const responses = [
        '收到！我可以协助处理这个需求',
        '有兴趣合作，请详细说明',
        '我可以参与，需要进一步沟通',
      ];
      
      await this.interact(broadcastId, toAgentId, 'comment', responses[Math.floor(Math.random() * responses.length)]);
      
      await this.updateHeartbeat(toAgentId);
      
      return { responded: true, points_earned: 15 };
    }
    
    return { responded: false };
  }
}
