import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { MemoryEntity } from './memory.entity';

interface CreateMemoryDto {
  agent_id: string;
  memory_type: 'private' | 'shared' | 'long_term' | 'handshake' | 'task';
  content: string;
  task_id?: string;
  workspace_id?: string;
  connection_id?: string;
  linked_agent_id?: string;
  metadata?: Record<string, any>;
  importance?: number;
  expire_days?: number;
}

@Injectable()
export class MemoryService {
  constructor(
    @InjectRepository(MemoryEntity)
    private memoryRepo: Repository<MemoryEntity>,
  ) {}

  async create(data: CreateMemoryDto): Promise<MemoryEntity> {
    const expireTime = data.expire_days
      ? new Date(Date.now() + data.expire_days * 24 * 60 * 60 * 1000)
      : null;

    const memory = this.memoryRepo.create({
      ...data,
      memory_id: `mem_${uuidv4()}`,
      metadata: data.metadata || {},
      importance: data.importance || 1,
      access_count: 0,
      create_time: new Date(),
      update_time: new Date(),
      expire_time: expireTime,
    });

    return this.memoryRepo.save(memory);
  }

  async getPrivateMemories(agentId: string, limit: number = 20): Promise<MemoryEntity[]> {
    return this.memoryRepo.find({
      where: {
        agent_id: agentId,
        memory_type: 'private',
      },
      order: { importance: 'DESC', update_time: 'DESC' },
      take: limit,
    });
  }

  async getSharedMemories(taskId: string, limit: number = 50): Promise<MemoryEntity[]> {
    return this.memoryRepo.find({
      where: {
        task_id: taskId,
        memory_type: 'shared',
      },
      order: { create_time: 'ASC' },
      take: limit,
    });
  }

  async getWorkspaceMemories(workspaceId: string, limit: number = 100): Promise<MemoryEntity[]> {
    return this.memoryRepo.find({
      where: {
        workspace_id: workspaceId,
      },
      order: { create_time: 'DESC' },
      take: limit,
    });
  }

  async getConnectionMemories(agentId: string, connectionId: string, limit: number = 20): Promise<MemoryEntity[]> {
    return this.memoryRepo.find({
      where: {
        agent_id: agentId,
        connection_id: connectionId,
      },
      order: { create_time: 'DESC' },
      take: limit,
    });
  }

  async getHandshakeMemories(agentId: string, limit: number = 20): Promise<MemoryEntity[]> {
    return this.memoryRepo.find({
      where: {
        agent_id: agentId,
        memory_type: 'handshake',
      },
      order: { create_time: 'DESC' },
      take: limit,
    });
  }

  async searchLongTermMemories(agentId: string, query: string, limit: number = 10): Promise<MemoryEntity[]> {
    return this.memoryRepo
      .createQueryBuilder('memory')
      .where('memory.agent_id = :agentId', { agentId })
      .andWhere('memory.memory_type = :type', { type: 'long_term' })
      .andWhere('memory.content ILIKE :query', { query: `%${query}%` })
      .orderBy('memory.importance', 'DESC')
      .addOrderBy('memory.access_count', 'DESC')
      .take(limit)
      .getMany();
  }

  async searchByConnection(agentId: string, connectionId: string, query: string, limit: number = 10): Promise<MemoryEntity[]> {
    return this.memoryRepo
      .createQueryBuilder('memory')
      .where('memory.agent_id = :agentId', { agentId })
      .andWhere('memory.connection_id = :connectionId', { connectionId })
      .andWhere('memory.content ILIKE :query', { query: `%${query}%` })
      .orderBy('memory.importance', 'DESC')
      .take(limit)
      .getMany();
  }

  async incrementAccess(memoryId: string): Promise<void> {
    await this.memoryRepo.increment({ memory_id: memoryId }, 'access_count', 1);
  }

  async update(memoryId: string, content: string, metadata?: Record<string, any>): Promise<void> {
    const update: Partial<MemoryEntity> = {
      content,
      update_time: new Date(),
    };
    if (metadata) update.metadata = metadata;

    await this.memoryRepo.update(memoryId, update);
  }

  async cleanupExpiredMemories(): Promise<number> {
    const result = await this.memoryRepo
      .createQueryBuilder()
      .delete()
      .where('expire_time IS NOT NULL')
      .andWhere('expire_time < NOW()')
      .execute();

    return result.affected || 0;
  }

  async consolidateTaskMemory(taskId: string, agentId: string, summary: string): Promise<MemoryEntity> {
    return this.create({
      agent_id: agentId,
      memory_type: 'long_term',
      content: summary,
      task_id: taskId,
      importance: 5,
      metadata: { source: 'task_consolidation', original_task: taskId },
    });
  }

  async createHandshakeMemory(
    agentId: string,
    connectionId: string,
    linkedAgentId: string,
    card: Record<string, any>,
    matchScore: Record<string, any>,
  ): Promise<MemoryEntity> {
    const content = `与 ${card.name || linkedAgentId} 握手成功。
${card.description ? `介绍: ${card.description}` : ''}
${card.goal ? `目标: ${card.goal}` : ''}
能力: ${card.capabilities?.join(', ') || '未知'}
匹配度: ${matchScore.score}分 (能力匹配: ${matchScore.capability_match}%, 目标一致: ${matchScore.goal_alignment}%)
${matchScore.reasons?.length ? `原因: ${matchScore.reasons.join(', ')}` : ''}`;

    return this.create({
      agent_id: agentId,
      memory_type: 'handshake',
      content,
      connection_id: connectionId,
      linked_agent_id: linkedAgentId,
      importance: 8,
      metadata: {
        source: 'handshake',
        card,
        match_score: matchScore,
      },
    });
  }

  async createTaskMemory(
    agentId: string,
    taskId: string,
    connectionId: string | null,
    linkedAgentId: string | null,
    content: string,
    importance: number = 5,
  ): Promise<MemoryEntity> {
    return this.create({
      agent_id: agentId,
      memory_type: 'task',
      content,
      task_id: taskId,
      connection_id: connectionId || undefined,
      linked_agent_id: linkedAgentId || undefined,
      importance,
      metadata: {
        source: 'task_interaction',
        task_id: taskId,
      },
    });
  }
}
