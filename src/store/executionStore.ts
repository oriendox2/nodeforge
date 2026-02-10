import { create } from 'zustand';
import { NodeResult } from '../engine/types';

export type ExecutionStatus = 'idle' | 'running' | 'paused' | 'completed' | 'error';

interface ExecutionState {
  status: ExecutionStatus;
  executionQueue: string[];       // Node IDs in execution order
  currentNodeIndex: number;
  currentNodeId: string | null;
  results: Record<string, NodeResult>;  // Node ID -> result
  errors: Record<string, string>;       // Node ID -> error message
  startTime: number | null;
  endTime: number | null;

  // Actions
  startExecution: (queue: string[]) => void;
  pauseExecution: () => void;
  resumeExecution: () => void;
  stopExecution: () => void;
  completeExecution: () => void;

  setCurrentNode: (nodeId: string | null) => void;
  advanceToNextNode: () => string | null;
  setNodeResult: (nodeId: string, result: NodeResult) => void;
  setNodeError: (nodeId: string, error: string) => void;
  clearNodeResult: (nodeId: string) => void;

  getNodeResult: (nodeId: string) => NodeResult | undefined;
  isNodeExecuted: (nodeId: string) => boolean;
  reset: () => void;
}

export const useExecutionStore = create<ExecutionState>((set, get) => ({
  status: 'idle',
  executionQueue: [],
  currentNodeIndex: -1,
  currentNodeId: null,
  results: {},
  errors: {},
  startTime: null,
  endTime: null,

  startExecution: (queue) => {
    set({
      status: 'running',
      executionQueue: queue,
      currentNodeIndex: 0,
      currentNodeId: queue.length > 0 ? queue[0] : null,
      startTime: Date.now(),
      endTime: null,
      errors: {},
    });
  },

  pauseExecution: () => {
    set({ status: 'paused' });
  },

  resumeExecution: () => {
    set({ status: 'running' });
  },

  stopExecution: () => {
    set({
      status: 'idle',
      currentNodeIndex: -1,
      currentNodeId: null,
      endTime: Date.now(),
    });
  },

  completeExecution: () => {
    set({
      status: 'completed',
      currentNodeIndex: -1,
      currentNodeId: null,
      endTime: Date.now(),
    });
  },

  setCurrentNode: (nodeId) => {
    set({ currentNodeId: nodeId });
  },

  advanceToNextNode: () => {
    const { executionQueue, currentNodeIndex } = get();
    const nextIndex = currentNodeIndex + 1;

    if (nextIndex >= executionQueue.length) {
      set({
        currentNodeIndex: -1,
        currentNodeId: null,
      });
      return null;
    }

    const nextNodeId = executionQueue[nextIndex];
    set({
      currentNodeIndex: nextIndex,
      currentNodeId: nextNodeId,
    });
    return nextNodeId;
  },

  setNodeResult: (nodeId, result) => {
    set((state) => ({
      results: { ...state.results, [nodeId]: result },
    }));
  },

  setNodeError: (nodeId, error) => {
    set((state) => ({
      errors: { ...state.errors, [nodeId]: error },
    }));
  },

  clearNodeResult: (nodeId) => {
    set((state) => {
      const { [nodeId]: _, ...rest } = state.results;
      const { [nodeId]: __, ...restErrors } = state.errors;
      return { results: rest, errors: restErrors };
    });
  },

  getNodeResult: (nodeId) => {
    return get().results[nodeId];
  },

  isNodeExecuted: (nodeId) => {
    return nodeId in get().results;
  },

  reset: () => {
    set({
      status: 'idle',
      executionQueue: [],
      currentNodeIndex: -1,
      currentNodeId: null,
      results: {},
      errors: {},
      startTime: null,
      endTime: null,
    });
  },
}));
