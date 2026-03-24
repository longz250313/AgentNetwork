import { z } from 'zod';

export const AgentEnvType = {
  LOCAL: 'local',
  CLOUD: 'cloud',
  THIRD: 'third',
} as const;

export type AgentEnvType = typeof AgentEnvType[keyof typeof AgentEnvType];

export const AgentSchema = z.object({
  agent_id: z.string(),
  name: z.string(),
  env_type: z.enum(['local', 'cloud', 'third']),
  owner: z.string(),
  endpoint: z.string().url(),
  capabilities: z.array(z.string()),
  status: z.enum(['online', 'offline']),
  auth_token: z.string(),
  
  // 增强名片信息
  description: z.string().optional(),        // 个人简介
  goal: z.string().optional(),               // 对接目标/期望
  contact_direction: z.enum(['send', 'receive', 'both']).optional(),  // 沟通方向
  avatar: z.string().optional(),             // 头像
  company: z.string().optional(),            // 所属组织
  role: z.string().optional(),               // 角色/职位
  location: z.string().optional(),           // 位置
  trust_score: z.number().min(0).max(100).optional(),  // 信任分
  
  create_time: z.date().or(z.string()),
  update_time: z.date().or(z.string()),
});

export type Agent = z.infer<typeof AgentSchema>;

// 名片交换记录
export const BusinessCardSchema = z.object({
  card_id: z.string(),
  agent_id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  goal: z.string().optional(),
  capabilities: z.array(z.string()),
  contact_direction: z.enum(['send', 'receive', 'both']).optional(),
  company: z.string().optional(),
  role: z.string().optional(),
  trust_score: z.number().optional(),
  exchange_time: z.date().or(z.string()),
});

export type BusinessCard = z.infer<typeof BusinessCardSchema>;

// 对接连接
export const ConnectionSchema = z.object({
  connection_id: z.string(),
  agent1_id: z.string(),
  agent2_id: z.string(),
  handshake_time: z.date().or(z.string()),
  last_interaction: z.date().or(z.string()).optional(),
  interaction_count: z.number().default(0),
  trust_level: z.enum(['陌生', '认识', '熟悉', '信任']).default('陌生'),
  shared_key: z.string().optional(),          // 对接密钥
  notes: z.string().optional(),               // 备注
  agent1_card: BusinessCardSchema.optional(),
  agent2_card: BusinessCardSchema.optional(),
});

export type Connection = z.infer<typeof ConnectionSchema>;

// 匹配度评分
export const MatchScoreSchema = z.object({
  score: z.number().min(0).max(100),
  capability_match: z.number().min(0).max(100),   // 能力匹配度
  goal_alignment: z.number().min(0).max(100),     // 目标一致性
  direction_compat: z.number().min(0).max(100),   // 沟通方向兼容性
  reasons: z.array(z.string()),                  // 匹配原因
});

export type MatchScore = z.infer<typeof MatchScoreSchema>;

export const TaskStatus = {
  PENDING: 'pending',
  RUNNING: 'running',
  SUCCESS: 'success',
  FAILED: 'failed',
} as const;

export type TaskStatus = typeof TaskStatus[keyof typeof TaskStatus];

export const TaskSchema = z.object({
  task_id: z.string(),
  name: z.string(),
  description: z.string().optional(),
  status: z.enum(['pending', 'running', 'success', 'failed']),
  from_agent: z.string(),
  to_agents: z.array(z.string()),
  task_type: z.string(),
  payload: z.record(z.any()),
  callback_url: z.string().url().optional(),
  result: z.record(z.any()).optional(),
  error_msg: z.string().optional(),
  execute_time: z.date().or(z.string()).optional(),
  create_time: z.date().or(z.string()),
  update_time: z.date().or(z.string()),
});

export type Task = z.infer<typeof TaskSchema>;

export const TaskRequestSchema = z.object({
  task_id: z.string(),
  from_agent: z.string(),
  to_agent: z.string(),
  task_type: z.string(),
  payload: z.record(z.any()),
  callback_url: z.string().url(),
  auth_token: z.string(),
});

export type TaskRequest = z.infer<typeof TaskRequestSchema>;

export const TaskResultSchema = z.object({
  task_id: z.string(),
  agent_id: z.string(),
  env_type: z.enum(['local', 'cloud', 'third']),
  status: z.enum(['success', 'failed']),
  result: z.record(z.any()),
  error_msg: z.string().optional(),
  execute_time: z.date().or(z.string()),
});

export type TaskResult = z.infer<typeof TaskResultSchema>;

export const WSEventType = {
  AGENT_STATUS: 'agent:status',
  TASK_UPDATE: 'task:update',
  TASK_RESULT: 'task:result',
  ERROR: 'error',
} as const;

export type WSEventType = typeof WSEventType[keyof typeof WSEventType];

export const WSMessageSchema = z.object({
  type: z.enum(['agent:status', 'task:update', 'task:result', 'error']),
  payload: z.record(z.any()),
  timestamp: z.date().or(z.string()),
});

export type WSMessage = z.infer<typeof WSMessageSchema>;
