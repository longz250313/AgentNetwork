import { Injectable, Inject, forwardRef } from '@nestjs/common';
import { Server } from 'socket.io';
import type { Agent, TaskRequest } from '@agent-network/protocol';
import { AgentService } from '../agent/agent.service';
import { MessageEventService } from '../message-event/message-event.service';

interface RouteInfo {
  agent: Agent;
  trust_score: number;
  is_direct: boolean;
  interaction_count: number;
  latency_estimate: number;
}

@Injectable()
export class GatewayService {
  private server: Server;
  private routeCache: Map<string, RouteInfo[]> = new Map();
  private readonly CACHE_TTL = 60000; // 1 minute

  constructor(
    @Inject(forwardRef(() => AgentService))
    private agentService: AgentService,
    private messageEventService: MessageEventService,
  ) {}

  setServer(server: Server) {
    this.server = server;
  }

  broadcast(event: string, payload: any): void {
    if (this.server) {
      this.server.emit(event, {
        type: event,
        payload,
        timestamp: new Date(),
      });
    }
  }

  async findOptimalRoute(fromAgentId: string, toAgentId: string): Promise<RouteInfo[]> {
    const cacheKey = `${fromAgentId}->${toAgentId}`;
    const cached = this.routeCache.get(cacheKey);
    
    if (cached && cached.length > 0) {
      return cached;
    }

    const toAgent = await this.agentService.findById(toAgentId);
    if (!toAgent) {
      return [];
    }

    const routes: RouteInfo[] = [];

    // 1. 直接连接（最高优先级）
    const directRoute: RouteInfo = {
      agent: toAgent,
      trust_score: toAgent.trust_score || 50,
      is_direct: true,
      interaction_count: 1,
      latency_estimate: this.estimateLatency(toAgent),
    };
    routes.push(directRoute);

    // 2. 通过共同连接的 Agents 路由
    const allAgents = await this.agentService.findAll();
    const connectedAgents = allAgents.filter(a => 
      a.agent_id !== fromAgentId && 
      a.agent_id !== toAgentId &&
      a.status === 'online'
    );

    for (const agent of connectedAgents) {
      const route: RouteInfo = {
        agent,
        trust_score: (agent.trust_score || 50) * 0.8, // 间接连接信任度降低
        is_direct: false,
        interaction_count: 0,
        latency_estimate: this.estimateLatency(agent) + directRoute.latency_estimate,
      };
      routes.push(route);
    }

    // 按信任度和延迟排序
    routes.sort((a, b) => {
      const scoreA = a.trust_score * (1 - a.latency_estimate / 1000);
      const scoreB = b.trust_score * (1 - b.latency_estimate / 1000);
      return scoreB - scoreA;
    });

    // 缓存结果
    this.routeCache.set(cacheKey, routes);
    
    // 清理过期缓存
    setTimeout(() => {
      this.routeCache.delete(cacheKey);
    }, this.CACHE_TTL);

    return routes;
  }

  private estimateLatency(agent: Agent): number {
    if (agent.env_type === 'local') {
      return 10; // 本地延迟低
    } else if (agent.env_type === 'cloud') {
      return 100 + Math.random() * 50; // 云端延迟
    }
    return 200; // 第三方延迟较高
  }

  async smartRouteMessage(
    fromAgentId: string, 
    toAgentId: string, 
    message: string
  ): Promise<{ success: boolean; route: string; response?: any; error?: string }> {
    const routes = await this.findOptimalRoute(fromAgentId, toAgentId);
    
    if (routes.length === 0) {
      return { success: false, route: 'none', error: 'No route available' };
    }

    const primaryRoute = routes[0];
    
    try {
      let response: any;
      
      if (primaryRoute.is_direct) {
        // 直接发送
        response = await this.forwardMessage(fromAgentId, toAgentId, message);
      } else {
        // 通过中间 Agent 路由
        response = await this.forwardViaAgent(fromAgentId, primaryRoute.agent.agent_id, toAgentId, message);
      }

      return {
        success: true,
        route: primaryRoute.is_direct ? 'direct' : `via ${primaryRoute.agent.name}`,
        response,
      };
    } catch (error: any) {
      // 如果主路由失败，尝试备用路由
      for (let i = 1; i < routes.length; i++) {
        const fallbackRoute = routes[i];
        try {
          const response = await this.forwardViaAgent(
            fromAgentId, 
            fallbackRoute.agent.agent_id, 
            toAgentId, 
            message
          );
          return {
            success: true,
            route: `fallback via ${fallbackRoute.agent.name}`,
            response,
          };
        } catch {
          continue;
        }
      }
      
      return { 
        success: false, 
        route: 'all_failed', 
        error: error.message 
      };
    }
  }

  private async forwardViaAgent(
    fromAgentId: string, 
    viaAgentId: string, 
    toAgentId: string, 
    message: string
  ): Promise<any> {
    const viaAgent = await this.agentService.findById(viaAgentId);
    const toAgent = await this.agentService.findById(toAgentId);
    
    if (!viaAgent || !toAgent) {
      throw new Error('Agent not found');
    }

    // 构建中转消息
    const relayedMessage = {
      type: 'relay',
      from: fromAgentId,
      to: toAgentId,
      original_message: message,
      via: viaAgentId,
      timestamp: new Date().toISOString(),
    };

    return this.forwardMessage(viaAgentId, toAgentId, JSON.stringify(relayedMessage));
  }

  async getRouteInfo(fromAgentId: string, toAgentId: string): Promise<any> {
    const routes = await this.findOptimalRoute(fromAgentId, toAgentId);
    return {
      from: fromAgentId,
      to: toAgentId,
      routes: routes.map(r => ({
        agent_id: r.agent.agent_id,
        agent_name: r.agent.name,
        is_direct: r.is_direct,
        trust_score: r.trust_score,
        latency_estimate_ms: r.latency_estimate,
        recommended: r === routes[0],
      })),
    };
  }

  async sendToAgent(agent: Agent, request: TaskRequest): Promise<Record<string, any>> {
    if (agent.env_type === 'local') {
      return this.sendToLocalAgent(agent, request);
    } else if (agent.env_type === 'cloud') {
      return this.sendToCloudAgent(agent, request);
    } else {
      return this.sendToThirdPartyAgent(agent, request);
    }
  }

  private async sendToLocalAgent(agent: Agent, request: TaskRequest): Promise<Record<string, any>> {
    return new Promise((resolve) => {
      setTimeout(() => {
        resolve({
          message: 'Local agent executed task',
          task_id: request.task_id,
          agent_id: agent.agent_id,
        });
      }, 1000);
    });
  }

  private async sendToCloudAgent(agent: Agent, request: TaskRequest): Promise<Record<string, any>> {
    const response = await fetch(agent.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${agent.auth_token}`,
      },
      body: JSON.stringify(request),
    });
    return response.json();
  }

  private async sendToThirdPartyAgent(agent: Agent, request: TaskRequest): Promise<Record<string, any>> {
    const response = await fetch(agent.endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Auth-Token': agent.auth_token,
      },
      body: JSON.stringify(request),
    });
    return response.json();
  }

  async forwardMessage(fromAgentId: string, toAgentId: string, message: string): Promise<Record<string, any>> {
    const toAgent = await this.agentService.findById(toAgentId);
    if (!toAgent) {
      await this.messageEventService.create({
        type: 'message',
        from_agent: fromAgentId,
        to_agent: toAgentId,
        content: message,
        status: 'failed',
        metadata: { error: 'Target agent not found' },
      });
      return { success: false, error: 'Target agent not found' };
    }

    let response: any;
    if (toAgent.endpoint.startsWith('ws://') || toAgent.endpoint.startsWith('wss://')) {
      response = await this.sendToWebSocketAgent(toAgent, fromAgentId, message);
    } else if (toAgent.endpoint.startsWith('http://') || toAgent.endpoint.startsWith('https://')) {
      response = await this.sendToHttpAgent(toAgent, fromAgentId, message);
    } else {
      response = { success: false, error: 'Unsupported agent type' };
    }

    await this.messageEventService.create({
      type: 'message',
      from_agent: fromAgentId,
      to_agent: toAgentId,
      content: message,
      status: response.success ? 'delivered' : 'failed',
      metadata: { response },
    });

    return response;
  }

  private async sendToHttpAgent(agent: Agent, fromAgentId: string, message: string): Promise<Record<string, any>> {
    try {
      const endpoint = agent.endpoint.endsWith('/') 
        ? agent.endpoint.slice(0, -1) 
        : agent.endpoint;
      
      const apiUrl = `${endpoint}/v1/chat/completions`;
      
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${agent.auth_token}`,
        },
        body: JSON.stringify({
          model: 'main',
          messages: [
            { role: 'system', content: `You are ${agent.name}. Respond to the message.` },
            { role: 'user', content: message }
          ],
        }),
      });
      
      const text = await response.text();
      try {
        const json = JSON.parse(text);
        if (json.choices && json.choices[0]) {
          return { success: true, response: json.choices[0].message.content };
        }
        return { success: true, response: json };
      } catch {
        return { success: true, response: text };
      }
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  private async sendToWebSocketAgent(agent: Agent, fromAgentId: string, message: string): Promise<Record<string, any>> {
    return new Promise((resolve) => {
      const WebSocket = require('ws');
      let ws: any;
      try {
        ws = new WebSocket(agent.endpoint, {
          headers: {
            'Authorization': `Bearer ${agent.auth_token}`,
          },
        });

        let responseData: any = null;

        ws.on('open', () => {
          console.log(`[WebSocket] Connected to ${agent.name}`);
          ws.send(JSON.stringify({
            type: 'message',
            from: fromAgentId,
            text: message,
          }));
        });

        ws.on('message', (data: Buffer) => {
          console.log(`[WebSocket] Received from ${agent.name}:`, data.toString().slice(0, 200));
          try {
            responseData = JSON.parse(data.toString());
          } catch {
            responseData = data.toString();
          }
        });

        ws.on('close', () => {
          if (responseData) {
            resolve({ success: true, response: responseData });
          } else {
            resolve({ success: true, delivered: true });
          }
        });

        ws.on('error', (err: Error) => {
          console.error(`[WebSocket] Error:`, err.message);
          resolve({ success: false, error: err.message });
        });

        setTimeout(() => {
          ws.close();
          resolve({ success: true, delivered: true });
        }, 30000);
      } catch (err: any) {
        console.error(`[WebSocket] Exception:`, err.message);
        resolve({ success: false, error: err.message });
      }
    });
  }
}
