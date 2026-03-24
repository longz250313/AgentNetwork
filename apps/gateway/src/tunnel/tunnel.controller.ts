import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { TunnelService } from './tunnel.service';

@Controller('tunnel')
export class TunnelController {
  constructor(private readonly tunnelService: TunnelService) {}

  @Get('status')
  getStatus() {
    return {
      connected: this.tunnelService.isTunnelConnected(),
      url: this.tunnelService.getPublicUrl(),
      info: this.tunnelService.getTunnelInfo(),
    };
  }

  @Post('start')
  async start(@Body('port') port?: number) {
    const info = await this.tunnelService.startTunnel(port);
    return info;
  }

  @Post('stop')
  async stop() {
    await this.tunnelService.stopTunnel();
    return { success: true };
  }

  @Post('restart')
  async restart(@Body('port') port?: number) {
    const info = await this.tunnelService.restartTunnel(port);
    return info;
  }
}
