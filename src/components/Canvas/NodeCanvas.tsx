import { useCallback, useRef } from 'react';
import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  BackgroundVariant,
  ReactFlowProvider,
  useReactFlow,
  type OnConnect,
  type NodeTypes,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { useGraphStore, type GraphNode } from '../../store';
import { BaseNode } from '../Nodes/BaseNode';
import { CanvasToolbar } from './CanvasToolbar';

// Register custom node types
const nodeTypes: NodeTypes = {
  custom: BaseNode,
};

function NodeCanvasInner() {
  const reactFlowWrapper = useRef<HTMLDivElement>(null);
  const { screenToFlowPosition } = useReactFlow();

  const nodes = useGraphStore((state) => state.nodes);
  const edges = useGraphStore((state) => state.edges);
  const onNodesChange = useGraphStore((state) => state.onNodesChange);
  const onEdgesChange = useGraphStore((state) => state.onEdgesChange);
  const onConnect = useGraphStore((state) => state.onConnect);
  const setSelectedNode = useGraphStore((state) => state.setSelectedNode);
  const addNode = useGraphStore((state) => state.addNode);

  const handleConnect: OnConnect = useCallback(
    (connection) => {
      onConnect(connection);
    },
    [onConnect]
  );

  const handleNodeClick = useCallback(
    (_: React.MouseEvent, node: GraphNode) => {
      setSelectedNode(node.id);
    },
    [setSelectedNode]
  );

  const handlePaneClick = useCallback(() => {
    setSelectedNode(null);
  }, [setSelectedNode]);

  // Handle drag and drop from palette
  const handleDragOver = useCallback((event: React.DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback(
    (event: React.DragEvent) => {
      event.preventDefault();

      const nodeType = event.dataTransfer.getData('application/nodeforge-node-type');
      const nodeLabel = event.dataTransfer.getData('application/nodeforge-node-label');

      if (!nodeType || !nodeLabel) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      addNode(nodeType, nodeLabel, position);
    },
    [screenToFlowPosition, addNode]
  );

  return (
    <div className="flex flex-col h-full w-full" ref={reactFlowWrapper}>
      <CanvasToolbar />
      <div className="flex-1 relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={handleConnect}
          onNodeClick={handleNodeClick}
          onPaneClick={handlePaneClick}
          onDragOver={handleDragOver}
          onDrop={handleDrop}
          nodeTypes={nodeTypes}
          fitView
          snapToGrid
          snapGrid={[16, 16]}
          deleteKeyCode={['Backspace', 'Delete']}
          proOptions={{ hideAttribution: true }}
          defaultEdgeOptions={{
            type: 'smoothstep',
            animated: true,
            style: { stroke: '#6366f1', strokeWidth: 2 },
          }}
        >
          <Background
            variant={BackgroundVariant.Dots}
            gap={16}
            size={1}
            color="#3f3f5a"
          />
          <Controls
            position="bottom-left"
            style={{
              display: 'flex',
              flexDirection: 'row',
              gap: '4px',
            }}
          />
          <MiniMap
            position="bottom-right"
            nodeColor={(node) => {
              const data = node.data as GraphNode['data'];
              switch (data?.state) {
                case 'running':
                  return '#3b82f6';
                case 'completed':
                  return '#10b981';
                case 'error':
                  return '#ef4444';
                case 'awaiting_review':
                  return '#f97316';
                default:
                  return '#6366f1';
              }
            }}
            maskColor="rgba(0, 0, 0, 0.7)"
          />
        </ReactFlow>
      </div>
    </div>
  );
}

export function NodeCanvas() {
  return (
    <ReactFlowProvider>
      <NodeCanvasInner />
    </ReactFlowProvider>
  );
}
