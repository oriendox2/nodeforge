import { memo } from 'react';
import { Handle, Position, type NodeProps } from '@xyflow/react';
import { NodeState, NodeCategory, NODE_CATEGORY_COLORS } from '../../engine/types';
import { nodeRegistry } from '../../engine/nodeRegistry';
import { type GraphNode } from '../../store';

export const BaseNode = memo(function BaseNode({ data, selected }: NodeProps<GraphNode>) {
  const { type, label, state } = data;

  // Get node definition from registry
  const definition = nodeRegistry.get(type);
  const category: NodeCategory = definition?.category || 'transform';
  const accentColor = definition?.color || NODE_CATEGORY_COLORS[category];
  const icon = definition?.icon || '🔧';

  const inputs = definition?.inputs || [];
  const outputs = definition?.outputs || [];

  return (
    <div
      className={`
        relative min-w-[180px] rounded-lg overflow-hidden
        bg-[#1e1e2e] border-2 transition-all duration-200
        ${selected ? 'border-white shadow-lg shadow-white/10' : 'border-[#3f3f5a]'}
        ${state === 'running' ? 'animate-pulse' : ''}
      `}
    >
      {/* Accent bar */}
      <div
        className="absolute left-0 top-0 bottom-0 w-1"
        style={{ backgroundColor: accentColor }}
      />

      {/* Header */}
      <div className="flex items-center gap-2 px-3 py-2 border-b border-[#3f3f5a]">
        <span className="text-base">{icon}</span>
        <span className="text-sm font-medium text-white truncate flex-1">
          {label}
        </span>
        <StatusIndicator state={state} />
      </div>

      {/* Body with ports */}
      <div className="px-3 py-2 min-h-[40px]">
        {/* Input ports */}
        {inputs.map((input, index) => (
          <div
            key={input.id}
            className="flex items-center gap-2 text-xs text-[#a1a1aa] py-1"
          >
            <Handle
              type="target"
              position={Position.Left}
              id={input.id}
              className="!w-3 !h-3 !border-2 !border-[#3f3f5a] !bg-[#2a2a3e]"
              style={{
                top: `${52 + index * 24}px`,
                borderColor: getDataTypeColor(input.dataType),
              }}
            />
            <span className="ml-2">{input.label}</span>
            {input.required && <span className="text-red-400">*</span>}
          </div>
        ))}

        {/* Output ports */}
        {outputs.map((output, index) => (
          <div
            key={output.id}
            className="flex items-center justify-end gap-2 text-xs text-[#a1a1aa] py-1"
          >
            <span className="mr-2">{output.label}</span>
            <Handle
              type="source"
              position={Position.Right}
              id={output.id}
              className="!w-3 !h-3 !border-2 !border-[#3f3f5a] !bg-[#2a2a3e]"
              style={{
                top: `${52 + index * 24}px`,
                borderColor: getDataTypeColor(output.dataType),
              }}
            />
          </div>
        ))}

        {/* Fallback handles if no ports defined */}
        {inputs.length === 0 && outputs.length === 0 && (
          <>
            <Handle
              type="target"
              position={Position.Left}
              className="!w-3 !h-3 !border-2 !border-[#3f3f5a] !bg-[#2a2a3e]"
            />
            <Handle
              type="source"
              position={Position.Right}
              className="!w-3 !h-3 !border-2 !border-[#3f3f5a] !bg-[#2a2a3e]"
            />
          </>
        )}
      </div>
    </div>
  );
});

function StatusIndicator({ state }: { state: NodeState }) {
  const config = {
    idle: { color: '#71717a', icon: '○' },
    running: { color: '#3b82f6', icon: '⟳' },
    completed: { color: '#10b981', icon: '✓' },
    error: { color: '#ef4444', icon: '✗' },
    awaiting_review: { color: '#f97316', icon: '⏸' },
  };

  const { color, icon } = config[state];

  return (
    <span
      className={`text-sm font-bold ${state === 'running' ? 'animate-spin' : ''}`}
      style={{ color }}
    >
      {icon}
    </span>
  );
}

function getDataTypeColor(dataType: string): string {
  const colors: Record<string, string> = {
    file: '#94a3b8',
    table: '#22c55e',
    text: '#f472b6',
    code: '#fbbf24',
    json: '#60a5fa',
    image: '#c084fc',
    entities: '#2dd4bf',
    any: '#9ca3af',
  };
  return colors[dataType] || colors.any;
}
