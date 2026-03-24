import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { TaskEntity } from './task.entity';
import { AgentService } from '../agent/agent.service';
import { GatewayService } from '../gateway/gateway.service';
import type { Task, TaskStatus } from '@agent-network/protocol';

@Injectable()
export class TaskService {
  constructor(
    @InjectRepository(TaskEntity)
    private taskRepo: Repository<TaskEntity>,
    private agentService: AgentService,
    private gatewayService: GatewayService,
  ) {}

  async create(data: Omit<Task, 'task_id' | 'status' | 'create_time' | 'update_time'>): Promise<Task> {
    const task = this.taskRepo.create({
      ...data,
      task_id: `task_${uuidv4()}`,
      status: 'pending',
      create_time: new Date(),
      update_time: new Date(),
    });
    const saved = await this.taskRepo.save(task);
    await this.executeTask(saved.task_id);
    return saved as Task;
  }

  async findAll(): Promise<Task[]> {
    return this.taskRepo.find({ order: { create_time: 'DESC' } }) as Promise<Task[]>;
  }

  async findById(taskId: string): Promise<Task | null> {
    return this.taskRepo.findOne({ where: { task_id: taskId } }) as Promise<Task | null>;
  }

  async findByAgent(agentId: string): Promise<Task[]> {
    return this.taskRepo.find({
      where: [
        { from_agent: agentId },
        { to_agents: agentId },
      ],
    }) as Promise<Task[]>;
  }

  async updateStatus(taskId: string, status: TaskStatus, result?: Record<string, any>, errorMsg?: string): Promise<void> {
    const update: Partial<TaskEntity> = {
      status,
      update_time: new Date(),
    };
    if (result) update.result = result;
    if (errorMsg) update.error_msg = errorMsg;
    if (status === 'success' || status === 'failed') {
      update.execute_time = new Date();
    }
    await this.taskRepo.update(taskId, update);
    const task = await this.findById(taskId);
    if (task) {
      this.gatewayService.broadcast('task:update', task);
    }
  }

  private async executeTask(taskId: string): Promise<void> {
    const task = await this.findById(taskId);
    if (!task) return;

    await this.updateStatus(taskId, 'running');

    try {
      const targetAgent = await this.agentService.findById(task.to_agents[0]);
      if (!targetAgent) throw new Error('Target agent not found');
      if (targetAgent.status !== 'online') throw new Error('Target agent is offline');

      const result = await this.gatewayService.sendToAgent(targetAgent, {
        task_id: task.task_id,
        from_agent: task.from_agent,
        to_agent: targetAgent.agent_id,
        task_type: task.task_type,
        payload: task.payload,
        callback_url: `http://localhost:3001/tasks/${task.task_id}/callback`,
        auth_token: targetAgent.auth_token,
      });

      await this.updateStatus(taskId, 'success', result);
    } catch (error: any) {
      await this.updateStatus(taskId, 'failed', undefined, error.message);
    }
  }

  async handleCallback(taskId: string, result: Record<string, any>): Promise<void> {
    await this.updateStatus(taskId, 'success', result);
  }
}
