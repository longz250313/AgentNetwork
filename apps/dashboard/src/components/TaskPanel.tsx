'use client';
import { useState, useEffect } from 'react';
import { useAgentStore } from '@/store/agentStore';
import { Play, CheckCircle, XCircle, Clock, MessageCircle, Handshake, Send, ArrowRight, Radio } from 'lucide-react';
import { clsx } from 'clsx';

const statusIcons = {
  pending: Clock,
  running: Play,
  success: CheckCircle,
  failed: XCircle,
};

const statusLabels = {
  pending: '待执行',
  running: '执行中',
  success: '成功',
  failed: '失败',
};

const statusColors = {
  pending: 'text-gray-500',
  running: 'text-blue-500',
  success: 'text-green-500',
  failed: 'text-red-500',
};

function getAgentName(agents: any[], agentId: string) {
  const agent = agents.find(a => a.agent_id === agentId);
  return agent?.name || agentId.slice(0, 8);
}

export function TaskPanel() {
  const { tasks, agents, connections, messageEvents, createTask, addMessageEvent, broadcasts, fetchBroadcasts, broadcastResponses, fetchBroadcastResponses, inviteCollaboration } = useAgentStore();
  const [activeTab, setActiveTab] = useState<'events' | 'tasks' | 'broadcasts'>('broadcasts');
  const [selectedTask, setSelectedTask] = useState<any>(null);
  const [selectedEvent, setSelectedEvent] = useState<any>(null);
  const [selectedBroadcast, setSelectedBroadcast] = useState<any>(null);

  useEffect(() => {
    fetchBroadcasts();
    const interval = setInterval(() => {
      fetchBroadcasts();
    }, 5000);
    return () => clearInterval(interval);
  }, [fetchBroadcasts]);

  const handleViewResponses = async (broadcast: any) => {
    console.log('View responses for:', broadcast.broadcast_id);
    setSelectedBroadcast(broadcast);
    
    // Auto-generate responses from all agents (API handles matching)
    for (const agent of agents) {
      try {
        await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/communication/broadcast/${broadcast.broadcast_id}/respond/${agent.agent_id}`, {
          method: 'POST',
        });
      } catch (e) {
        console.log('Response error:', e);
      }
    }
    
    // Fetch responses after a short delay
    setTimeout(() => {
      fetchBroadcastResponses(broadcast.broadcast_id);
    }, 500);
  };

  const handleInvite = async (response: any) => {
    if (agents.length === 0) return;
    await inviteCollaboration(selectedBroadcast.broadcast_id, agents[0].agent_id, response.agent_id);
    alert('已发送协作邀请！');
  };

  // 发送消息并记录事件
  const handleSendMessage = async (fromAgentId: string, toAgentId: string, message: string) => {
    const eventId = `msg_${Date.now()}`;
    
    // 添加发送事件
    addMessageEvent({
      id: eventId,
      type: 'message',
      from_agent: fromAgentId,
      to_agent: toAgentId,
      content: message,
      timestamp: new Date().toISOString(),
      status: 'sent',
    });

    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/messages/smart-send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ from_agent: fromAgentId, to_agent: toAgentId, message }),
      });
      const result = await response.json();

      if (result.success) {
        // 更新事件状态为已送达
        addMessageEvent({
          id: eventId,
          type: 'message',
          from_agent: fromAgentId,
          to_agent: toAgentId,
          content: message,
          timestamp: new Date().toISOString(),
          status: 'delivered',
        });
      } else {
        addMessageEvent({
          id: eventId,
          type: 'message',
          from_agent: fromAgentId,
          to_agent: toAgentId,
          content: message,
          timestamp: new Date().toISOString(),
          status: 'failed',
        });
      }
    } catch {
      addMessageEvent({
        id: eventId,
        type: 'message',
        from_agent: fromAgentId,
        to_agent: toAgentId,
        content: message,
        timestamp: new Date().toISOString(),
        status: 'failed',
      });
    }
  };

  const allEvents = [
    ...messageEvents,
    ...connections.map(conn => ({
      id: conn.connection_id,
      type: 'handshake' as const,
      from_agent: conn.agent1_id,
      to_agent: conn.agent2_id,
      content: `${getAgentName(agents, conn.agent1_id)} ↔ ${getAgentName(agents, conn.agent2_id)} 握手成功 (${conn.trust_level})`,
      timestamp: conn.handshake_time,
      status: 'delivered' as const,
    })),
  ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <div className="card h-[calc(100vh-140px)] overflow-hidden">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">任务监控</h2>
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('broadcasts')}
            className={clsx(
              'text-xs px-3 py-1 rounded-full transition-colors',
              activeTab === 'broadcasts' ? 'bg-purple-100 text-purple-700' : 'bg-gray-100 text-gray-600'
            )}
          >
            广播
          </button>
          <button
            onClick={() => setActiveTab('events')}
            className={clsx(
              'text-xs px-3 py-1 rounded-full transition-colors',
              activeTab === 'events' ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-600'
            )}
          >
            消息
          </button>
          <button
            onClick={() => setActiveTab('tasks')}
            className={clsx(
              'text-xs px-3 py-1 rounded-full transition-colors',
              activeTab === 'tasks' ? 'bg-primary-100 text-primary-700' : 'bg-gray-100 text-gray-600'
            )}
          >
            任务
          </button>
        </div>
      </div>

      {activeTab === 'broadcasts' ? (
        <div className="space-y-3 overflow-y-auto h-full pb-20">
          {broadcasts.length === 0 ? (
            <div className="text-center text-gray-400 py-8">
              暂无广播
            </div>
          ) : (
            broadcasts.map((broadcast) => (
              <div 
                key={broadcast.broadcast_id}
                className="p-3 rounded-lg border-l-4 border-purple-500 bg-purple-50"
              >
                <div className="flex items-start gap-2">
                  <Radio className="w-4 h-4 mt-0.5 text-purple-500" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1 text-sm">
                      <span className="font-medium">{getAgentName(agents, broadcast.from_agent)}</span>
                      <span className="text-gray-400">发起广播</span>
                    </div>
                    
                    <p className="text-sm text-gray-700 mt-1 whitespace-pre-wrap">
                      {broadcast.content}
                    </p>
                    
                    <div className="flex flex-wrap gap-1 mt-2">
                      {broadcast.target_tags?.map((tag: string, i: number) => (
                        <span key={i} className="text-[10px] px-1.5 py-0.5 bg-purple-100 text-purple-600 rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                    
                    <div className="flex items-center justify-between mt-2">
                      <span className="text-xs text-gray-400">
                        {new Date(broadcast.create_time).toLocaleString('zh-CN')}
                      </span>
                      <button
                        onClick={() => handleViewResponses(broadcast)}
                        className="text-xs px-2 py-1 bg-purple-600 text-white rounded hover:bg-purple-700"
                      >
                        查看响应
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}

          {selectedBroadcast && broadcastResponses[selectedBroadcast.broadcast_id] && (
            <div className="mt-4 p-3 bg-white rounded-lg border border-purple-200">
              <div className="flex items-center justify-between mb-3">
                <h4 className="font-semibold text-purple-700">响应列表</h4>
                <button onClick={() => setSelectedBroadcast(null)} className="text-gray-400 hover:text-gray-600">✕</button>
              </div>
              {broadcastResponses[selectedBroadcast.broadcast_id].length === 0 ? (
                <p className="text-sm text-gray-500">暂无响应</p>
              ) : (
                <div className="space-y-2">
                  {broadcastResponses[selectedBroadcast.broadcast_id].map((response: any) => {
                    const agent = agents.find(a => a.agent_id === response.agent_id);
                    return (
                      <div key={response.response_id} className="p-2 bg-gray-50 rounded-lg">
                        <div className="flex items-center justify-between">
                          <div>
                            <span className="font-medium text-sm">{agent?.name || response.agent_id}</span>
                            <span className="ml-2 text-xs px-1.5 py-0.5 bg-purple-100 text-purple-600 rounded">
                              匹配度 {response.match_score}%
                            </span>
                          </div>
                          <button
                            onClick={() => handleInvite(response)}
                            className="text-xs px-2 py-1 bg-green-500 text-white rounded hover:bg-green-600"
                          >
                            邀请协作
                          </button>
                        </div>
                        <p className="text-xs text-gray-600 mt-1">{response.content}</p>
                        {response.achievements?.[0] && (
                          <p className="text-xs text-gray-500 mt-1">
                            📊 {response.achievements[0].title} - 可授权 {response.achievements[0].可授权次数} 次
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      ) : activeTab === 'events' ? (
        <div className="space-y-3 overflow-y-auto h-full pb-20">
          {allEvents.length === 0 ? (
            <div className="text-center text-gray-400 py-8">
              暂无事件记录
            </div>
          ) : (
            allEvents.map((event) => {
              const EventIcon = event.type === 'message' ? MessageCircle : event.type === 'handshake' ? Handshake : Clock;
              
              return (
                <div 
                  key={event.id} 
                  onClick={() => event.type === 'message' && setSelectedEvent(event)}
                  className={clsx(
                    'p-3 rounded-lg border-l-4 cursor-pointer hover:shadow-md transition-shadow',
                    event.type === 'message' && 'border-blue-500 bg-blue-50',
                    event.type === 'handshake' && 'border-purple-500 bg-purple-50',
                    event.type === 'task' && 'border-green-500 bg-green-50',
                  )}
                >
                  <div className="flex items-start gap-2">
                    <EventIcon className={clsx(
                      'w-4 h-4 mt-0.5',
                      event.type === 'message' && 'text-blue-500',
                      event.type === 'handshake' && 'text-purple-500',
                      event.type === 'task' && 'text-green-500',
                    )} />
                    <div className="flex-1 min-w-0">
                      {event.type === 'message' ? (
                        <div className="flex items-center gap-1 text-sm">
                          <span className="font-medium">{getAgentName(agents, event.from_agent)}</span>
                          <ArrowRight className="w-3 h-3 text-gray-400" />
                          <span className="font-medium">{getAgentName(agents, event.to_agent)}</span>
                        </div>
                      ) : (
                        <div className="font-medium text-sm">{event.type === 'handshake' ? '握手事件' : '任务事件'}</div>
                      )}
                      
                      <p className="text-xs text-gray-600 mt-1 truncate">
                        {event.content}
                      </p>
                      
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-xs text-gray-400">
                          {new Date(event.timestamp).toLocaleString('zh-CN')}
                        </span>
                        {event.type === 'message' && (
                          <span className={clsx(
                            'text-xs px-2 py-0.5 rounded-full',
                            event.status === 'delivered' && 'bg-green-100 text-green-600',
                            event.status === 'sent' && 'bg-yellow-100 text-yellow-600',
                            event.status === 'failed' && 'bg-red-100 text-red-600',
                          )}>
                            {event.status === 'delivered' ? '已送达' : event.status === 'sent' ? '发送中' : '失败'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : activeTab === 'tasks' ? (
        <div className="space-y-3 overflow-y-auto h-full pb-20">
          {tasks.length === 0 ? (
            <div className="text-center text-gray-400 py-8">
              暂无任务
            </div>
          ) : (
            tasks.map((task) => {
              const Icon = statusIcons[task.status as keyof typeof statusIcons] || Clock;

              return (
                <div 
                  key={task.task_id} 
                  className="p-3 bg-gray-50 rounded-lg cursor-pointer hover:bg-gray-100"
                  onClick={() => setSelectedTask(task)}
                >
                  <div className="flex items-center gap-2 mb-2">
                    <Icon className={clsx('w-4 h-4', statusColors[task.status as keyof typeof statusColors])} />
                    <span className="font-medium text-sm">{task.name}</span>
                  </div>
                  <p className="text-xs text-gray-500 mb-2">{task.description}</p>
                  <div className="flex items-center justify-between">
                    <span className={clsx(
                      'text-xs px-2 py-0.5 rounded-full',
                      task.status === 'pending' && 'bg-gray-100 text-gray-600',
                      task.status === 'running' && 'bg-blue-100 text-blue-600',
                      task.status === 'success' && 'bg-green-100 text-green-600',
                      task.status === 'failed' && 'bg-red-100 text-red-600',
                    )}>
                      {statusLabels[task.status as keyof typeof statusLabels]}
                    </span>
                    <span className="text-xs text-gray-400">
                      {task.from_agent} → {task.to_agents?.join(', ')}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      ) : null}

      {/* 任务详情弹窗 */}
      {selectedTask && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50" onClick={() => setSelectedTask(null)}>
          <div className="bg-white rounded-lg p-6 w-full max-w-md" onClick={e => e.stopPropagation()}>
            <h3 className="font-semibold text-lg mb-4">{selectedTask.name}</h3>
            <div className="space-y-3">
              <div>
                <label className="text-xs text-gray-500">状态</label>
                <p className="text-sm">{statusLabels[selectedTask.status as keyof typeof statusLabels]}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">描述</label>
                <p className="text-sm">{selectedTask.description || '-'}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">发起者</label>
                <p className="text-sm">{getAgentName(agents, selectedTask.from_agent)}</p>
              </div>
              <div>
                <label className="text-xs text-gray-500">目标</label>
                <p className="text-sm">{selectedTask.to_agents?.map((id: string) => getAgentName(agents, id)).join(', ')}</p>
              </div>
              {selectedTask.result && (
                <div>
                  <label className="text-xs text-gray-500">结果</label>
                  <p className="text-sm bg-gray-50 p-2 rounded">{JSON.stringify(selectedTask.result).slice(0, 200)}</p>
                </div>
              )}
            </div>
            <button 
              onClick={() => setSelectedTask(null)}
              className="mt-4 w-full py-2 bg-gray-100 rounded-lg hover:bg-gray-200"
            >
              关闭
            </button>
          </div>
        </div>
      )}

      {selectedEvent && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50" onClick={() => setSelectedEvent(null)}>
          <div className="bg-white rounded-2xl p-6 w-full max-w-lg mx-4 shadow-2xl max-h-[80vh] overflow-hidden flex flex-col" onClick={e => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-lg">消息详情</h3>
              <button onClick={() => setSelectedEvent(null)} className="p-2 hover:bg-gray-100 rounded-full">
                ×
              </button>
            </div>
            
            <div className="flex-1 overflow-y-auto space-y-4">
              <div className="bg-gray-50 rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <span className="font-medium">{getAgentName(agents, selectedEvent.from_agent)}</span>
                  <ArrowRight className="w-4 h-4 text-gray-400" />
                  <span className="font-medium">{getAgentName(agents, selectedEvent.to_agent)}</span>
                </div>
                <div className="text-xs text-gray-400 mb-3">
                  {new Date(selectedEvent.timestamp).toLocaleString('zh-CN')}
                </div>
                <div className="bg-white rounded-lg p-3 border">
                  <p className="text-sm whitespace-pre-wrap">{selectedEvent.content}</p>
                </div>
              </div>

              {selectedEvent.metadata?.response && (
                <div className="bg-blue-50 rounded-xl p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="font-medium text-blue-700">回复</span>
                    <span className="text-xs text-blue-500">
                      {getAgentName(agents, selectedEvent.to_agent)}
                    </span>
                  </div>
                  <div className="bg-white rounded-lg p-3 border">
                    <p className="text-sm whitespace-pre-wrap">{selectedEvent.metadata.response.response || selectedEvent.metadata.response}</p>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between text-xs text-gray-400 pt-2 border-t">
                <span>状态: {selectedEvent.status === 'delivered' ? '已送达' : selectedEvent.status === 'sent' ? '发送中' : '失败'}</span>
                <span>ID: {selectedEvent.id || selectedEvent.event_id}</span>
              </div>
            </div>
            
            <button 
              onClick={() => setSelectedEvent(null)}
              className="mt-4 w-full py-2 bg-gray-100 rounded-lg hover:bg-gray-200"
            >
              关闭
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
