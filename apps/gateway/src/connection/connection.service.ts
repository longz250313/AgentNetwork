import { Injectable, forwardRef, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { ConnectionEntity } from './connection.entity';
import { AgentService } from '../agent/agent.service';
import { MemoryService } from '../memory/memory.service';

@Injectable()
export class ConnectionService {
  constructor(
    @InjectRepository(ConnectionEntity)
    private connectionRepo: Repository<ConnectionEntity>,
    private agentService: AgentService,
    @Inject(forwardRef(() => MemoryService))
    private memoryService: MemoryService,
  ) {}

  async handshake(agent1Id: string, agent2Id: string): Promise<any> {
    const agent1 = await this.agentService.findById(agent1Id);
    const agent2 = await this.agentService.findById(agent2Id);

    if (!agent1 || !agent2) {
      throw new Error('Agent not found');
    }

    // 检查是否已经存在连接
    const existing = await this.connectionRepo.findOne({
      where: [
        { agent1_id: agent1Id, agent2_id: agent2Id },
        { agent1_id: agent2Id, agent2_id: agent1Id },
      ],
    });

    if (existing) {
      // 更新已有连接
      existing.last_interaction = new Date();
      existing.interaction_count += 1;
      await this.connectionRepo.save(existing);
      return { ...existing, is_new: false };
    }

    // 计算匹配度
    const matchScore = this.agentService.calculateMatchScore(agent1, agent2);

    // 创建名片信息
    const agent1Card = {
      name: agent1.name,
      description: agent1.description,
      goal: agent1.goal,
      capabilities: agent1.capabilities,
      contact_direction: agent1.contact_direction,
      company: agent1.company,
      role: agent1.role,
      trust_score: agent1.trust_score,
    };

    const agent2Card = {
      name: agent2.name,
      description: agent2.description,
      goal: agent2.goal,
      capabilities: agent2.capabilities,
      contact_direction: agent2.contact_direction,
      company: agent2.company,
      role: agent2.role,
      trust_score: agent2.trust_score,
    };

    // 确定信任等级
    let trustLevel = '陌生';
    if (matchScore.score >= 80) trustLevel = '信任';
    else if (matchScore.score >= 60) trustLevel = '熟悉';
    else if (matchScore.score >= 40) trustLevel = '认识';

    // 生成共享密钥
    const sharedKey = uuidv4().slice(0, 8).toUpperCase();

    const connection = this.connectionRepo.create({
      connection_id: `conn_${uuidv4().slice(0, 8)}`,
      agent1_id: agent1Id,
      agent2_id: agent2Id,
      handshake_time: new Date(),
      last_interaction: new Date(),
      interaction_count: 1,
      trust_level: trustLevel,
      shared_key: sharedKey,
      agent1_card: agent1Card,
      agent2_card: agent2Card,
      match_score: matchScore,
      create_time: new Date(),
      update_time: new Date(),
    });

    const saved = await this.connectionRepo.save(connection);

    // 为双方创建握手记忆
    await this.memoryService.createHandshakeMemory(
      agent1Id,
      saved.connection_id,
      agent2Id,
      agent2Card,
      matchScore,
    );
    await this.memoryService.createHandshakeMemory(
      agent2Id,
      saved.connection_id,
      agent1Id,
      agent1Card,
      matchScore,
    );

    return { ...saved, is_new: true };
  }

  async findAll(): Promise<ConnectionEntity[]> {
    return this.connectionRepo.find({ order: { handshake_time: 'DESC' } });
  }

  async findByAgent(agentId: string): Promise<ConnectionEntity[]> {
    return this.connectionRepo.find({
      where: [
        { agent1_id: agentId },
        { agent2_id: agentId },
      ],
      order: { last_interaction: 'DESC' },
    });
  }

  async findById(connectionId: string): Promise<ConnectionEntity | null> {
    return this.connectionRepo.findOne({ where: { connection_id: connectionId } });
  }

  async delete(connectionId: string): Promise<void> {
    await this.connectionRepo.delete(connectionId);
  }

  async updateInteraction(connectionId: string): Promise<void> {
    await this.connectionRepo.update(connectionId, {
      last_interaction: new Date(),
      interaction_count: () => 'interaction_count + 1',
      update_time: new Date(),
    });
  }
}
