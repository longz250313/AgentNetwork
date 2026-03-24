import { Controller, Get, Post, Body } from '@nestjs/common';
import { OpenClawService } from './openclaw.service';

@Controller('openclaw')
export class OpenClawController {
  constructor(private readonly openclawService: OpenClawService) {}

  @Post('register')
  async register(@Body() data: {
    endpoint: string;
    auth_token: string;
    openclaw_id?: string;
  }) {
    return this.openclawService.autoRegister(
      data.endpoint,
      data.auth_token,
      data.openclaw_id,
    );
  }

  @Get('guide')
  getGuide() {
    return this.openclawService.generateRegistrationGuide();
  }
}
