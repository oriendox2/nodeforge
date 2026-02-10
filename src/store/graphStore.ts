import { create } from 'zustand';
import { v4 as uuidv4 } from 'uuid';
import {
  Node,
  Edge,
  Connection,
  addEdge,
  applyNodeChanges,
  applyEdgeChanges,
  NodeChange,
  EdgeChange,
} from '@xyflow/react';
import { EdgeData, NodeState, NodeResult, DATA_TYPE_COMPATIBILITY, DataType } from '../engine/types';

// Use the base Node type with our custom data
export type GraphNode = Node<{
  type: string;
  label: string;
  config: Record<string, any>;
  state: NodeState;
  result?: NodeResult;
}>;

// Use the base Edge type with our custom data
export type GraphEdge = Edge<EdgeData>;

interface GraphState {
  nodes: GraphNode[];
  edges: GraphEdge[];
  selectedNodeId: string | null;

  // Actions
  addNode: (type: string, label: string, position: { x: number; y: number }, config?: Record<string, any>) => string;
  removeNode: (id: string) => void;
  updateNodeConfig: (id: string, config: Record<string, any>) => void;
  updateNodeState: (id: string, state: NodeState) => void;
  updateNodeResult: (id: string, result: NodeResult) => void;
  setSelectedNode: (id: string | null) => void;

  onNodesChange: (changes: NodeChange<GraphNode>[]) => void;
  onEdgesChange: (changes: EdgeChange<GraphEdge>[]) => void;
  onConnect: (connection: Connection) => boolean;

  clearGraph: () => void;
  loadGraph: (nodes: GraphNode[], edges: GraphEdge[]) => void;

  // Helpers
  getNode: (id: string) => GraphNode | undefined;
  getEdge: (id: string) => GraphEdge | undefined;
  getIncomingEdges: (nodeId: string) => GraphEdge[];
  getOutgoingEdges: (nodeId: string) => GraphEdge[];
}

export const useGraphStore = create<GraphState>((set, get) => ({
  nodes: [],
  edges: [],
  selectedNodeId: null,

  addNode: (type, label, position, config = {}) => {
    const id = uuidv4();
    const newNode: GraphNode = {
      id,
      type: 'custom', // We use a custom node type for all nodes
      position,
      data: {
        type,
        label,
        config,
        state: 'idle',
      },
    };

    set((state) => ({
      nodes: [...state.nodes, newNode],
    }));

    return id;
  },

  removeNode: (id) => {
    set((state) => ({
      nodes: state.nodes.filter((node) => node.id !== id),
      edges: state.edges.filter(
        (edge) => edge.source !== id && edge.target !== id
      ),
      selectedNodeId: state.selectedNodeId === id ? null : state.selectedNodeId,
    }));
  },

  updateNodeConfig: (id, config) => {
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id
          ? { ...node, data: { ...node.data, config: { ...node.data.config, ...config } } }
          : node
      ),
    }));
  },

  updateNodeState: (id, nodeState) => {
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id
          ? { ...node, data: { ...node.data, state: nodeState } }
          : node
      ),
    }));
  },

  updateNodeResult: (id, result) => {
    set((state) => ({
      nodes: state.nodes.map((node) =>
        node.id === id
          ? { ...node, data: { ...node.data, result, state: result.error ? 'error' : 'completed' } }
          : node
      ),
    }));
  },

  setSelectedNode: (id) => {
    set({ selectedNodeId: id });
  },

  onNodesChange: (changes) => {
    set((state) => ({
      nodes: applyNodeChanges(changes, state.nodes),
    }));
  },

  onEdgesChange: (changes) => {
    set((state) => ({
      edges: applyEdgeChanges(changes, state.edges),
    }));
  },

  onConnect: (connection) => {
    // Validate connection based on port compatibility
    // For now, we accept all connections. Full validation will be added later.
    const newEdge: GraphEdge = {
      id: uuidv4(),
      source: connection.source!,
      target: connection.target!,
      sourceHandle: connection.sourceHandle,
      targetHandle: connection.targetHandle,
      data: {
        sourcePortId: connection.sourceHandle || 'output',
        targetPortId: connection.targetHandle || 'input',
        dataType: 'any' as DataType,
      },
    };

    set((state) => ({
      edges: addEdge(newEdge, state.edges),
    }));

    return true;
  },

  clearGraph: () => {
    set({ nodes: [], edges: [], selectedNodeId: null });
  },

  loadGraph: (nodes, edges) => {
    set({ nodes, edges, selectedNodeId: null });
  },

  getNode: (id) => {
    return get().nodes.find((node) => node.id === id);
  },

  getEdge: (id) => {
    return get().edges.find((edge) => edge.id === id);
  },

  getIncomingEdges: (nodeId) => {
    return get().edges.filter((edge) => edge.target === nodeId);
  },

  getOutgoingEdges: (nodeId) => {
    return get().edges.filter((edge) => edge.source === nodeId);
  },
}));

// Validate edge compatibility
export function isConnectionValid(
  sourceType: DataType,
  targetType: DataType
): boolean {
  const compatible = DATA_TYPE_COMPATIBILITY[sourceType] || [];
  return compatible.includes(targetType) || targetType === 'any';
}
