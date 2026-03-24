import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { WorkspaceEntity, WorkspaceMessageEntity } from './workspace.entity';

interface CreateWorkspaceDto {
  name: string;
  description?: string;
  owner: string;
  agent_ids: string[];
}

interface AddMessageDto {
  workspace_id: string;
  agent_id: string;
  content: string;
  metadata?: Record<string, any>;
}

@Injectable()
export class WorkspaceService {
  constructor(
    @InjectRepository(WorkspaceEntity)
    private workspaceRepo: Repository<WorkspaceEntity>,
    @InjectRepository(WorkspaceMessageEntity)
    private messageRepo: Repository<WorkspaceMessageEntity>,
  ) {}

  async create(data: CreateWorkspaceDto): Promise<WorkspaceEntity> {
    const workspace = this.workspaceRepo.create({
      ...data,
      workspace_id: `ws_${uuidv4()}`,
      task_ids: [],
      status: 'active',
      create_time: new Date(),
      update_time: new Date(),
    });
    return this.workspaceRepo.save(workspace);
  }

  async findAll(): Promise<WorkspaceEntity[]> {
    return this.workspaceRepo.find({ order: { create_time: 'DESC' } });
  }

  async findById(workspaceId: string): Promise<WorkspaceEntity | null> {
    return this.workspaceRepo.findOne({ where: { workspace_id: workspaceId } });
  }

  async findByOwner(owner: string): Promise<WorkspaceEntity[]> {
    return this.workspaceRepo.find({ where: { owner }, order: { create_time: 'DESC' } });
  }

  async addAgent(workspaceId: string, agentId: string): Promise<void> {
    const workspace = await this.findById(workspaceId);
    if (!workspace) throw new Error('Workspace not found');

    if (!workspace.agent_ids.includes(agentId)) {
      workspace.agent_ids.push(agentId);
      workspace.update_time = new Date();
      await this.workspaceRepo.save(workspace);
    }
  }

  async removeAgent(workspaceId: string, agentId: string): Promise<void> {
    const workspace = await this.findById(workspaceId);
    if (!workspace) throw new Error('Workspace not found');

    workspace.agent_ids = workspace.agent_ids.filter(id => id !== agentId);
    workspace.update_time = new Date();
    await this.workspaceRepo.save(workspace);
  }

  async addTask(workspaceId: string, taskId: string): Promise<void> {
    const workspace = await this.findById(workspaceId);
    if (!workspace) throw new Error('Workspace not found');

    if (!workspace.task_ids.includes(taskId)) {
      workspace.task_ids.push(taskId);
      workspace.update_time = new Date();
      await this.workspaceRepo.save(workspace);
    }
  }

  async addMessage(data: AddMessageDto): Promise<WorkspaceMessageEntity> {
    const message = this.messageRepo.create({
      ...data,
      message_id: `msg_${uuidv4()}`,
      create_time: new Date(),
    });
    return this.messageRepo.save(message);
  }

  async getMessages(workspaceId: string, limit: number = 50): Promise<WorkspaceMessageEntity[]> {
    return this.messageRepo.find({
      where: { workspace_id: workspaceId },
      order: { create_time: 'DESC' },
      take: limit,
    });
  }

  async closeWorkspace(workspaceId: string): Promise<void> {
    await this.workspaceRepo.update(workspaceId, {
      status: 'closed',
      update_time: new Date(),
    });
  }
}
