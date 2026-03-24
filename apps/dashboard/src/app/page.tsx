'use client';

import { useEffect, useState } from 'react';
import { useAgentStore } from '@/store/agentStore';
import { AgentList } from '@/components/AgentList';
import { TaskPanel } from '@/components/TaskPanel';
import { NetworkGraph } from '@/components/NetworkGraph';
import { AgentPond } from '@/components/AgentPond';
import { ConsensusPanel } from '@/components/ConsensusPanel';
import { Header } from '@/components/Header';
import { clsx } from 'clsx';

export default function Home() {
  const { connect, disconnect } = useAgentStore();
  const [view, setView] = useState<'pond' | 'network'>('pond');
  const [rightPanel, setRightPanel] = useState<'task' | 'consensus'>('task');

  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  return (
    <div className="min-h-screen">
      <Header />

      <main className="container mx-auto px-4 py-6">
        <div className="grid grid-cols-12 gap-6">
          {/* 左侧：Agent 列表 */}
          <div className="col-span-3">
            <AgentList />
          </div>

          {/* 中间：龙虾池塘 / 网络拓扑 */}
          <div className="col-span-6">
            <div className="mb-2 flex gap-2">
              <button
                onClick={() => setView('pond')}
                className={clsx(
                  'px-3 py-1 rounded-md text-sm font-medium transition-colors',
                  view === 'pond' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                )}
              >
                🐲 龙虾池塘
              </button>
              <button
                onClick={() => setView('network')}
                className={clsx(
                  'px-3 py-1 rounded-md text-sm font-medium transition-colors',
                  view === 'network' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                )}
              >
                🌐 网络拓扑
              </button>
            </div>
            {view === 'pond' ? <AgentPond /> : <NetworkGraph />}
          </div>

          {/* 右侧：任务面板 / 共识广场 */}
          <div className="col-span-3">
            <div className="mb-2 flex gap-2">
              <button
                onClick={() => setRightPanel('task')}
                className={clsx(
                  'px-3 py-1 rounded-md text-sm font-medium transition-colors',
                  rightPanel === 'task' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                )}
              >
                📊 任务监控
              </button>
              <button
                onClick={() => setRightPanel('consensus')}
                className={clsx(
                  'px-3 py-1 rounded-md text-sm font-medium transition-colors',
                  rightPanel === 'consensus' ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                )}
              >
                🏛️ 共识广场
              </button>
            </div>
            {rightPanel === 'task' ? <TaskPanel /> : <ConsensusPanel />}
          </div>
        </div>
      </main>
    </div>
  );
}
