import { NodeDefinition, NODE_CATEGORY_COLORS } from '../../engine/types';
import { registerNodes } from '../../engine/nodeRegistry';

// Engineering domain nodes
const engineeringNodes: NodeDefinition[] = [
  // DXF Parser Node
  {
    type: 'dxf-parser',
    category: 'transform',
    label: 'DXF Parser',
    description: 'Parse DXF electrical schematic files',
    icon: '📐',
    color: NODE_CATEGORY_COLORS.transform,
    inputs: [
      { id: 'dxf_file', label: 'DXF File', dataType: 'file', required: true },
    ],
    outputs: [
      { id: 'parsed_data', label: 'Parsed Data', dataType: 'json', required: false },
      { id: 'summary', label: 'Summary', dataType: 'text', required: false },
    ],
    config: [],
  },

  // I/O Extractor Node
  {
    type: 'io-extract',
    category: 'ai',
    label: 'I/O Extractor',
    description: 'Extract PLC I/O allocation table from schematic data',
    icon: '📊',
    color: NODE_CATEGORY_COLORS.ai,
    inputs: [
      { id: 'schematic_data', label: 'Schematic Data', dataType: 'json', required: true },
      { id: 'process_desc', label: 'Process Description', dataType: 'text', required: false },
    ],
    outputs: [
      { id: 'io_table', label: 'I/O Table', dataType: 'table', required: false },
      { id: 'io_json', label: 'I/O JSON', dataType: 'json', required: false },
    ],
    config: [
      {
        key: 'plcModel',
        label: 'PLC Model',
        type: 'select',
        options: [
          { label: 'Siemens S7-1200', value: 's7-1200' },
          { label: 'Siemens S7-1500', value: 's7-1500' },
          { label: 'Siemens S7-300', value: 's7-300' },
          { label: 'Other', value: 'other' },
        ],
        default: 's7-1200',
      },
    ],
  },

  // SCL Code Generator Node
  {
    type: 'scl-gen',
    category: 'ai',
    label: 'SCL Generator',
    description: 'Generate Siemens SCL code from I/O table',
    icon: '⚙️',
    color: NODE_CATEGORY_COLORS.ai,
    inputs: [
      { id: 'io_table', label: 'I/O Table', dataType: 'json', required: true },
      { id: 'process_desc', label: 'Process Description', dataType: 'text', required: false },
    ],
    outputs: [
      { id: 'scl_code', label: 'SCL Code', dataType: 'code', required: false },
    ],
    config: [
      { key: 'includeComments', label: 'Include Comments', type: 'boolean', default: true },
      { key: 'language', label: 'Comment Language', type: 'select', options: [
        { label: 'English', value: 'en' },
        { label: 'Chinese', value: 'zh' },
        { label: 'Both', value: 'both' },
      ], default: 'both' },
    ],
  },

  // Component Analyzer Node
  {
    type: 'component-analyze',
    category: 'ai',
    label: 'Component Analyzer',
    description: 'Analyze electrical components and their relationships',
    icon: '🔌',
    color: NODE_CATEGORY_COLORS.ai,
    inputs: [
      { id: 'schematic_data', label: 'Schematic Data', dataType: 'json', required: true },
    ],
    outputs: [
      { id: 'components', label: 'Components', dataType: 'json', required: false },
      { id: 'wiring', label: 'Wiring', dataType: 'json', required: false },
    ],
    config: [],
  },

  // SCL Export Node
  {
    type: 'scl-export',
    category: 'output',
    label: 'SCL Export',
    description: 'Export SCL code to file for TIA Portal',
    icon: '💾',
    color: NODE_CATEGORY_COLORS.output,
    inputs: [
      { id: 'scl_code', label: 'SCL Code', dataType: 'code', required: true },
    ],
    outputs: [],
    config: [
      { key: 'fileName', label: 'File Name', type: 'text', placeholder: 'Main.scl' },
      { key: 'encoding', label: 'Encoding', type: 'select', options: [
        { label: 'UTF-8', value: 'utf-8' },
        { label: 'UTF-16', value: 'utf-16' },
      ], default: 'utf-8' },
    ],
  },
];

// Register all engineering nodes
export function initEngineeringDomain(): void {
  registerNodes(engineeringNodes);
}

// Auto-initialize when module is imported
initEngineeringDomain();
