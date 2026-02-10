import { useState, useEffect } from 'react';
import { NodeCanvas } from './components/Canvas/NodeCanvas';
import { NodePalette } from './components/Panels/NodePalette';
import { PropertiesPanel } from './components/Panels/PropertiesPanel';
import { PreviewPanel } from './components/Panels/PreviewPanel';
import { useProjectStore, useGraphStore } from './store';

// Import domain nodes to register them
import './domains/engineering/nodes';

type RightPanelTab = 'properties' | 'preview';

function App() {
  const activeProject = useProjectStore((state) => state.getActiveProject());
  const selectedNodeId = useGraphStore((state) => state.selectedNodeId);
  const nodes = useGraphStore((state) => state.nodes);
  const [rightPanelTab, setRightPanelTab] = useState<RightPanelTab>('properties');

  // Auto-switch to preview when a node has results
  useEffect(() => {
    if (selectedNodeId) {
      const node = nodes.find((n) => n.id === selectedNodeId);
      if (node?.data.result) {
        setRightPanelTab('preview');
      }
    }
  }, [selectedNodeId, nodes]);

  return (
    <div className="flex flex-col h-screen w-screen bg-[#0f0f1a]">
      {/* Top bar */}
      <header className="flex items-center justify-between h-12 px-4 border-b border-[#3f3f5a] bg-[#1e1e2e]">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="text-xl">⬡</span>
            <span className="text-lg font-bold text-white">NodeForge</span>
          </div>

          {activeProject && (
            <>
              <span className="text-[#3f3f5a]">/</span>
              <span className="text-sm text-[#a1a1aa]">{activeProject.name}</span>
            </>
          )}
        </div>

        <div className="flex items-center gap-2">
          <DomainSelector />
        </div>
      </header>

      {/* Main content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left sidebar - Node Palette */}
        <aside className="w-[200px] border-r border-[#3f3f5a] bg-[#1e1e2e] flex flex-col">
          <NodePalette />
        </aside>

        {/* Center - Canvas */}
        <main className="flex-1 overflow-hidden">
          <NodeCanvas />
        </main>

        {/* Right sidebar - Properties/Preview Panel */}
        <aside className="w-[320px] border-l border-[#3f3f5a] bg-[#1e1e2e] flex flex-col">
          {/* Tab header */}
          <div className="flex border-b border-[#3f3f5a]">
            <button
              onClick={() => setRightPanelTab('properties')}
              className={`flex-1 px-4 py-2 text-sm font-medium transition-colors
                ${rightPanelTab === 'properties'
                  ? 'text-white border-b-2 border-[#6366f1]'
                  : 'text-[#71717a] hover:text-white'
                }`}
            >
              Properties
            </button>
            <button
              onClick={() => setRightPanelTab('preview')}
              className={`flex-1 px-4 py-2 text-sm font-medium transition-colors
                ${rightPanelTab === 'preview'
                  ? 'text-white border-b-2 border-[#6366f1]'
                  : 'text-[#71717a] hover:text-white'
                }`}
            >
              Preview
            </button>
          </div>

          {/* Panel content */}
          <div className="flex-1 overflow-hidden">
            {rightPanelTab === 'properties' ? (
              <PropertiesPanel />
            ) : (
              <PreviewPanel />
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}

function DomainSelector() {
  return (
    <div className="flex items-center gap-1">
      <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#2a2a3e] hover:bg-[#3f3f5a] text-white text-sm transition-colors">
        <span>🔧</span>
        <span>Engineering</span>
        <ChevronDownIcon />
      </button>
      <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md hover:bg-[#2a2a3e] text-[#a1a1aa] hover:text-white text-sm transition-colors">
        <span>🐉</span>
        <span>Worldbuilding</span>
      </button>
    </div>
  );
}

function ChevronDownIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
    </svg>
  );
}

export default App;
