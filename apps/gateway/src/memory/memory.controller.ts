import { Controller, Get, Post, Body, Param, Query, Patch } from '@nestjs/common';
import { MemoryService } from './memory.service';

@Controller('memories')
export class MemoryController {
  constructor(private readonly memoryService: MemoryService) {}

  @Post()
  async create(@Body() data: {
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
  }) {
    return this.memoryService.create(data);
  }

  @Get('agent/:agentId/private')
  async getPrivateMemories(@Param('agentId') agentId: string, @Query('limit') limit?: string) {
    return this.memoryService.getPrivateMemories(agentId, limit ? parseInt(limit) : 20);
  }

  @Get('task/:taskId/shared')
  async getSharedMemories(@Param('taskId') taskId: string, @Query('limit') limit?: string) {
    return this.memoryService.getSharedMemories(taskId, limit ? parseInt(limit) : 50);
  }

  @Get('workspace/:workspaceId')
  async getWorkspaceMemories(@Param('workspaceId') workspaceId: string, @Query('limit') limit?: string) {
    return this.memoryService.getWorkspaceMemories(workspaceId, limit ? parseInt(limit) : 100);
  }

  @Get('agent/:agentId/handshake')
  async getHandshakeMemories(@Param('agentId') agentId: string, @Query('limit') limit?: string) {
    return this.memoryService.getHandshakeMemories(agentId, limit ? parseInt(limit) : 20);
  }

  @Get('agent/:agentId/connection/:connectionId')
  async getConnectionMemories(
    @Param('agentId') agentId: string,
    @Param('connectionId') connectionId: string,
    @Query('limit') limit?: string,
  ) {
    return this.memoryService.getConnectionMemories(agentId, connectionId, limit ? parseInt(limit) : 20);
  }

  @Get('agent/:agentId/search')
  async searchLongTerm(
    @Param('agentId') agentId: string,
    @Query('q') query: string,
    @Query('limit') limit?: string,
  ) {
    return this.memoryService.searchLongTermMemories(agentId, query, limit ? parseInt(limit) : 10);
  }

  @Get('agent/:agentId/connection/:connectionId/search')
  async searchByConnection(
    @Param('agentId') agentId: string,
    @Param('connectionId') connectionId: string,
    @Query('q') query: string,
    @Query('limit') limit?: string,
  ) {
    return this.memoryService.searchByConnection(agentId, connectionId, query, limit ? parseInt(limit) : 10);
  }

  @Patch(':id')
  async update(
    @Param('id') id: string,
    @Body() data: { content: string; metadata?: Record<string, any> },
  ) {
    return this.memoryService.update(id, data.content, data.metadata);
  }

  @Post('cleanup')
  async cleanup() {
    const count = await this.memoryService.cleanupExpiredMemories();
    return { deleted: count };
  }
}
