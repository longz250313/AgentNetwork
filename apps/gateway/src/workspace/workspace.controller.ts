import { Controller, Get, Post, Body, Param, Patch, Query, Delete } from '@nestjs/common';
import { WorkspaceService } from './workspace.service';

@Controller('workspaces')
export class WorkspaceController {
  constructor(private readonly workspaceService: WorkspaceService) {}

  @Post()
  async create(@Body() data: { name: string; description?: string; owner: string; agent_ids: string[] }) {
    return this.workspaceService.create(data);
  }

  @Get()
  async findAll() {
    return this.workspaceService.findAll();
  }

  @Get('owner/:owner')
  async findByOwner(@Param('owner') owner: string) {
    return this.workspaceService.findByOwner(owner);
  }

  @Get(':id')
  async findById(@Param('id') id: string) {
    return this.workspaceService.findById(id);
  }

  @Post(':id/agents')
  async addAgent(@Param('id') id: string, @Body('agent_id') agentId: string) {
    return this.workspaceService.addAgent(id, agentId);
  }

  @Delete(':id/agents/:agentId')
  async removeAgent(@Param('id') id: string, @Param('agentId') agentId: string) {
    return this.workspaceService.removeAgent(id, agentId);
  }

  @Post(':id/messages')
  async addMessage(
    @Param('id') id: string,
    @Body() data: { agent_id: string; content: string; metadata?: Record<string, any> },
  ) {
    return this.workspaceService.addMessage({ workspace_id: id, ...data });
  }

  @Get(':id/messages')
  async getMessages(@Param('id') id: string, @Query('limit') limit?: string) {
    return this.workspaceService.getMessages(id, limit ? parseInt(limit) : 50);
  }

  @Patch(':id/close')
  async closeWorkspace(@Param('id') id: string) {
    return this.workspaceService.closeWorkspace(id);
  }
}
