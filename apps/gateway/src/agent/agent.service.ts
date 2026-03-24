import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { AgentEntity } from './agent.entity';
import type { Agent, AgentEnvType, MatchScore } from '@agent-network/protocol';

@Injectable()
export class AgentService {
  constructor(
    @InjectRepository(AgentEntity)
    private agentRepo: Repository<AgentEntity>,
  ) {}

  async register(data: Partial<Agent>): Promise<Agent> {
    const envType = data.env_type || 'local';
    const agent = this.agentRepo.create({
      ...data,
      name: data.name || 'Unnamed Agent',
      env_type: envType,
      owner: data.owner || 'default',
      endpoint: data.endpoint || '',
      capabilities: data.capabilities || [],
      auth_token: data.auth_token || '',
      description: data.description || '',
      goal: data.goal || '',
      contact_direction: data.contact_direction || 'both',
      trust_score: data.trust_score || 50,
      agent_id: `${envType}_${uuidv4()}`,
      create_time: new Date(),
      update_time: new Date(),
    });
    return this.agentRepo.save(agent) as Promise<Agent>;
  }

  async findAll(): Promise<Agent[]> {
    return this.agentRepo.find() as Promise<Agent[]>;
  }

  async findById(agentId: string): Promise<Agent | null> {
    return this.agentRepo.findOne({ where: { agent_id: agentId } }) as Promise<Agent | null>;
  }

  async updateStatus(agentId: string, status: 'online' | 'offline'): Promise<void> {
    await this.agentRepo.update(agentId, { status, update_time: new Date() });
  }

  async delete(agentId: string): Promise<void> {
    await this.agentRepo.delete(agentId);
  }

  async update(agentId: string, data: Partial<Agent>): Promise<Agent> {
    await this.agentRepo.update(agentId, { ...data, update_time: new Date() });
    return this.agentRepo.findOneBy({ agent_id: agentId });
  }

  async findByEnvType(envType: AgentEnvType): Promise<Agent[]> {
    return this.agentRepo.find({ where: { env_type: envType } }) as Promise<Agent[]>;
  }

  async findByCapability(capability: string): Promise<Agent[]> {
    return this.agentRepo
      .createQueryBuilder('agent')
      .where(':capability = ANY(agent.capabilities)', { capability })
      .getMany() as Promise<Agent[]>;
  }

  async quickRegister(data: {
    name: string;
    endpoint?: string;
    env_type?: AgentEnvType;
    capabilities?: string[];
    status?: string;
    owner?: string;
    auth_token?: string;
    description?: string;
    goal?: string;
    contact_direction?: 'send' | 'receive' | 'both';
  }): Promise<Agent> {
    const envType = data.env_type || 'local';
    const agent = this.agentRepo.create({
      name: data.name,
      endpoint: data.endpoint || '',
      env_type: envType,
      capabilities: data.capabilities || [],
      status: data.status || 'online',
      owner: data.owner || (data.endpoint ? 'remote' : 'local'),
      auth_token: data.auth_token || '',
      description: data.description || '',
      goal: data.goal || '',
      contact_direction: data.contact_direction || 'both',
      trust_score: 50,
      agent_id: `${envType}_${uuidv4()}`,
      create_time: new Date(),
      update_time: new Date(),
    });
    return this.agentRepo.save(agent) as Promise<Agent>;
  }

  calculateMatchScore(agent1: Agent, agent2: Agent): MatchScore {
    const reasons: string[] = [];
    let capabilityMatch = 0;
    let goalAlignment = 0;
    let directionCompat = 100;

    // 能力匹配度
    if (agent1.capabilities.length > 0 && agent2.capabilities.length > 0) {
      const common = agent1.capabilities.filter(c => 
        agent2.capabilities.some(c2 => c.toLowerCase().includes(c2.toLowerCase()) || c2.toLowerCase().includes(c.toLowerCase()))
      );
      capabilityMatch = Math.round((common.length / Math.max(agent1.capabilities.length, agent2.capabilities.length)) * 100);
      if (common.length > 0) {
        reasons.push(`能力互补: ${common.join(', ')}`);
      }
    }

    // 目标一致性
    if (agent1.goal && agent2.goal) {
      const g1 = agent1.goal.toLowerCase();
      const g2 = agent2.goal.toLowerCase();
      if (g1.includes(g2) || g2.includes(g1) || g1.split(/[,，]/).some(w => g2.includes(w))) {
        goalAlignment = 80;
        reasons.push('目标一致');
      } else {
        goalAlignment = 40;
        reasons.push('目标可能有差异');
      }
    } else {
      goalAlignment = 50;
    }

    // 沟通方向兼容性
    const d1 = agent1.contact_direction || 'both';
    const d2 = agent2.contact_direction || 'both';
    if (d1 === 'both' || d2 === 'both' || 
        (d1 === 'send' && d2 === 'receive') || 
        (d1 === 'receive' && d2 === 'send')) {
      directionCompat = 100;
    } else {
      directionCompat = 50;
      reasons.push('沟通方向有限制');
    }

    const score = Math.round((capabilityMatch * 0.4 + goalAlignment * 0.3 + directionCompat * 0.3));
    
    if (!reasons.length) {
      reasons.push('基础匹配');
    }

    return {
      score,
      capability_match: capabilityMatch,
      goal_alignment: goalAlignment,
      direction_compat: directionCompat,
      reasons,
    };
  }

  async update(agentId: string, data: Partial<Agent>): Promise<Agent | null> {
    await this.agentRepo.update(agentId, { ...data, update_time: new Date() });
    return this.findById(agentId);
  }
}
