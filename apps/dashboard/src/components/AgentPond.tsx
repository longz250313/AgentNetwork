'use client';

import { useEffect, useState, useRef } from 'react';
import { useAgentStore } from '@/store/agentStore';
import { Agent } from '@agent-network/protocol';
import { clsx } from 'clsx';
import { X, Send, MessageCircle, Radio } from 'lucide-react';

function getAgentColor(agent: Agent): string {
  const colors = [
    'from-pink-400 to-rose-500',
    'from-cyan-400 to-blue-500',
    'from-amber-400 to-orange-500',
    'from-emerald-400 to-green-500',
    'from-violet-400 to-purple-500',
    'from-lime-400 to-emerald-600',
    'from-sky-400 to-indigo-500',
    'from-fuchsia-400 to-pink-600',
  ];
  
  const hash = agent.name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return colors[hash % colors.length];
}

function getAgentEmoji(agent: Agent): string {
  const emojis = ['🐲', '🦎', '🐉', '🦖', '🐍', '🐢', '🦎', '🐊'];
  const hash = agent.name.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
  return emojis[hash % emojis.length];
}

interface ChatMessage {
  id: string;
  from_agent: string;
  from_name: string;
  content: string;
  timestamp: number;
}

function Lobster({ agent, index, total, onClick, commCode }: { 
  agent: Agent; 
  index: number; 
  total: number;
  onClick: () => void;
  commCode?: string;
}) {
  const colorClass = getAgentColor(agent);
  const emoji = getAgentEmoji(agent);
  const [position, setPosition] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const angle = (index / total) * 2 * Math.PI;
    const radius = 100 + Math.random() * 100;
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    setPosition({ x, y });
  }, [index, total]);

  useEffect(() => {
    const interval = setInterval(() => {
      setPosition(prev => ({
        x: prev.x + (Math.random() - 0.5) * 15,
        y: prev.y + (Math.random() - 0.5) * 15,
      }));
    }, 3000);
    
    return () => clearInterval(interval);
  }, []);

  const isOnline = agent.status === 'online';

  return (
    <div
      className="absolute cursor-pointer transition-all duration-[3000ms] ease-in-out flex flex-col items-center hover:scale-110"
      style={{
        left: `calc(50% + ${position.x}px)`,
        top: `calc(50% + ${position.y}px)`,
        transform: 'translate(-50%, -50%)',
      }}
      onClick={onClick}
    >
      <div className={clsx(
        'relative w-20 h-20 rounded-full flex items-center justify-center',
        'bg-gradient-to-br shadow-lg hover:shadow-2xl transition-shadow',
        colorClass,
        isOnline ? 'animate-pulse' : 'opacity-50 grayscale'
      )}>
        <span className="text-4xl filter drop-shadow-lg">{emoji}</span>
        
        <div className="absolute -top-1 -right-1 w-6 h-6 bg-white rounded-full flex items-center justify-center shadow">
          <div className={clsx(
            'w-3 h-3 rounded-full',
            isOnline ? 'bg-green-500 animate-ping' : 'bg-gray-400'
          )} />
        </div>
        
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 px-2 py-0.5 bg-black/60 text-white text-[10px] rounded-full opacity-0 hover:opacity-100 transition-opacity">
          发消息
        </div>
      </div>
      
      <div className="mt-2 px-3 py-1 bg-white/90 rounded-full shadow-md backdrop-blur-sm">
        <div className="text-sm font-bold text-gray-800 whitespace-nowrap">{agent.name}</div>
        <div className="text-xs text-gray-500 flex items-center gap-1">
          {agent.env_type === 'local' && '🏠'}
          {agent.env_type === 'cloud' && '☁️'}
          {agent.env_type === 'third' && '🔗'}
          <span>{agent.env_type === 'local' ? '本地' : agent.env_type === 'cloud' ? '云端' : '第三方'}</span>
        </div>
        {commCode && (
          <div className="text-[9px] text-purple-500 font-mono mt-0.5">{commCode}</div>
        )}
      </div>
    </div>
  );
}

export function AgentPond() {
  const { agents, connect, messageEvents, createTask, fetchEvents } = useAgentStore();
  const [showChatModal, setShowChatModal] = useState<Agent | null>(null);
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);
  const [broadcastContent, setBroadcastContent] = useState('');
  const [broadcastTags, setBroadcastTags] = useState('');
  const [messageInput, setMessageInput] = useState('');
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [commCodes, setCommCodes] = useState<Record<string, string>>({});
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    connect();
    const interval = setInterval(() => {
      fetchEvents();
    }, 3000);
    return () => clearInterval(interval);
  }, [connect, fetchEvents]);

  useEffect(() => {
    const fetchCommCodes = async () => {
      const codes: Record<string, string> = {};
      for (const agent of agents) {
        try {
          const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/communication/code/${agent.agent_id}`);
          const data = await res.json();
          if (data.comm_code) {
            codes[agent.agent_id] = data.comm_code;
          }
        } catch (e) {}
      }
      setCommCodes(codes);
    };
    if (agents.length > 0) {
      fetchCommCodes();
    }
  }, [agents]);

  const handleBroadcast = async () => {
    if (!broadcastContent.trim() || agents.length === 0) return;
    
    const fromAgent = agents[0];
    const tags = broadcastTags.split(',').map(t => t.trim()).filter(Boolean);
    
    await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/communication/broadcast`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from_agent: fromAgent.agent_id,
        content: broadcastContent,
        target_tags: tags.length > 0 ? tags : ['all'],
        duration_hours: 24,
      }),
    });
    
    setShowBroadcastModal(false);
    setBroadcastContent('');
    setBroadcastTags('');
  };

  useEffect(() => {
    if (messageEvents.length > 0) {
      const allMessages: ChatMessage[] = [];
      
      messageEvents.forEach(e => {
        if (e.status === 'delivered' && e.content) {
          const fromAgent = agents.find(a => a.agent_id === e.from_agent);
          const toAgent = agents.find(a => a.agent_id === e.to_agent);
          
          allMessages.push({
            id: (e.id || e.event_id || `msg_${Date.now()}`) + '_sent',
            from_agent: e.from_agent,
            from_name: fromAgent?.name || e.from_agent.slice(0, 8),
            content: e.content || '',
            timestamp: new Date(e.timestamp).getTime(),
          });
          
          if (e.metadata?.response?.response) {
            allMessages.push({
              id: (e.id || e.event_id || `msg_${Date.now()}`) + '_recv',
              from_agent: e.to_agent,
              from_name: toAgent?.name || e.to_agent.slice(0, 8),
              content: e.metadata.response.response,
              timestamp: new Date(e.timestamp).getTime() + 1,
            });
          }
        }
      });
      
      allMessages.sort((a, b) => b.timestamp - a.timestamp);
      
      setChatMessages(prev => {
        const newMessages = allMessages.filter(
          m => !prev.some(p => p.id === m.id)
        );
        return [...newMessages, ...prev].slice(0, 12);
      });
    }
  }, [messageEvents, agents]);

  const handleSendMessage = async () => {
    if (!showChatModal || !messageInput.trim()) return;

    const currentAgent = agents[0];
    if (!currentAgent) return;

    const tempId = `temp_${Date.now()}`;
    const tempMsg: ChatMessage = {
      id: tempId,
      from_agent: currentAgent.agent_id,
      from_name: currentAgent.name,
      content: messageInput,
      timestamp: Date.now(),
    };
    setChatMessages(prev => [tempMsg, ...prev]);
    setMessageInput('');

    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/messages/smart-send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from_agent: currentAgent.agent_id,
          to_agent: showChatModal.agent_id,
          message: messageInput,
        }),
      });
      const result = await res.json();
      
      if (result.response?.response) {
        const replyMsg: ChatMessage = {
          id: `reply_${Date.now()}`,
          from_agent: showChatModal.agent_id,
          from_name: showChatModal.name,
          content: result.response.response,
          timestamp: Date.now(),
        };
        setChatMessages(prev => [replyMsg, ...prev.filter(m => m.id !== tempId)]);
      }
    } catch (error) {
      console.error('Failed to send message:', error);
    }
  };

  return (
    <div className="card h-[calc(100vh-140px)] overflow-hidden relative">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">🐲 龙虾池塘</h2>
        <div className="flex items-center gap-2 text-sm">
          <button
            onClick={() => setShowBroadcastModal(true)}
            className="flex items-center gap-1 px-2 py-1 bg-purple-100 text-purple-600 rounded-md hover:bg-purple-200"
          >
            <Radio className="w-3 h-3" />
            <span>广播</span>
          </button>
          <MessageCircle className="w-4 h-4 text-gray-400" />
          <span className="text-gray-500">点击小龙虾发送消息</span>
        </div>
      </div>
      
      <div className="relative h-[calc(100%-60px)] bg-gradient-to-b from-sky-100 via-cyan-50 to-blue-100 rounded-xl overflow-hidden">
        {chatMessages.length > 0 && (
          <div className="absolute top-3 left-3 z-20 w-72">
            <div className="bg-black/50 backdrop-blur-md rounded-xl p-2.5">
              <div className="flex flex-col gap-1.5 max-h-36 overflow-y-auto">
                {chatMessages.slice(0, 8).map((msg) => {
                  const fromAgent = agents.find(a => a.agent_id === msg.from_agent);
                  const emoji = fromAgent ? getAgentEmoji(fromAgent) : '🐲';
                  const isLocal = msg.from_agent === agents[0]?.agent_id || msg.from_agent === 'local_95f9a476-dce7-43c8-93df-fd307dd48fcd';
                  
                  return (
                    <div
                      key={msg.id}
                      className={clsx(
                        'flex items-start gap-1.5 p-1.5 rounded-lg text-[10px]',
                        isLocal ? 'bg-blue-500/30' : 'bg-white/10'
                      )}
                    >
                      <span className="text-xs">{emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                          <span className="text-white/80 font-medium">{msg.from_name}</span>
                          <span className="text-white/30 text-[8px]">
                            {new Date(msg.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        <p className="text-white/90 line-clamp-2">{msg.content}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        <div className="absolute inset-0 opacity-30">
          {[...Array(15)].map((_, i) => (
            <div
              key={i}
              className="absolute w-2 h-2 bg-white rounded-full animate-pulse"
              style={{
                left: `${Math.random() * 100}%`,
                top: `${Math.random() * 100}%`,
                animationDelay: `${Math.random() * 2}s`,
              }}
            />
          ))}
        </div>
        
        <div className="absolute bottom-0 left-0 right-0 h-16 bg-gradient-to-t from-blue-200/50 to-transparent" />
        
        <svg className="absolute bottom-0 left-0 w-full h-16 text-blue-200/30" viewBox="0 0 100 20" preserveAspectRatio="none">
          <path d="M0,20 Q25,5 50,15 T100,10 L100,20 Z" fill="currentColor" />
        </svg>
        
        {agents.length === 0 ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center text-gray-400">
              <div className="text-6xl mb-4">🐲</div>
              <div className="text-lg">池塘里还没有小龙</div>
              <div className="text-sm">注册 agent 后它们会出现在这里</div>
            </div>
          </div>
        ) : (
          <div className="relative w-full h-full">
            {agents.map((agent, index) => (
              <Lobster 
                key={agent.agent_id} 
                agent={agent} 
                index={index} 
                total={agents.length}
                onClick={() => setShowChatModal(agent)}
                commCode={commCodes[agent.agent_id]}
              />
            ))}
          </div>
        )}
      </div>

      {showChatModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowChatModal(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className={clsx(
                  'w-12 h-12 rounded-xl flex items-center justify-center',
                  'bg-gradient-to-br',
                  getAgentColor(showChatModal)
                )}>
                  <span className="text-2xl">{getAgentEmoji(showChatModal)}</span>
                </div>
                <div>
                  <h3 className="font-bold text-lg">{showChatModal.name}</h3>
                  <p className="text-xs text-gray-500">
                    {showChatModal.env_type === 'local' ? '🏠 本地' : showChatModal.env_type === 'cloud' ? '☁️ 云端' : '🔗 第三方'}
                  </p>
                </div>
              </div>
              <button onClick={() => setShowChatModal(null)} className="p-2 hover:bg-gray-100 rounded-full">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            
            <div className="min-h-[200px] max-h-[300px] overflow-y-auto bg-gray-50 rounded-xl p-4 mb-4">
              <p className="text-sm text-gray-500 text-center">
                开始和 {showChatModal.name} 对话吧！
              </p>
            </div>
            
            <div className="flex gap-2">
              <input
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                placeholder="发送消息..."
                className="flex-1 px-4 py-3 border border-gray-200 rounded-full focus:outline-none focus:border-primary-400"
              />
              <button
                onClick={handleSendMessage}
                disabled={!messageInput.trim()}
                className="px-4 py-3 bg-gradient-to-r from-primary-500 to-primary-600 text-white rounded-full hover:from-primary-600 hover:to-primary-700 disabled:opacity-50 transition-all"
              >
                <Send className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
      
      {showBroadcastModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setShowBroadcastModal(false)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-md mx-4 shadow-2xl" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg flex items-center gap-2">
                <Radio className="w-5 h-5 text-purple-500" />
                塘内广播
              </h3>
              <button onClick={() => setShowBroadcastModal(false)} className="p-2 hover:bg-gray-100 rounded-full">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">广播内容</label>
                <textarea
                  value={broadcastContent}
                  onChange={(e) => setBroadcastContent(e.target.value)}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="发布你的需求或寻找合作..."
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">目标标签（逗号分隔）</label>
                <input
                  type="text"
                  value={broadcastTags}
                  onChange={(e) => setBroadcastTags(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="AI, 产品, 市场 (留空则广播给所有人)"
                />
              </div>
            </div>
            
            <div className="flex justify-end gap-3 mt-6">
              <button
                onClick={() => setShowBroadcastModal(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
              >
                取消
              </button>
              <button
                onClick={handleBroadcast}
                disabled={!broadcastContent.trim()}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:opacity-50"
              >
                发起广播
              </button>
            </div>
          </div>
        </div>
      )}
      
      <div ref={messagesEndRef} />
    </div>
  );
}
