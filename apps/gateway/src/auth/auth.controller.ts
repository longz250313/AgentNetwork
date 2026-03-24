import { Controller, Get, Post, Body, Param, Headers, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('keys')
  async createKey(
    @Body() data: { agent_id: string; key_name: string; expire_days?: number },
  ) {
    return this.authService.createApiKey(data.agent_id, data.key_name, data.expire_days);
  }

  @Get('keys/:agentId')
  async getKeys(@Param('agentId') agentId: string) {
    return this.authService.getAgentKeys(agentId);
  }

  @Post('keys/:keyId/revoke')
  async revokeKey(@Param('keyId') keyId: string) {
    return this.authService.revokeKey(keyId);
  }

  @Post('verify')
  async verify(@Body() data: { api_key: string }) {
    return this.authService.verifyApiKey(data.api_key);
  }

  @Get('logs/:agentId')
  async getLogs(@Param('agentId') agentId: string) {
    return this.authService.getAgentLogs(agentId);
  }

  @Get('stats/:agentId')
  async getStats(@Param('agentId') agentId: string) {
    return this.authService.getConnectionStats(agentId);
  }
}
