import { useCallback } from 'react';
import { useGraphStore, useExecutionStore } from '../../store';
import { executeWorkflow } from '../../engine/executor';

export function CanvasToolbar() {
  const nodes = useGraphStore((state) => state.nodes);
  const edges = useGraphStore((state) => state.edges);
  const clearGraph = useGraphStore((state) => state.clearGraph);
  const updateNodeState = useGraphStore((state) => state.updateNodeState);

  const status = useExecutionStore((state) => state.status);
  const stopExecution = useExecutionStore((state) => state.stopExecution);
  const reset = useExecutionStore((state) => state.reset);

  const handleRun = useCallback(async () => {
    if (nodes.length === 0) return;

    try {
      await executeWorkflow();
    } catch (error) {
      console.error('Workflow execution failed:', error);
    }
  }, [nodes]);

  const handleStop = useCallback(() => {
    stopExecution();
    // Reset all node states to idle
    nodes.forEach((node) => {
      updateNodeState(node.id, 'idle');
    });
  }, [nodes, stopExecution, updateNodeState]);

  const handleClear = useCallback(() => {
    clearGraph();
    reset();
  }, [clearGraph, reset]);

  const isRunning = status === 'running';

  return (
    <div className="flex items-center justify-between px-4 py-2 border-b border-[#3f3f5a] bg-[#1e1e2e]">
      <div className="flex items-center gap-2">
        <span className="text-sm text-[#a1a1aa]">
          {nodes.length} node{nodes.length !== 1 ? 's' : ''}
        </span>
        <span className="text-[#3f3f5a]">|</span>
        <span className="text-sm text-[#a1a1aa]">
          {edges.length} edge{edges.length !== 1 ? 's' : ''}
        </span>
      </div>

      <div className="flex items-center gap-2">
        {isRunning ? (
          <button
            onClick={handleStop}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-md transition-colors"
          >
            <StopIcon />
            Stop
          </button>
        ) : (
          <button
            onClick={handleRun}
            disabled={nodes.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 disabled:bg-gray-600 disabled:cursor-not-allowed text-white text-sm font-medium rounded-md transition-colors"
          >
            <PlayIcon />
            Run
          </button>
        )}

        <button
          onClick={handleClear}
          disabled={isRunning}
          className="flex items-center gap-1.5 px-3 py-1.5 bg-[#2a2a3e] hover:bg-[#3f3f5a] disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-medium rounded-md transition-colors"
        >
          <TrashIcon />
          Clear
        </button>
      </div>
    </div>
  );
}

function PlayIcon() {
  return (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function StopIcon() {
  return (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
      <path
        fillRule="evenodd"
        d="M10 18a8 8 0 100-16 8 8 0 000 16zM8 7a1 1 0 00-1 1v4a1 1 0 001 1h4a1 1 0 001-1V8a1 1 0 00-1-1H8z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function TrashIcon() {
  return (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
      />
    </svg>
  );
}
