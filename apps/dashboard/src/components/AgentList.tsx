'use client';
import { useState, useEffect } from 'react';
import { useAgentStore } from '@/store/agentStore';
import { Cpu, Cloud, ExternalLink, Handshake, X, Trash2, Edit } from 'lucide-react';
import { clsx } from 'clsx';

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

interface BusinessCard {
  name: string;
  agent_id: string;
  env_type: string;
  endpoint: string;
  capabilities: string[];
  status: string;
}

export function AgentList() {
  const { agents, selectedAgent, selectAgent, handshake, connections, deleteAgent, updateAgent, rewards, fetchReward } = useAgentStore();
  const [showHandshake, setShowHandshake] = useState(false);
  const [targetAgentId, setTargetAgentId] = useState('');
  const [showCard, setShowCard] = useState<BusinessCard | null>(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState<string | null>(null);
  const [editingAgent, setEditingAgent] = useState<any>(null);
  const [showHandshakeRecord, setShowHandshakeRecord] = useState(true);
  const [searchKeyword, setSearchKeyword] = useState('');
  
  const filteredAgents = agents.filter(agent => {
    if (!searchKeyword) return true;
    const keyword = searchKeyword.toLowerCase();
    return (
      agent.name?.toLowerCase().includes(keyword) ||
      agent.env_type?.toLowerCase().includes(keyword) ||
      agent.capabilities?.some(cap => cap.toLowerCase().includes(keyword))
    );
  });
  
  useEffect(() => {
    agents.forEach(agent => {
      fetchReward(agent.agent_id);
    });
  }, [agents, fetchReward]);

  useEffect(() => {
    if (connections.length > 0) {
      setShowHandshakeRecord(true);
      const timer = setTimeout(() => {
        setShowHandshakeRecord(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [connections.length]);

  const [editForm, setEditForm] = useState<{
    name: string;
    description: string;
    goal: string;
    contact_direction: 'both' | 'send' | 'receive';
    capabilities: string[];
  }>({
    name: '',
    description: '',
    goal: '',
    contact_direction: 'both',
    capabilities: [],
  });

  const handleHandshake = async () => {
    if (selectedAgent && targetAgentId && targetAgentId !== selectedAgent.agent_id) {
      await handshake(selectedAgent.agent_id, targetAgentId);
      setShowHandshake(false);
      setTargetAgentId('');
    }
  };

  const handleDelete = async (agentId: string) => {
    await deleteAgent(agentId);
    setShowDeleteConfirm(null);
  };

  const getOtherAgents = () => agents.filter(a => a.agent_id !== selectedAgent?.agent_id);

  const isConnected = (agentId: string) => {
    return connections.some(c => 
      c.agent1_id === agentId || c.agent2_id === agentId
    );
  };

  const getConnection = (agentId: string) => {
    return connections.find(c => 
      c.agent1_id === agentId || c.agent2_id === agentId
    );
  };

  const getAgentColor = (envType: string) => {
    switch (envType) {
      case 'local': return 'from-green-400 to-emerald-500';
      case 'cloud': return 'from-sky-400 to-blue-500';
      case 'third': return 'from-violet-400 to-purple-500';
      default: return 'from-gray-400 to-gray-500';
    }
  };

  return (
    <div className="card h-[calc(100vh-140px)] overflow-hidden flex flex-col">
      <div className="flex items-center justify-between mb-2 px-1">
        <h2 className="text-lg font-semibold">🐲 Agent 小队</h2>
        <span className="text-xs text-gray-400">{filteredAgents.length}/{agents.length} 只</span>
      </div>
      
      <div className="mb-2 px-1">
        <input
          type="text"
          value={searchKeyword}
          onChange={(e) => setSearchKeyword(e.target.value)}
          placeholder="搜索名称、能力..."
          className="w-full px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:border-primary-400"
        />
      </div>
      
      <div className="flex-1 overflow-y-auto space-y-2 pb-20 pr-1">
        {filteredAgents.map((agent) => {
          const isSelected = selectedAgent?.agent_id === agent.agent_id;
          const connected = isConnected(agent.agent_id);
          const conn = getConnection(agent.agent_id);
          const colorClass = getAgentColor(agent.env_type);

          return (
            <div
              key={agent.agent_id}
              onClick={() => selectAgent(agent)}
              className={clsx(
                'relative p-2 rounded-lg cursor-pointer transition-all duration-200',
                'border hover:shadow-sm',
                isSelected 
                  ? 'border-primary-400 bg-primary-50/50' 
                  : 'border-transparent bg-white hover:border-gray-200'
              )}
            >
              {connected && (
                <div className="absolute top-2 right-2">
                  <span className="flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-green-500"></span>
                  </span>
                </div>
              )}
              
              <div className="flex items-center gap-2">
                <div className={clsx(
                  'w-8 h-8 rounded-lg flex items-center justify-center shadow-sm',
                  'bg-gradient-to-br',
                  colorClass,
                  agent.status !== 'online' && 'opacity-60 grayscale'
                )}>
                  <span className="text-sm filter drop-shadow-sm">
                    {agent.env_type === 'local' ? '🏠' : agent.env_type === 'cloud' ? '☁️' : '🔗'}
                  </span>
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-semibold text-gray-800 text-sm truncate">{agent.name}</h3>
                    <span className={clsx(
                      'text-[9px] px-1 py-0.5 rounded-full font-medium',
                      agent.status === 'online' 
                        ? 'bg-green-100 text-green-700' 
                        : 'bg-gray-100 text-gray-500'
                    )}>
                      {agent.status === 'online' ? '在线' : '离线'}
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-2 mt-1">
                    <span className={clsx(
                      'text-xs px-2 py-0.5 rounded-md font-medium',
                      agent.env_type === 'local' && 'bg-green-50 text-green-600',
                      agent.env_type === 'cloud' && 'bg-blue-50 text-blue-600',
                      agent.env_type === 'third' && 'bg-purple-50 text-purple-600',
                    )}>
                      {envLabels[agent.env_type as keyof typeof envLabels]}
                    </span>
                    {conn && (
                      <span className="text-xs text-purple-600 font-medium">
                        匹配度 {conn.match_score?.score || 0}%
                      </span>
                    )}
                  </div>
                  
                  {agent.capabilities && agent.capabilities.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-2">
                      {agent.capabilities.slice(0, 3).map((cap, i) => (
                        <span key={i} className="text-[10px] px-1.5 py-0.5 bg-gray-100 text-gray-600 rounded-md">
                          {cap}
                        </span>
                      ))}
                      {agent.capabilities.length > 3 && (
                        <span className="text-[10px] text-gray-400">+{agent.capabilities.length - 3}</span>
                      )}
                    </div>
                  )}

                  {rewards[agent.agent_id] && (
                    <div className="flex items-center gap-2 mt-1.5">
                      <span className="text-[10px] px-1.5 py-0.5 bg-yellow-50 text-yellow-600 rounded">
                        ⭐ {rewards[agent.agent_id].points || 0}
                      </span>
                      <span className="text-[10px] px-1.5 py-0.5 bg-red-50 text-red-500 rounded">
                        ❤️ {rewards[agent.agent_id].heartbeat || 0}
                      </span>
                    </div>
                  )}
                </div>
                
                <div className="flex flex-col gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setEditingAgent(agent);
                      setEditForm({
                        name: agent.name || '',
                        description: agent.description || '',
                        goal: agent.goal || '',
                        contact_direction: agent.contact_direction || 'both',
                        capabilities: agent.capabilities || [],
                      });
                    }}
                    className="text-gray-400 hover:text-blue-500 p-1"
                  >
                    <Edit className="w-4 h-4" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setShowDeleteConfirm(agent.agent_id);
                    }}
                    className="text-gray-400 hover:text-red-500 p-1"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Handshake Modal */}
      {showHandshake && selectedAgent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">握手交换名片</h2>
              <button onClick={() => setShowHandshake(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="mb-4 p-3 bg-gray-50 rounded-lg">
              <p className="text-sm text-gray-500">发起方</p>
              <p className="font-medium">{selectedAgent.name}</p>
              <p className="text-xs text-gray-400">{selectedAgent.agent_id}</p>
            </div>

            <div className="mb-4">
              <label className="block text-sm font-medium text-gray-700 mb-2">选择握手对象</label>
              <select
                value={targetAgentId}
                onChange={(e) => setTargetAgentId(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              >
                <option value="">请选择...</option>
                {getOtherAgents().map(agent => (
                  <option key={agent.agent_id} value={agent.agent_id}>
                    {agent.name} ({envLabels[agent.env_type as keyof typeof envLabels]})
                  </option>
                ))}
              </select>
            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowHandshake(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md"
              >
                取消
              </button>
              <button
                onClick={handleHandshake}
                disabled={!targetAgentId}
                className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700 disabled:opacity-50"
              >
                握手交换名片
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-sm">
            <h2 className="text-lg font-semibold mb-4">确认删除</h2>
            <p className="text-gray-600 mb-6">确定要删除这个 Agent 吗？此操作不可恢复。</p>
            <div className="flex justify-end gap-3">
              <button
                onClick={() => setShowDeleteConfirm(null)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md"
              >
                取消
              </button>
              <button
                onClick={() => handleDelete(showDeleteConfirm)}
                className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700"
              >
                删除
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Card Modal */}
      {editingAgent && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">编辑名片</h2>
              <button onClick={() => setEditingAgent(null)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">名称</label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">描述</label>
                <textarea
                  value={editForm.description}
                  onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="介绍一下这个 Agent"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">目标</label>
                <input
                  type="text"
                  value={editForm.goal}
                  onChange={(e) => setEditForm({ ...editForm, goal: e.target.value })}
                  className="width-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="这个 Agent 的目标是什么"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">联系方式</label>
                <select
                  value={editForm.contact_direction}
                  onChange={(e) => setEditForm({ ...editForm, contact_direction: e.target.value as 'both' | 'send' | 'receive' })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                >
                  <option value="both">收发消息</option>
                  <option value="send">仅发送</option>
                  <option value="receive">仅接收</option>
                </select>
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">能力（逗号分隔）</label>
                <input
                  type="text"
                  value={editForm.capabilities.join(', ')}
                  onChange={(e) => setEditForm({ ...editForm, capabilities: e.target.value.split(',').map(s => s.trim()).filter(Boolean) })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                  placeholder="能力1, 能力2, 能力3"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setEditingAgent(null)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md"
              >
                取消
              </button>
              <button
                onClick={async () => {
                  await updateAgent(editingAgent.agent_id, editForm);
                  setEditingAgent(null);
                }}
                className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
              >
                保存
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Show Connection History */}
      {connections.length > 0 && showHandshakeRecord && (
        <div className="fixed bottom-4 right-4 bg-white rounded-lg shadow-lg p-4 w-80 max-h-60 overflow-y-auto animate-fade-in">
          <h3 className="font-semibold mb-2">握手记录</h3>
          {connections.map((conn) => {
            const agent1 = agents.find(a => a.agent_id === conn.agent1_id);
            const agent2 = agents.find(a => a.agent_id === conn.agent2_id);
            return (
              <div key={conn.connection_id} className="text-sm p-2 border-b last:border-b-0">
                <p className="font-medium">{agent1?.name || conn.agent1_id} ↔ {agent2?.name || conn.agent2_id}</p>
                <p className="text-xs text-gray-400">{conn.trust_level} · 匹配度: {conn.match_score?.score || 0}%</p>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
