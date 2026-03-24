import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import * as crypto from 'crypto';
import { AgentKeyEntity, ApiLogEntity } from './auth.entity';
import { AgentService } from '../agent/agent.service';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(AgentKeyEntity)
    private keyRepo: Repository<AgentKeyEntity>,
    @InjectRepository(ApiLogEntity)
    private logRepo: Repository<ApiLogEntity>,
    private agentService: AgentService,
  ) {}

  async createApiKey(agentId: string, keyName: string, expireDays?: number): Promise<AgentKeyEntity> {
    const apiKey = `ank_${uuidv4().replace(/-/g, '')}${crypto.randomBytes(16).toString('hex')}`;
    
    const key = this.keyRepo.create({
      key_id: `key_${uuidv4().slice(0, 8)}`,
      agent_id: agentId,
      key_name: keyName,
      api_key: apiKey,
      status: 'active',
      request_count: 0,
      expire_time: expireDays ? new Date(Date.now() + expireDays * 24 * 60 * 60 * 1000) : null,
      create_time: new Date(),
      update_time: new Date(),
    });

    return this.keyRepo.save(key);
  }

  async verifyApiKey(apiKey: string): Promise<{ valid: boolean; agentId?: string; keyId?: string }> {
    const key = await this.keyRepo.findOne({ where: { api_key: apiKey, status: 'active' } });
    
    if (!key) {
      return { valid: false };
    }

    // 检查是否过期
    if (key.expire_time && new Date() > key.expire_time) {
      return { valid: false };
    }

    // 更新使用次数
    await this.keyRepo.update(key.key_id, {
      request_count: key.request_count + 1,
      last_used: new Date(),
    });

    return { valid: true, agentId: key.agent_id, keyId: key.key_id };
  }

  async getAgentKeys(agentId: string): Promise<AgentKeyEntity[]> {
    return this.keyRepo.find({ where: { agent_id: agentId } });
  }

  async revokeKey(keyId: string): Promise<void> {
    await this.keyRepo.update(keyId, { status: 'revoked' });
  }

  generateSignature(payload: string, secret: string, timestamp: number): string {
    const data = `${timestamp}.${payload}`;
    return crypto.createHmac('sha256', secret).update(data).digest('hex');
  }

  verifySignature(payload: string, secret: string, timestamp: number, signature: string): boolean {
    const expected = this.generateSignature(payload, secret, timestamp);
    return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
  }

  async logRequest(data: {
    agent_id: string;
    endpoint: string;
    method: string;
    status_code: number;
    request_body?: Record<string, any>;
    response_body?: Record<string, any>;
    ip_address?: string;
    user_agent?: string;
    signature?: string;
    duration_ms: number;
  }): Promise<void> {
    const log = this.logRepo.create({
      log_id: `log_${uuidv4().slice(0, 8)}`,
      ...data,
      create_time: new Date(),
    });
    await this.logRepo.save(log);
  }

  async getAgentLogs(agentId: string, limit: number = 50): Promise<ApiLogEntity[]> {
    return this.logRepo.find({
      where: { agent_id: agentId },
      order: { create_time: 'DESC' },
      take: limit,
    });
  }

  async getConnectionStats(agentId: string): Promise<any> {
    const keys = await this.keyRepo.find({ where: { agent_id: agentId } });
    const totalRequests = keys.reduce((sum, key) => sum + key.request_count, 0);
    const activeKeys = keys.filter(k => k.status === 'active').length;
    const recentLogs = await this.logRepo.find({
      where: { agent_id: agentId },
      order: { create_time: 'DESC' },
      take: 100,
    });

    const statusCounts: Record<number, number> = {};
    recentLogs.forEach(log => {
      const status = Math.floor(log.status_code / 100) * 100;
      statusCounts[status] = (statusCounts[status] || 0) + 1;
    });

    return {
      total_requests: totalRequests,
      active_keys: activeKeys,
      recent_logs: recentLogs.length,
      status_distribution: statusCounts,
    };
  }
}
