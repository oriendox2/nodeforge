import { useMemo } from 'react';
import { nodeRegistry } from '../../engine/nodeRegistry';
import { NodeCategory, NODE_CATEGORY_COLORS } from '../../engine/types';

const CATEGORY_ORDER: NodeCategory[] = ['input', 'ai', 'transform', 'review', 'output'];

const CATEGORY_LABELS: Record<NodeCategory, string> = {
  input: 'Input',
  ai: 'AI',
  transform: 'Transform',
  review: 'Review',
  output: 'Output',
};

export function NodePalette() {
  const nodesByCategory = useMemo(() => {
    const grouped = new Map<NodeCategory, typeof nodes>();
    const nodes = nodeRegistry.getAll();

    CATEGORY_ORDER.forEach((category) => {
      grouped.set(category, []);
    });

    nodes.forEach((node) => {
      const categoryNodes = grouped.get(node.category) || [];
      categoryNodes.push(node);
      grouped.set(node.category, categoryNodes);
    });

    return grouped;
  }, []);

  const handleDragStart = (
    event: React.DragEvent,
    nodeType: string,
    nodeLabel: string
  ) => {
    event.dataTransfer.setData('application/nodeforge-node-type', nodeType);
    event.dataTransfer.setData('application/nodeforge-node-label', nodeLabel);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="px-3 py-2 border-b border-[#3f3f5a]">
        <h2 className="text-sm font-semibold text-white">Nodes</h2>
      </div>

      <div className="flex-1 overflow-y-auto p-2">
        {CATEGORY_ORDER.map((category) => {
          const nodes = nodesByCategory.get(category) || [];
          if (nodes.length === 0) return null;

          return (
            <div key={category} className="mb-4">
              <div className="flex items-center gap-2 mb-2 px-1">
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: NODE_CATEGORY_COLORS[category] }}
                />
                <span className="text-xs font-medium text-[#a1a1aa] uppercase tracking-wider">
                  {CATEGORY_LABELS[category]}
                </span>
              </div>

              <div className="space-y-1">
                {nodes.map((node) => (
                  <div
                    key={node.type}
                    draggable
                    onDragStart={(e) => handleDragStart(e, node.type, node.label)}
                    className="flex items-center gap-2 px-2 py-1.5 rounded-md cursor-grab
                               bg-[#2a2a3e] hover:bg-[#3f3f5a] border border-transparent
                               hover:border-[#3f3f5a] transition-colors"
                    title={node.description}
                  >
                    <span className="text-base">{node.icon}</span>
                    <span className="text-sm text-white truncate">{node.label}</span>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
