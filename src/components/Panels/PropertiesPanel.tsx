import { useCallback } from 'react';
import { useGraphStore } from '../../store';
import { nodeRegistry } from '../../engine/nodeRegistry';
import { ConfigField, NODE_CATEGORY_COLORS } from '../../engine/types';

export function PropertiesPanel() {
  const selectedNodeId = useGraphStore((state) => state.selectedNodeId);
  const nodes = useGraphStore((state) => state.nodes);
  const updateNodeConfig = useGraphStore((state) => state.updateNodeConfig);
  const removeNode = useGraphStore((state) => state.removeNode);

  const selectedNode = nodes.find((n) => n.id === selectedNodeId);
  const definition = selectedNode ? nodeRegistry.get(selectedNode.data.type) : null;

  const handleConfigChange = useCallback(
    (key: string, value: any) => {
      if (selectedNodeId) {
        updateNodeConfig(selectedNodeId, { [key]: value });
      }
    },
    [selectedNodeId, updateNodeConfig]
  );

  const handleDelete = useCallback(() => {
    if (selectedNodeId) {
      removeNode(selectedNodeId);
    }
  }, [selectedNodeId, removeNode]);

  if (!selectedNode || !definition) {
    return (
      <div className="flex flex-col h-full">
        <div className="px-4 py-3 border-b border-[#3f3f5a]">
          <h2 className="text-sm font-semibold text-white">Properties</h2>
        </div>
        <div className="flex-1 flex items-center justify-center p-4">
          <p className="text-sm text-[#71717a] text-center">
            Select a node to view its properties
          </p>
        </div>
      </div>
    );
  }

  const accentColor = NODE_CATEGORY_COLORS[definition.category];

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-4 py-3 border-b border-[#3f3f5a]">
        <div className="flex items-center gap-2">
          <div
            className="w-1 h-6 rounded-full"
            style={{ backgroundColor: accentColor }}
          />
          <div>
            <h2 className="text-sm font-semibold text-white flex items-center gap-2">
              <span>{definition.icon}</span>
              {definition.label}
            </h2>
            <p className="text-xs text-[#71717a]">{definition.description}</p>
          </div>
        </div>
      </div>

      {/* Config form */}
      <div className="flex-1 overflow-y-auto p-4">
        {definition.config.length === 0 ? (
          <p className="text-sm text-[#71717a]">No configuration options</p>
        ) : (
          <div className="space-y-4">
            {definition.config.map((field) => (
              <ConfigFieldInput
                key={field.key}
                field={field}
                value={selectedNode.data.config[field.key] ?? field.default ?? ''}
                onChange={(value) => handleConfigChange(field.key, value)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Footer actions */}
      <div className="px-4 py-3 border-t border-[#3f3f5a]">
        <button
          onClick={handleDelete}
          className="w-full px-3 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400
                     text-sm font-medium rounded-md transition-colors flex items-center justify-center gap-2"
        >
          <TrashIcon />
          Delete Node
        </button>
      </div>
    </div>
  );
}

interface ConfigFieldInputProps {
  field: ConfigField;
  value: any;
  onChange: (value: any) => void;
}

function ConfigFieldInput({ field, value, onChange }: ConfigFieldInputProps) {
  const baseInputClass = `
    w-full px-3 py-2 bg-[#2a2a3e] border border-[#3f3f5a] rounded-md
    text-sm text-white placeholder-[#71717a]
    focus:outline-none focus:border-[#6366f1] focus:ring-1 focus:ring-[#6366f1]
    transition-colors
  `;

  switch (field.type) {
    case 'text':
      return (
        <div>
          <label className="block text-xs font-medium text-[#a1a1aa] mb-1">
            {field.label}
          </label>
          <input
            type="text"
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            className={baseInputClass}
          />
        </div>
      );

    case 'textarea':
      return (
        <div>
          <label className="block text-xs font-medium text-[#a1a1aa] mb-1">
            {field.label}
          </label>
          <textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            rows={4}
            className={`${baseInputClass} resize-none`}
          />
        </div>
      );

    case 'select':
      return (
        <div>
          <label className="block text-xs font-medium text-[#a1a1aa] mb-1">
            {field.label}
          </label>
          <select
            value={value}
            onChange={(e) => onChange(e.target.value)}
            className={baseInputClass}
          >
            {field.options?.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>
      );

    case 'number':
      return (
        <div>
          <label className="block text-xs font-medium text-[#a1a1aa] mb-1">
            {field.label}
          </label>
          <input
            type="number"
            value={value}
            onChange={(e) => onChange(Number(e.target.value))}
            placeholder={field.placeholder}
            className={baseInputClass}
          />
        </div>
      );

    case 'boolean':
      return (
        <div className="flex items-center justify-between">
          <label className="text-sm text-[#a1a1aa]">{field.label}</label>
          <button
            onClick={() => onChange(!value)}
            className={`
              relative w-11 h-6 rounded-full transition-colors
              ${value ? 'bg-[#6366f1]' : 'bg-[#3f3f5a]'}
            `}
          >
            <span
              className={`
                absolute top-1 w-4 h-4 rounded-full bg-white transition-transform
                ${value ? 'translate-x-6' : 'translate-x-1'}
              `}
            />
          </button>
        </div>
      );

    case 'file':
      return (
        <div>
          <label className="block text-xs font-medium text-[#a1a1aa] mb-1">
            {field.label}
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              value={value}
              onChange={(e) => onChange(e.target.value)}
              placeholder={field.placeholder}
              className={`${baseInputClass} flex-1`}
              readOnly
            />
            <button
              onClick={() => {
                // TODO: Open file picker via Tauri
                console.log('Open file picker');
              }}
              className="px-3 py-2 bg-[#3f3f5a] hover:bg-[#4f4f6a] text-white
                         text-sm rounded-md transition-colors"
            >
              Browse
            </button>
          </div>
        </div>
      );

    default:
      return null;
  }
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
