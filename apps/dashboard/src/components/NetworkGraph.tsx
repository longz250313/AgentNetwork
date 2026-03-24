'use client';

import { useCallback, useEffect } from 'react';
import ReactFlow, {
  Background,
  Controls,
  MiniMap,
  useNodesState,
  useEdgesState,
  addEdge,
  Connection,
  Node,
  Edge,
  Handle,
  Position,
} from 'reactflow';
import 'reactflow/dist/style.css';
import { useAgentStore } from '@/store/agentStore';
import { Cpu, Cloud, ExternalLink } from 'lucide-react';

const envIcons = {
  local: Cpu,
  cloud: Cloud,
  third: ExternalLink,
};

const envLabels = {
  local: '本地',
  cloud: '云端',
  third: '第三方',
};

function AgentNode({ data }: { data: any }) {
  const Icon = envIcons[data.env as keyof typeof envIcons] || Cpu;
  const envLabel = envLabels[data.env as keyof typeof envLabels] || '未知';
  
  return (
    <div className="bg-white rounded-lg shadow-md p-3 w-48 border-2" style={{ borderColor: data.status === 'online' ? '#22c55e' : '#9ca3af' }}>
      <Handle type="target" position={Position.Top} className="w-3 h-3" />
      
      <div className="flex items-center gap-2 mb-2">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
          data.env === 'local' ? 'bg-green-100 text-green-600' :
          data.env === 'cloud' ? 'bg-blue-100 text-blue-600' : 'bg-purple-100 text-purple-600'
        }`}>
          <Icon className="w-4 h-4" />
        </div>
        <div>
          <div className="font-semibold text-sm">{data.label}</div>
          <div className="text-xs text-gray-500">{envLabel}</div>
        </div>
      </div>
      
      {data.matchScore !== undefined && (
        <div className="text-xs text-purple-600 font-medium">
          匹配度: {data.matchScore}%
        </div>
      )}
      
      <div className="text-xs text-gray-600">
        <div className="flex items-center gap-1">
          <span className={`w-2 h-2 rounded-full ${data.status === 'online' ? 'bg-green-500' : 'bg-gray-400'}`}></span>
          {data.status === 'online' ? '在线' : '离线'}
        </div>
      </div>
      
      <Handle type="source" position={Position.Bottom} className="w-3 h-3" />
    </div>
  );
}

const customNodeTypes = { agent: AgentNode };

export function NetworkGraph() {
  const { agents, tasks, connections, fetchConnections } = useAgentStore();

  useEffect(() => {
    fetchConnections();
  }, [fetchConnections]);

  const initialNodes: Node[] = agents.map((agent, index) => ({
    id: agent.agent_id,
    type: 'agent',
    position: {
      x: 100 + (index % 3) * 280,
      y: 100 + Math.floor(index / 3) * 180
    },
    data: {
      label: agent.name,
      env: agent.env_type,
      status: agent.status,
      capabilities: agent.capabilities,
      endpoint: agent.endpoint,
    },
  }));

  const connectionEdges: Edge[] = connections.map(conn => {
    const matchScore = conn.match_score?.score || 0;
    const isHighMatch = matchScore >= 60;
    
    return {
      id: conn.connection_id,
      source: conn.agent1_id,
      target: conn.agent2_id,
      type: 'smoothstep',
      animated: true,
      style: { 
        stroke: isHighMatch ? '#8b5cf6' : '#a78bfa', 
        strokeWidth: 2 + matchScore / 50 
      },
      label: `${conn.trust_level} (${matchScore}%)`,
      labelStyle: { fontSize: 10 },
      data: { trust_level: conn.trust_level, match_score: matchScore },
    };
  });

  const taskEdges: Edge[] = tasks
    .filter(t => t.status === 'running' || t.status === 'success')
    .map((task) => ({
      id: `task-${task.task_id}`,
      source: task.from_agent,
      target: task.to_agents[0],
      animated: task.status === 'running',
      style: { stroke: task.status === 'success' ? '#22c55e' : '#3b82f6', strokeWidth: 2 },
      label: task.name,
      type: 'smoothstep',
    }));

  const initialEdges = [...connectionEdges, ...taskEdges];

  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialEdges);

  useEffect(() => {
    setNodes(initialNodes);
    setEdges(initialEdges);
  }, [agents, tasks, connections, setNodes, setEdges]);

  const onConnect = useCallback(
    (connection: Connection) => setEdges((eds) => addEdge({
      ...connection,
      animated: true,
      style: { stroke: '#3b82f6', strokeWidth: 2 },
    }, eds)),
    [setEdges]
  );

  return (
    <div className="card h-[calc(100vh-140px)]">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Network Topology</h2>
        <div className="flex items-center gap-4 text-xs">
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 bg-purple-500 rounded"></span>
            <span>握手连接</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 bg-blue-500 rounded"></span>
            <span>任务执行中</span>
          </div>
          <div className="flex items-center gap-1">
            <span className="w-3 h-3 bg-green-500 rounded"></span>
            <span>任务完成</span>
          </div>
        </div>
      </div>

      <div className="h-full pb-12">
        {agents.length === 0 ? (
          <div className="flex items-center justify-center h-full text-gray-400">
            暂无 Agent，请先注册 Agent
          </div>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            nodeTypes={customNodeTypes}
            fitView
          >
            <Background />
            <Controls />
            <MiniMap
              nodeColor={(node) => {
                if (node.data?.env === 'local') return '#22c55e';
                if (node.data?.env === 'cloud') return '#3b82f6';
                return '#a855f7';
              }}
            />
          </ReactFlow>
        )}
      </div>
    </div>
  );
}
