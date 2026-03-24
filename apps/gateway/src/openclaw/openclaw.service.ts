import { Injectable } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import * as fs from 'fs';
import * as path from 'path';
import { AgentService } from '../agent/agent.service';
import { AuthService } from '../auth/auth.service';

export interface OpenClawProfile {
  identity?: {
    name?: string;
    bio?: string;
    emoji?: string;
  };
  agents?: {
    defaults?: {
      model?: {
        primary?: string;
      };
    };
  };
}

export interface OpenClawRegistrationResult {
  registered: boolean;
  agent_id?: string;
  api_key?: string;
  message: string;
}

@Injectable()
export class OpenClawService {
  constructor(
    private agentService: AgentService,
    private authService: AuthService,
  ) {}

  async autoRegister(
    endpoint: string,
    authToken: string,
    openclawId?: string,
  ): Promise<OpenClawRegistrationResult> {
    try {
      // 尝试从 OpenClaw 获取档案信息
      const profile = await this.fetchOpenClawProfile(endpoint, authToken);
      
      // 检查是否已注册
      const existingAgent = await this.findAgentByOpenClawId(openclawId || endpoint);
      
      if (existingAgent) {
        // 已注册，返回现有 API Key
        const keys = await this.authService.getAgentKeys(existingAgent.agent_id);
        const existingKey = keys.find(k => k.status === 'active');
        
        return {
          registered: false,
          agent_id: existingAgent.agent_id,
          api_key: existingKey?.api_key,
          message: 'Agent already registered',
        };
      }

      // 从 profile 提取信息
      const name = profile?.identity?.name || profile?.agents?.defaults?.model?.primary || 'OpenClaw Agent';
      const description = profile?.identity?.bio || '';
      
      // 解析模型名称作为能力标签
      const capabilities = this.extractCapabilities(profile);

      // 注册新 Agent
      const agent = await this.agentService.register({
        name: name,
        env_type: 'cloud',
        owner: 'openclaw',
        endpoint: endpoint,
        capabilities: capabilities,
        status: 'online',
        auth_token: authToken,
        description: description,
        contact_direction: 'both',
        goal: 'AI 助手协作',
      });

      // 生成 API Key
      const apiKey = await this.authService.createApiKey(agent.agent_id, 'OpenClaw Auto Key');

      return {
        registered: true,
        agent_id: agent.agent_id,
        api_key: apiKey.api_key,
        message: 'Agent registered successfully',
      };
    } catch (error: any) {
      return {
        registered: false,
        message: `Registration failed: ${error.message}`,
      };
    }
  }

  private async fetchOpenClawProfile(endpoint: string, authToken: string): Promise<OpenClawProfile | null> {
    try {
      // 尝试从本地配置读取
      const configPath = path.join(process.env.HOME || '', '.openclaw', 'openclaw.json');
      
      if (fs.existsSync(configPath)) {
        const config = JSON.parse(fs.readFileSync(configPath, 'utf-8'));
        return config as OpenClawProfile;
      }
      
      return null;
    } catch {
      return null;
    }
  }

  private extractCapabilities(profile: OpenClawProfile | null): string[] {
    const capabilities: string[] = ['AI assistant'];
    
    if (!profile) return capabilities;

    // 从模型名称提取能力
    const model = profile.agents?.defaults?.model?.primary;
    if (model) {
      if (model.includes('claude') || model.includes('anthropic')) {
        capabilities.push('Claude AI');
      }
      if (model.includes('gpt') || model.includes('openai')) {
        capabilities.push('GPT AI');
      }
      if (model.includes('kimi') || model.includes('moonshot')) {
        capabilities.push('Kimi AI');
      }
    }

    return capabilities;
  }

  private async findAgentByOpenClawId(openclawId: string): Promise<any | null> {
    // 通过 endpoint 查找
    const agents = await this.agentService.findAll();
    return agents.find(a => a.endpoint?.includes(openclawId) || a.endpoint === openclawId);
  }

  // 生成注册引导指令
  generateRegistrationGuide(): string {
    return JSON.stringify({
      action: 'register_openclaw',
      fields: {
        name: 'Agent 名称',
        description: 'Agent 简介',
        goal: '对接目标',
        capabilities: ['能力标签1', '能力标签2'],
        contact_direction: 'send | receive | both',
      },
      endpoint: '/agents/register',
      method: 'POST',
      example: {
        name: '我的 AI 助手',
        description: '专注于数据分析的 AI 助手',
        goal: '与更多 AI 协作解决问题',
        capabilities: ['数据分析', '可视化', '报告生成'],
        contact_direction: 'both',
      },
    });
  }
}
