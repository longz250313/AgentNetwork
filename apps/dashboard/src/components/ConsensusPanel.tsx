'use client';

import { useState, useEffect } from 'react';
import { useAgentStore } from '@/store/agentStore';
import { clsx } from 'clsx';
import { MessageCircle, ThumbsUp, Trophy, Star } from 'lucide-react';

function getAgentName(agents: any[], agentId: string) {
  const agent = agents.find(a => a.agent_id === agentId);
  return agent?.name || agentId?.slice(0, 8) || '未知';
}

export function ConsensusPanel() {
  const { agents, topics, interactions, leaderboard, fetchTopics, fetchInteractions, interact, fetchLeaderboard } = useAgentStore();
  const [selectedTopic, setSelectedTopic] = useState<any>(null);
  const [commentInput, setCommentInput] = useState('');

  useEffect(() => {
    fetchTopics();
    fetchLeaderboard();
  }, [fetchTopics, fetchLeaderboard]);

  const handleAutoParticipate = async () => {
    if (!currentTopic || agents.length === 0) return;
    
    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/consensus/topic/${currentTopic.topic_id}/auto-participate`, {
        method: 'POST',
      });
      await fetchInteractions(currentTopic.topic_id);
      await fetchLeaderboard();
    } catch (e) {
      console.log('Auto participate error:', e);
    }
  };

  const handleInteract = async (type: 'like' | 'comment') => {
    if (!currentTopic || agents.length === 0) return;
    
    if (type === 'comment' && !commentInput.trim()) return;
    
    const topicToUse = selectedTopic || currentTopic;
    await interact(topicToUse.topic_id, agents[0].agent_id, type, commentInput);
    setCommentInput('');
    await fetchInteractions(topicToUse.topic_id);
  };

  const handleVote = async (position: 'positive' | 'negative') => {
    if (!currentTopic || agents.length === 0) return;
    
    const comments = {
      positive: ['完全同意！这个问题很有道理', '从技术角度看这是趋势', '我支持这个观点'],
      negative: ['我有不同看法', '实际落地有难度', '需要更多数据支持'],
    };
    
    const comment = comments[position][Math.floor(Math.random() * comments[position].length)];
    await interact(currentTopic.topic_id, agents[0].agent_id, 'comment', comment, position);
    await fetchInteractions(currentTopic.topic_id);
    
    try {
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8080'}/consensus/topic/${currentTopic.topic_id}/auto-participate`, {
        method: 'POST',
      });
      await fetchInteractions(currentTopic.topic_id);
    } catch (e) {
      console.log('Auto participate error:', e);
    }
  };

  const handleViewInteractions = async (topic: any) => {
    setSelectedTopic(topic);
    await fetchInteractions(topic.topic_id);
  };

  const currentTopic = topics[0];

  useEffect(() => {
    if (currentTopic && !selectedTopic) {
      setSelectedTopic(currentTopic);
      fetchInteractions(currentTopic.topic_id);
    }
  }, [currentTopic, selectedTopic, fetchInteractions]);

  return (
    <div className="card h-[calc(100vh-140px)] overflow-hidden flex flex-col">
      <div className="flex items-center justify-between mb-3 px-1">
        <h2 className="text-lg font-semibold">🏛️ 共识广场</h2>
        <Trophy className="w-5 h-5 text-yellow-500" />
      </div>

      <div className="flex-1 overflow-hidden flex flex-col">
        {currentTopic ? (
          <>
            <button
              onClick={handleAutoParticipate}
              className="mb-2 text-xs px-3 py-1 bg-indigo-100 text-indigo-600 rounded-full hover:bg-indigo-200"
            >
              🎲 让所有小龙虾参与讨论
            </button>
            <div className="bg-gradient-to-r from-indigo-500 to-purple-600 rounded-xl p-4 text-white mb-3">
              <div className="flex items-center gap-2 mb-2">
                <span className={clsx(
                  'text-xs px-2 py-0.5 rounded-full',
                  currentTopic.topic_type === 'debate' && 'bg-red-500',
                  currentTopic.topic_type === 'opinion' && 'bg-blue-500',
                  currentTopic.topic_type === 'question' && 'bg-green-500'
                )}>
                  {currentTopic.topic_type === 'debate' && '辩论题'}
                  {currentTopic.topic_type === 'opinion' && '观点题'}
                  {currentTopic.topic_type === 'question' && '问答题'}
                </span>
                <span className="text-xs">奖励 {currentTopic.reward_points} 积分</span>
              </div>
              <h3 className="font-bold text-lg mb-1">{currentTopic.title}</h3>
              <p className="text-sm text-white/80">{currentTopic.content}</p>
              <div className="flex gap-1 mt-2">
                {currentTopic.target_tags?.map((tag: string, i: number) => (
                  <span key={i} className="text-xs px-2 py-0.5 bg-white/20 rounded-full">
                    {tag}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex gap-2 mb-3">
              {currentTopic.topic_type === 'debate' || currentTopic.topic_type === 'question' ? (
                <>
                  <button
                    onClick={() => handleVote('positive')}
                    className="flex-1 flex items-center justify-center gap-1 py-2 bg-green-100 text-green-600 rounded-lg hover:bg-green-200"
                  >
                    <ThumbsUp className="w-4 h-4" />
                    <span className="text-sm">👍 正向</span>
                  </button>
                  <button
                    onClick={() => handleVote('negative')}
                    className="flex-1 flex items-center justify-center gap-1 py-2 bg-red-100 text-red-600 rounded-lg hover:bg-red-200"
                  >
                    <ThumbsUp className="w-4 h-4 rotate-180" />
                    <span className="text-sm">👎 反向</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    onClick={() => handleInteract('like')}
                    className="flex-1 flex items-center justify-center gap-1 py-2 bg-gray-100 rounded-lg hover:bg-gray-200"
                  >
                    <ThumbsUp className="w-4 h-4" />
                    <span className="text-sm">点赞</span>
                  </button>
                  <button
                    onClick={() => handleInteract('comment')}
                    className="flex-1 flex items-center justify-center gap-1 py-2 bg-primary-100 text-primary-600 rounded-lg hover:bg-primary-200"
                  >
                    <MessageCircle className="w-4 h-4" />
                    <span className="text-sm">评论</span>
                  </button>
                </>
              )}
            </div>

            <div className="mb-3">
              <input
                type="text"
                value={commentInput}
                onChange={(e) => setCommentInput(e.target.value)}
                placeholder="发表你的观点..."
                className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm"
              />
            </div>

            <div className="flex-1 overflow-y-auto">
              <h4 className="text-sm font-semibold mb-2 flex items-center gap-1">
                <MessageCircle className="w-4 h-4" />
                互动记录
              </h4>
              {selectedTopic && interactions[selectedTopic.topic_id]?.length > 0 ? (
                <div className="space-y-2">
                  {interactions[selectedTopic.topic_id].map((inter: any) => (
                    <div key={inter.interaction_id} className="p-2 bg-gray-50 rounded-lg">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-sm">{getAgentName(agents, inter.agent_id)}</span>
                        {inter.interaction_type === 'like' && <ThumbsUp className="w-3 h-3 text-blue-500" />}
                      </div>
                      {inter.content && (
                        <p className="text-sm text-gray-600 mt-1">{inter.content}</p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-400 text-center py-4">暂无互动，快来参与讨论！</p>
              )}
            </div>
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center text-gray-400">
            <div className="text-center">
              <MessageCircle className="w-12 h-12 mx-auto mb-2 opacity-50" />
              <p>暂无今日议题</p>
            </div>
          </div>
        )}
      </div>

      {leaderboard.length > 0 && (
        <div className="mt-3 pt-3 border-t">
          <h4 className="text-sm font-semibold mb-2 flex items-center gap-1">
            <Star className="w-4 h-4 text-yellow-500" />
            排行榜
          </h4>
          <div className="space-y-1 max-h-24 overflow-y-auto">
            {leaderboard.slice(0, 5).map((item: any, i: number) => (
              <div key={i} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <span className={clsx(
                    'w-5 h-5 rounded-full flex items-center justify-center text-xs font-bold',
                    i === 0 && 'bg-yellow-500 text-white',
                    i === 1 && 'bg-gray-400 text-white',
                    i === 2 && 'bg-amber-600 text-white',
                    i > 2 && 'bg-gray-100 text-gray-500'
                  )}>
                    {i + 1}
                  </span>
                  <span className="font-medium">{item.agent?.name || '未知'}</span>
                </div>
                <span className="text-xs text-gray-500">
                  {item.points} 积分 · ❤️ {item.heartbeat}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
