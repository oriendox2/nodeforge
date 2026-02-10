import { NodeDefinition, NodeCategory, NODE_CATEGORY_COLORS } from './types';

// Node registry - stores all registered node definitions
class NodeRegistry {
  private definitions: Map<string, NodeDefinition> = new Map();

  register(definition: NodeDefinition): void {
    this.definitions.set(definition.type, definition);
  }

  get(type: string): NodeDefinition | undefined {
    return this.definitions.get(type);
  }

  getAll(): NodeDefinition[] {
    return Array.from(this.definitions.values());
  }

  getByCategory(category: NodeCategory): NodeDefinition[] {
    return this.getAll().filter((def) => def.category === category);
  }

  has(type: string): boolean {
    return this.definitions.has(type);
  }
}

export const nodeRegistry = new NodeRegistry();

// Register default nodes
const defaultNodes: NodeDefinition[] = [
  // Input nodes
  {
    type: 'file-input',
    category: 'input',
    label: 'File Input',
    description: 'Import a file from the filesystem',
    icon: '📁',
    color: NODE_CATEGORY_COLORS.input,
    inputs: [],
    outputs: [
      { id: 'file', label: 'File', dataType: 'file', required: false },
    ],
    config: [
      { key: 'filePath', label: 'File Path', type: 'file', placeholder: 'Select a file...' },
    ],
  },
  {
    type: 'text-input',
    category: 'input',
    label: 'Text Input',
    description: 'Enter text or paste content',
    icon: '📝',
    color: NODE_CATEGORY_COLORS.input,
    inputs: [],
    outputs: [
      { id: 'text', label: 'Text', dataType: 'text', required: false },
    ],
    config: [
      { key: 'content', label: 'Content', type: 'textarea', placeholder: 'Enter text...' },
    ],
  },

  // AI nodes
  {
    type: 'ai-prompt',
    category: 'ai',
    label: 'AI Prompt',
    description: 'Process input with Claude AI',
    icon: '🤖',
    color: NODE_CATEGORY_COLORS.ai,
    inputs: [
      { id: 'input', label: 'Input', dataType: 'any', required: true },
    ],
    outputs: [
      { id: 'output', label: 'Output', dataType: 'text', required: false },
    ],
    config: [
      { key: 'systemPrompt', label: 'System Prompt', type: 'textarea', placeholder: 'You are a helpful assistant...' },
      { key: 'userPrompt', label: 'User Prompt', type: 'textarea', placeholder: 'Process the input and...' },
      {
        key: 'model',
        label: 'Model',
        type: 'select',
        options: [
          { label: 'Claude Sonnet', value: 'claude-sonnet-4-20250514' },
          { label: 'Claude Opus', value: 'claude-opus-4-20250514' },
          { label: 'Claude Haiku', value: 'claude-3-haiku-20240307' },
        ],
        default: 'claude-sonnet-4-20250514',
      },
    ],
  },

  // Transform nodes
  {
    type: 'json-parse',
    category: 'transform',
    label: 'JSON Parse',
    description: 'Parse JSON from text',
    icon: '{ }',
    color: NODE_CATEGORY_COLORS.transform,
    inputs: [
      { id: 'text', label: 'Text', dataType: 'text', required: true },
    ],
    outputs: [
      { id: 'json', label: 'JSON', dataType: 'json', required: false },
    ],
    config: [],
  },
  {
    type: 'text-template',
    category: 'transform',
    label: 'Text Template',
    description: 'Format text with a template',
    icon: '📋',
    color: NODE_CATEGORY_COLORS.transform,
    inputs: [
      { id: 'data', label: 'Data', dataType: 'json', required: true },
    ],
    outputs: [
      { id: 'text', label: 'Text', dataType: 'text', required: false },
    ],
    config: [
      { key: 'template', label: 'Template', type: 'textarea', placeholder: 'Hello {{name}}!' },
    ],
  },

  // Review nodes
  {
    type: 'review',
    category: 'review',
    label: 'Review',
    description: 'Review and approve AI output',
    icon: '👁️',
    color: NODE_CATEGORY_COLORS.review,
    inputs: [
      { id: 'input', label: 'Input', dataType: 'any', required: true },
    ],
    outputs: [
      { id: 'approved', label: 'Approved', dataType: 'any', required: false },
    ],
    config: [
      { key: 'autoApprove', label: 'Auto Approve', type: 'boolean', default: false },
    ],
  },

  // Output nodes
  {
    type: 'file-output',
    category: 'output',
    label: 'File Output',
    description: 'Save output to a file',
    icon: '💾',
    color: NODE_CATEGORY_COLORS.output,
    inputs: [
      { id: 'content', label: 'Content', dataType: 'any', required: true },
    ],
    outputs: [],
    config: [
      { key: 'fileName', label: 'File Name', type: 'text', placeholder: 'output.txt' },
      {
        key: 'format',
        label: 'Format',
        type: 'select',
        options: [
          { label: 'Plain Text', value: 'txt' },
          { label: 'JSON', value: 'json' },
          { label: 'Markdown', value: 'md' },
          { label: 'Code', value: 'code' },
        ],
        default: 'txt',
      },
    ],
  },
  {
    type: 'display',
    category: 'output',
    label: 'Display',
    description: 'Display output in preview panel',
    icon: '🖥️',
    color: NODE_CATEGORY_COLORS.output,
    inputs: [
      { id: 'content', label: 'Content', dataType: 'any', required: true },
    ],
    outputs: [],
    config: [],
  },
];

// Register all default nodes
defaultNodes.forEach((node) => nodeRegistry.register(node));

// Export for domain-specific node registration
export function registerNodes(nodes: NodeDefinition[]): void {
  nodes.forEach((node) => nodeRegistry.register(node));
}
