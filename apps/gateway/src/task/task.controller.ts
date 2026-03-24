import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { TaskService } from './task.service';
import type { Task } from '@agent-network/protocol';

@Controller('tasks')
export class TaskController {
  constructor(private readonly taskService: TaskService) {}

  @Post()
  async create(@Body() data: Omit<Task, 'task_id' | 'status' | 'create_time' | 'update_time'>) {
    return this.taskService.create(data);
  }

  @Get()
  async findAll() {
    return this.taskService.findAll();
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    return this.taskService.findById(id);
  }

  @Get('agent/:agentId')
  async findByAgent(@Param('agentId') agentId: string) {
    return this.taskService.findByAgent(agentId);
  }

  @Post(':id/callback')
  async handleCallback(@Param('id') id: string, @Body() result: Record<string, any>) {
    return this.taskService.handleCallback(id, result);
  }
}
