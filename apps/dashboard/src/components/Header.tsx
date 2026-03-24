'use client';
import { useState } from 'react';
import { Network, Plus, X } from 'lucide-react';
import { useAgentStore } from '@/store/agentStore';

export function Header() {
  const { createAgent } = useAgentStore();
  const [showModal, setShowModal] = useState(false);
  const [formData, setFormData] = useState({
    name: '',
    env_type: 'local' as 'local' | 'cloud' | 'third',
    endpoint: '',
    capabilities: '',
  });

  const handleRegisterAgent = async () => {
    const agent = {
      name: formData.name || `Agent-${Date.now()}`,
      status: 'online' as const,
      env_type: formData.env_type,
      endpoint: formData.endpoint,
      capabilities: formData.capabilities.split(',').map(c => c.trim()).filter(Boolean),
    };
    await createAgent(agent);
    setShowModal(false);
    setFormData({ name: '', env_type: 'local', endpoint: '', capabilities: '' });
  };

  return (
    <>
      <header className="bg-white border-b border-gray-200">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Network className="w-8 h-8 text-primary-600" />
            <h1 className="text-xl font-bold text-gray-900">Agent Network</h1>
            <span className="text-sm text-gray-400">— 搭建小龙虾间通信的桥梁</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="text-sm text-gray-500">AI Agent 协作平台</span>
            <button 
              onClick={() => setShowModal(true)}
              className="btn-primary flex items-center gap-2"
            >
              <Plus className="w-4 h-4" />
              注册 Agent
            </button>
          </div>
        </div>
      </header>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">注册 Agent</h2>
              <button onClick={() => setShowModal(false)} className="text-gray-400 hover:text-gray-600">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">名称</label>
                <input
                  type="text"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  placeholder="Agent-001"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">类型</label>
                <select
                  value={formData.env_type}
                  onChange={(e) => setFormData({ ...formData, env_type: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                >
                  <option value="local">本地 (Local)</option>
                  <option value="cloud">云端 (Cloud)</option>
                  <option value="third">第三方 (Third-party)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Endpoint URL
                  <span className="text-gray-400 text-xs ml-2">(云端/第三方必填)</span>
                </label>
                <input
                  type="text"
                  value={formData.endpoint}
                  onChange={(e) => setFormData({ ...formData, endpoint: e.target.value })}
                  placeholder="https://openclaw.example.com/api/agent"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">能力 (用逗号分隔)</label>
                <input
                  type="text"
                  value={formData.capabilities}
                  onChange={(e) => setFormData({ ...formData, capabilities: e.target.value })}
                  placeholder="web_search, code_execution, file_read"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary-500"
                />
              </div>
            </div>

            <div className="mt-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-xs text-blue-700">
                💡 提示：注册后可通过 Gateway 与其他小龙虾通信，
                通信历史会自动记录，可随时查询与哪些小龙虾有过交流。
              </p>
            </div>

            <div className="mt-6 flex justify-end gap-3">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-md"
              >
                取消
              </button>
              <button
                onClick={handleRegisterAgent}
                className="px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"
              >
                注册
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
