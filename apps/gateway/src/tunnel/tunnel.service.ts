import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export interface TunnelInfo {
  url: string;
  protocol: string;
  started_at: Date;
}

@Injectable()
export class TunnelService implements OnModuleInit, OnModuleDestroy {
  private tunnelInfo: TunnelInfo | null = null;
  private isConnected = false;
  private ngrokProcess: any = null;

  async onModuleInit() {
    // 检查是否有 ngrok token
    if (process.env.NGROK_AUTHTOKEN) {
      await this.startTunnel();
    } else {
      console.log('[Tunnel] NGROK_AUTHTOKEN not set, skipping tunnel');
    }
  }

  async onModuleDestroy() {
    await this.stopTunnel();
  }

  async startTunnel(port?: number): Promise<TunnelInfo | null> {
    const targetPort = port || 8080;
    
    try {
      // 使用命令行方式启动 ngrok
      const command = `ngrok http ${targetPort} --log stdout`;
      
      // 检查 ngrok 是否可用
      try {
        await execAsync('which ngrok');
      } catch {
        console.error('[Tunnel] ngrok not found in PATH');
        return null;
      }

      // 启动 ngrok 进程
      this.ngrokProcess = exec(command);
      
      // 等待隧道建立
      await new Promise(resolve => setTimeout(resolve, 3000));
      
      // 获取隧道 URL
      const url = await this.getTunnelUrl();
      
      if (url) {
        this.tunnelInfo = {
          url,
          protocol: 'https',
          started_at: new Date(),
        };
        this.isConnected = true;
        console.log(`[Tunnel] Ngrok tunnel started: ${this.tunnelInfo.url}`);
        return this.tunnelInfo;
      }
      
      return null;
    } catch (error: any) {
      console.error('[Tunnel] Failed to start ngrok tunnel:', error.message);
      return null;
    }
  }

  private async getTunnelUrl(): Promise<string | null> {
    try {
      // 从 ngrok API 获取隧道信息
      const response = await fetch('http://localhost:4040/api/tunnels');
      const data = await response.json();
      
      if (data.tunnels && data.tunnels.length > 0) {
        // 优先返回 https 隧道
        const httpsTunnel = data.tunnels.find((t: any) => t.proto === 'https');
        return httpsTunnel?.public_url || data.tunnels[0]?.public_url;
      }
      return null;
    } catch {
      return null;
    }
  }

  async stopTunnel(): Promise<void> {
    if (this.ngrokProcess) {
      this.ngrokProcess.kill();
      this.ngrokProcess = null;
      this.tunnelInfo = null;
      this.isConnected = false;
      console.log('[Tunnel] Ngrok tunnel stopped');
    }
  }

  getTunnelInfo(): TunnelInfo | null {
    return this.tunnelInfo;
  }

  isTunnelConnected(): boolean {
    return this.isConnected;
  }

  getPublicUrl(): string | null {
    return this.tunnelInfo?.url || null;
  }

  async restartTunnel(port?: number): Promise<TunnelInfo | null> {
    await this.stopTunnel();
    await new Promise(resolve => setTimeout(resolve, 1000));
    return this.startTunnel(port);
  }
}
