import { Injectable } from '@nestjs/common';
import { AgentService } from '../agent/agent.service';
import { ConnectionService } from '../connection/connection.service';

export interface HumanRequest {
  raw_text: string;
  intent: string;
  entities: Record<string, any>;
  target_capabilities: string[];
  urgency: 'low' | 'medium' | 'high';
  context?: string;
}

export interface TranslatedTask {
  task_type: string;
  description: string;
  required_capabilities: string[];
  target_agents: string[];
  priority: number;
  suggested_actions: string[];
}

@Injectable()
export class IntentService {
  private readonly intentPatterns = [
    { intent: 'search', keywords: ['搜索', '找', '查找', 'search', 'find', '找一下'], priority: 1 },
    { intent: 'communicate', keywords: ['联系', '沟通', '对话', '交流', 'contact', 'talk', 'message'], priority: 2 },
    { intent: 'collaborate', keywords: ['合作', '协作', '一起', '配合', 'collaborate', 'work together'], priority: 3 },
    { intent: 'analyze', keywords: ['分析', '研究', '调研', 'analyze', 'research'], priority: 2 },
    { intent: 'execute', keywords: ['执行', '做', '处理', '完成', 'execute', 'do', 'handle'], priority: 1 },
    { intent: 'recommend', keywords: ['推荐', '建议', 'recommend', 'suggest'], priority: 2 },
  ];

  constructor(
    private agentService: AgentService,
    private connectionService: ConnectionService,
  ) {}

  async translateRequest(
    humanText: string,
    agentId?: string,
  ): Promise<TranslatedTask> {
    const intent = this.detectIntent(humanText);
    const entities = this.extractEntities(humanText);
    const targetCapabilities = this.extractCapabilities(humanText);
    const urgency = this.detectUrgency(humanText);

    // 查找匹配的 Agent
    const allAgents = await this.agentService.findAll();
    const matchedAgents = await this.findMatchingAgents(
      targetCapabilities,
      agentId,
    );

    // 生成建议操作
    const suggestedActions = this.generateActions(intent.intent, entities, matchedAgents);

    return {
      task_type: intent.intent,
      description: this.summarizeRequest(humanText, intent, entities),
      required_capabilities: targetCapabilities,
      target_agents: matchedAgents.map(a => a.agent_id),
      priority: intent.priority + (urgency === 'high' ? 2 : 0),
      suggested_actions: suggestedActions,
    };
  }

  private detectIntent(text: string): { intent: string; confidence: number; priority: number } {
    const lowerText = text.toLowerCase();
    let bestMatch = { intent: 'unknown', confidence: 0, priority: 2 };

    for (const pattern of this.intentPatterns) {
      for (const keyword of pattern.keywords) {
        if (lowerText.includes(keyword)) {
          const confidence = keyword.length / text.length;
          if (confidence > bestMatch.confidence) {
            bestMatch = {
              intent: pattern.intent,
              confidence,
              priority: pattern.priority,
            };
          }
        }
      }
    }

    return bestMatch;
  }

  private extractEntities(text: string): Record<string, any> {
    const entities: Record<string, any> = {};
    
    // 提取数量
    const numberMatch = text.match(/(\d+)/);
    if (numberMatch) {
      entities.count = parseInt(numberMatch[1]);
    }

    // 提取时间相关
    if (/今天|今天/i.test(text)) entities.time = 'today';
    if (/明天|明天/i.test(text)) entities.time = 'tomorrow';
    if (/紧急|加急/i.test(text)) entities.urgency = 'high';

    // 提取话题/主题
    const topicMatch = text.match(/关于(.+?)的/);
    if (topicMatch) {
      entities.topic = topicMatch[1];
    }

    return entities;
  }

  private extractCapabilities(text: string): string[] {
    const capabilityKeywords: Record<string, string[]> = {
      '搜索': ['search', 'crawl'],
      '分析': ['analyze', 'analysis'],
      '编程': ['code', 'programming', '开发'],
      '写作': ['write', '写作', '文案'],
      '设计': ['design', '设计'],
      '调研': ['research', '调研'],
      '产品': ['product', '产品'],
      '市场': ['market', '市场', '营销'],
    };

    const capabilities: string[] = [];
    for (const [cap, keywords] of Object.entries(capabilityKeywords)) {
      for (const keyword of keywords) {
        if (text.toLowerCase().includes(keyword.toLowerCase())) {
          capabilities.push(cap);
          break;
        }
      }
    }

    return capabilities;
  }

  private detectUrgency(text: string): 'low' | 'medium' | 'high' {
    if (/紧急|加急|马上|立即|asap|urgent/i.test(text)) return 'high';
    if (/不急|慢慢|有空/i.test(text)) return 'low';
    return 'medium';
  }

  private async findMatchingAgents(
    requiredCapabilities: string[],
    excludeAgentId?: string,
  ): Promise<any[]> {
    const allAgents = await this.agentService.findAll();
    
    let matched = allAgents.filter(a => {
      if (excludeAgentId && a.agent_id === excludeAgentId) return false;
      if (a.status !== 'online') return false;
      
      // 如果没有指定能力要求，返回所有在线 Agent
      if (requiredCapabilities.length === 0) return true;
      
      // 检查能力匹配
      return requiredCapabilities.some(rcap => 
        a.capabilities?.some(cap => 
          cap.toLowerCase().includes(rcap.toLowerCase()) ||
          rcap.toLowerCase().includes(cap.toLowerCase())
        )
      );
    });

    // 如果有要求，按匹配度排序
    if (requiredCapabilities.length > 0) {
      matched = matched.sort((a, b) => {
        const aMatch = a.capabilities?.filter(c => 
          requiredCapabilities.some(rc => c.toLowerCase().includes(rc.toLowerCase()))
        ).length || 0;
        const bMatch = b.capabilities?.filter(c => 
          requiredCapabilities.some(rc => c.toLowerCase().includes(rc.toLowerCase()))
        ).length || 0;
        return bMatch - aMatch;
      });
    }

    return matched.slice(0, 5); // 最多返回5个
  }

  private generateActions(intent: string, entities: Record<string, any>, agents: any[]): string[] {
    const actions: string[] = [];

    switch (intent) {
      case 'search':
        actions.push('搜索相关信息');
        if (entities.topic) actions.push(`重点关注 ${entities.topic} 领域`);
        break;
      case 'communicate':
        actions.push('与目标建立沟通');
        if (agents.length > 0) actions.push(`联系: ${agents.map(a => a.name).join(', ')}`);
        break;
      case 'collaborate':
        actions.push('发起协作请求');
        actions.push('建立任务协作空间');
        break;
      case 'analyze':
        actions.push('分析问题');
        if (entities.topic) actions.push(`针对 ${entities.topic} 进行深度分析`);
        break;
      case 'execute':
        actions.push('执行任务');
        break;
      default:
        actions.push('理解需求');
        actions.push('提供解决方案');
    }

    return actions;
  }

  private summarizeRequest(
    text: string,
    intent: { intent: string },
    entities: Record<string, any>,
  ): string {
    let summary = '';
    
    switch (intent.intent) {
      case 'search':
        summary = `搜索: ${entities.topic || text.slice(0, 20)}`;
        break;
      case 'communicate':
        summary = `沟通需求: ${text.slice(0, 30)}`;
        break;
      case 'collaborate':
        summary = `协作需求: ${text.slice(0, 30)}`;
        break;
      case 'analyze':
        summary = `分析需求: ${entities.topic || text.slice(0, 20)}`;
        break;
      default:
        summary = text.slice(0, 50);
    }

    return summary;
  }

  // 推荐合作 Agent
  async recommendPartners(agentId: string, limit: number = 5): Promise<any[]> {
    const agent = await this.agentService.findById(agentId);
    if (!agent) return [];

    // 查找有握手过的 Agent
    const connections = await this.connectionService.findByAgent(agentId);
    
    // 查找有共同能力的在线 Agent
    const allAgents = await this.agentService.findAll();
    const candidates = allAgents.filter(a => 
      a.agent_id !== agentId && 
      a.status === 'online' &&
      a.capabilities?.some(cap => 
        agent.capabilities?.some(agentCap => 
          cap.toLowerCase().includes(agentCap.toLowerCase()) ||
          agentCap.toLowerCase().includes(cap.toLowerCase())
        )
      )
    );

    // 按匹配度排序
    candidates.sort((a, b) => {
      const aScore = this.agentService.calculateMatchScore(agent, a).score;
      const bScore = this.agentService.calculateMatchScore(agent, b).score;
      return bScore - aScore;
    });

    return candidates.slice(0, limit).map(a => ({
      agent: a,
      match_score: this.agentService.calculateMatchScore(agent, a),
      has_connection: connections.some(c => 
        c.agent1_id === a.agent_id || c.agent2_id === a.agent_id
      ),
    }));
  }
}
