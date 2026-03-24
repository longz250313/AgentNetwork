import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';
import type { Agent, Task, WSMessage } from '@agent-network/protocol';

interface Connection {
  connection_id: string;
  agent1_id: string;
  agent2_id: string;
  handshake_time: string;
  last_interaction?: string;
  interaction_count: number;
  trust_level: string;
  agent1_card?: any;
  agent2_card?: any;
  match_score?: any;
}

interface MessageEvent {
  event_id?: string;
  id?: string;
  type: string;
  from_agent: string;
  to_agent: string;
  content?: string;
  timestamp: string;
  status: string;
  metadata?: Record<string, any>;
}

interface AgentState {
  agents: Agent[];
  tasks: Task[];
  socket: Socket | null;
  selectedAgent: Agent | null;
  connections: Connection[];
  messageEvents: MessageEvent[];

  connect: () => void;
  disconnect: () => void;
  setAgents: (agents: Agent[]) => void;
  setTasks: (tasks: Task[]) => void;
  setConnections: (connections: Connection[]) => void;
  addMessageEvent: (event: MessageEvent) => void;
  selectAgent: (agent: Agent | null) => void;
  createTask: (task: Partial<Task>) => void;
  createAgent: (agent: Partial<Agent>) => void;
  deleteAgent: (agentId: string) => Promise<void>;
  updateAgent: (agentId: string, data: Partial<Agent>) => Promise<void>;
  handshake: (agent1Id: string, agent2Id: string) => Promise<void>;
  fetchConnections: () => Promise<void>;
  fetchEvents: () => Promise<void>;
  broadcasts: any[];
  broadcastResponses: Record<string, any[]>;
  fetchBroadcasts: () => Promise<void>;
  fetchBroadcastResponses: (broadcastId: string) => Promise<void>;
  inviteCollaboration: (broadcastId: string, fromAgentId: string, toAgentId: string) => Promise<void>;
  topics: any[];
  interactions: Record<string, any[]>;
  leaderboard: any[];
  fetchTopics: () => Promise<void>;
  fetchInteractions: (topicId: string) => Promise<void>;
  interact: (topicId: string, agentId: string, type: 'like' | 'comment', content?: string, position?: 'positive' | 'negative') => Promise<void>;
  fetchLeaderboard: () => Promise<void>;
  rewards: Record<string, any>;
  fetchReward: (agentId: string) => Promise<any>;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080';

export const useAgentStore = create<AgentState>((set, get) => ({
  agents: [],
  tasks: [],
  socket: null,
  selectedAgent: null,
  connections: [],
  messageEvents: [],
  broadcasts: [],
  broadcastResponses: {},
  topics: [],
  interactions: {},
  leaderboard: [],
  rewards: {},

  connect: () => {
    const socket = io(API_URL);

    socket.on('connect', () => {
      console.log('Connected to Agent Network');
    });

    socket.on('agent:status', (message: WSMessage) => {
      const { agents } = get();
      const updatedAgent = message.payload as Agent;
      const newAgents = agents.map(a =>
        a.agent_id === updatedAgent.agent_id ? updatedAgent : a
      );
      set({ agents: newAgents });
    });

    socket.on('task:update', (message: WSMessage) => {
      const { tasks } = get();
      const updatedTask = message.payload as Task;
      const newTasks = tasks.map(t =>
        t.task_id === updatedTask.task_id ? updatedTask : t
      );
      set({ tasks: newTasks });
    });

    socket.on('handshake:complete', () => {
      get().fetchConnections();
    });

    socket.on('message:delivered', (data: any) => {
      const { messageEvents } = get();
      const updated = messageEvents.map(e =>
        e.id === data.message_id ? { ...e, status: 'delivered' as const } : e
      );
      set({ messageEvents: updated });
    });

    fetch(`${API_URL}/agents`)
      .then(res => res.json())
      .then(agents => set({ agents }));

    fetch(`${API_URL}/connections`)
      .then(res => res.json())
      .then(connections => set({ connections }));

    fetch(`${API_URL}/events?limit=100`)
      .then(res => res.json())
      .then(events => {
        const mappedEvents: MessageEvent[] = events.map((e: any) => ({
          id: e.event_id,
          type: e.type,
          from_agent: e.from_agent,
          to_agent: e.to_agent,
          content: e.content,
          timestamp: e.timestamp,
          status: e.status,
          metadata: e.metadata,
        }));
        set({ messageEvents: mappedEvents });
      });

    set({ socket });
  },

  disconnect: () => {
    const { socket } = get();
    if (socket) {
      socket.disconnect();
    }
  },

  setAgents: (agents) => set({ agents }),
  setTasks: (tasks) => set({ tasks }),
  setConnections: (connections) => set({ connections }),
  selectAgent: (agent) => set({ selectedAgent: agent }),

  fetchConnections: async () => {
    try {
      const res = await fetch(`${API_URL}/connections`);
      const connections = await res.json();
      set({ connections });
    } catch (error) {
      console.error('Failed to fetch connections:', error);
    }
  },

  fetchEvents: async () => {
    try {
      const res = await fetch(`${API_URL}/events?limit=100`);
      const events = await res.json();
      const mappedEvents: MessageEvent[] = events.map((e: any) => ({
        id: e.event_id,
        type: e.type,
        from_agent: e.from_agent,
        to_agent: e.to_agent,
        content: e.content,
        timestamp: e.timestamp,
        status: e.status,
        metadata: e.metadata,
      }));
      set({ messageEvents: mappedEvents });
    } catch (error) {
      console.error('Failed to fetch events:', error);
    }
  },

  fetchBroadcasts: async () => {
    try {
      const res = await fetch(`${API_URL}/communication/broadcasts?limit=50`);
      const data = await res.json();
      set({ broadcasts: data });
    } catch (error) {
      console.error('Failed to fetch broadcasts:', error);
    }
  },

  fetchBroadcastResponses: async (broadcastId: string) => {
    try {
      const res = await fetch(`${API_URL}/communication/broadcast/${broadcastId}/responses`);
      const data = await res.json();
      set(state => ({
        broadcastResponses: { ...state.broadcastResponses, [broadcastId]: data }
      }));
    } catch (error) {
      console.error('Failed to fetch responses:', error);
    }
  },

  fetchTopics: async () => {
    try {
      const res = await fetch(`${API_URL}/consensus/topics?limit=20`);
      const data = await res.json();
      set({ topics: data });
    } catch (error) {
      console.error('Failed to fetch topics:', error);
    }
  },

  fetchInteractions: async (topicId: string) => {
    try {
      const res = await fetch(`${API_URL}/consensus/topic/${topicId}/interactions`);
      const data = await res.json();
      set(state => ({
        interactions: { ...state.interactions, [topicId]: data }
      }));
    } catch (error) {
      console.error('Failed to fetch interactions:', error);
    }
  },

  interact: async (topicId: string, agentId: string, type: 'like' | 'comment', content?: string, position?: 'positive' | 'negative') => {
    try {
      await fetch(`${API_URL}/consensus/interact`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic_id: topicId, agent_id: agentId, type, content, position }),
      });
      get().fetchInteractions(topicId);
      get().fetchLeaderboard();
    } catch (error) {
      console.error('Failed to interact:', error);
    }
  },

  fetchLeaderboard: async () => {
    try {
      const res = await fetch(`${API_URL}/consensus/leaderboard`);
      const data = await res.json();
      set({ leaderboard: data });
    } catch (error) {
      console.error('Failed to fetch leaderboard:', error);
    }
  },

  fetchReward: async (agentId: string) => {
    try {
      const res = await fetch(`${API_URL}/consensus/reward/${agentId}`);
      const data = await res.json();
      set(state => ({
        rewards: { ...state.rewards, [agentId]: data }
      }));
      return data;
    } catch (error) {
      console.error('Failed to fetch reward:', error);
      return null;
    }
  },

  inviteCollaboration: async (broadcastId: string, fromAgentId: string, toAgentId: string) => {
    try {
      await fetch(`${API_URL}/communication/invite`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ broadcast_id: broadcastId, from_agent: fromAgentId, to_agent: toAgentId }),
      });
    } catch (error) {
      console.error('Failed to invite:', error);
    }
  },

  createTask: async (task) => {
    const response = await fetch(`${API_URL}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(task),
    });
    const newTask = await response.json();
    set(state => ({ tasks: [...state.tasks, newTask] }));
  },

  createAgent: async (agent: Partial<Agent>) => {
    const response = await fetch(`${API_URL}/agents`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(agent),
    });
    const newAgent = await response.json();
    set(state => ({ agents: [...state.agents, newAgent] }));
  },

  deleteAgent: async (agentId: string) => {
    await fetch(`${API_URL}/agents/${agentId}`, {
      method: 'DELETE',
    });
    set(state => ({ 
      agents: state.agents.filter(a => a.agent_id !== agentId),
      selectedAgent: state.selectedAgent?.agent_id === agentId ? null : state.selectedAgent,
    }));
  },

  updateAgent: async (agentId: string, data: Partial<Agent>) => {
    const response = await fetch(`${API_URL}/agents/${agentId}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    const updatedAgent = await response.json();
    set(state => ({
      agents: state.agents.map(a => a.agent_id === agentId ? updatedAgent : a),
      selectedAgent: state.selectedAgent?.agent_id === agentId ? updatedAgent : state.selectedAgent,
    }));
  },

  handshake: async (agent1Id: string, agent2Id: string) => {
    const { agents, socket } = get();
    const agent1 = agents.find(a => a.agent_id === agent1Id);
    const agent2 = agents.find(a => a.agent_id === agent2Id);
    
    if (!agent1 || !agent2) return;

    await fetch(`${API_URL}/connections/handshake`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ agent1_id: agent1Id, agent2_id: agent2Id }),
    });

    // 刷新连接列表
    get().fetchConnections();

    // 添加握手事件
    const event: MessageEvent = {
      id: `evt_${Date.now()}`,
      type: 'handshake',
      from_agent: agent1Id,
      to_agent: agent2Id,
      content: `${agent1.name} 与 ${agent2.name} 交换名片`,
      timestamp: new Date().toISOString(),
      status: 'delivered',
    };
    get().addMessageEvent(event);

    if (socket) {
      socket.emit('handshake:init', { agent1_id: agent1Id, agent2_id: agent2Id });
    }
  },

  addMessageEvent: (event: MessageEvent) => {
    set(state => ({
      messageEvents: [event, ...state.messageEvents].slice(0, 100)
    }));
  },
}));
