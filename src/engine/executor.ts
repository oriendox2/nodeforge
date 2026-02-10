import { GraphNode, GraphEdge, useGraphStore, useExecutionStore } from '../store';
import { NodeResult } from './types';
import { nodeRegistry } from './nodeRegistry';
import { topologicalSort } from './topology';
import { executeAINode } from '../lib/claude';
import { parseDxf, extractPLCLabels } from '../lib/parsers/dxf';
import {
  IO_EXTRACTOR_PROMPT,
  SCL_GENERATOR_PROMPT,
  COMPONENT_ANALYZER_PROMPT,
} from '../domains/engineering/prompts';

// Node executor functions by type
type NodeExecutor = (
  node: GraphNode,
  inputs: Record<string, any>,
  config: Record<string, any>
) => Promise<NodeResult>;

const executors: Record<string, NodeExecutor> = {
  // Input nodes
  'file-input': async (_node, _inputs, config) => {
    // For now, return the file path as a file reference
    // In a real implementation, this would read the file via Tauri
    return {
      data: {
        file: {
          path: config.filePath || '',
          name: config.filePath?.split('/').pop() || 'unknown',
          size: 0,
          mimeType: 'application/octet-stream',
        },
      },
      timestamp: Date.now(),
    };
  },

  'text-input': async (_node, _inputs, config) => {
    return {
      data: {
        text: config.content || '',
      },
      timestamp: Date.now(),
    };
  },

  // Transform nodes
  'json-parse': async (_node, inputs, _config) => {
    const text = inputs.text || '';
    try {
      const json = JSON.parse(text);
      return {
        data: { json },
        timestamp: Date.now(),
      };
    } catch (error) {
      return {
        data: {},
        timestamp: Date.now(),
        error: `Failed to parse JSON: ${error}`,
      };
    }
  },

  'text-template': async (_node, inputs, config) => {
    const data = inputs.data || {};
    let template = config.template || '';

    // Simple template replacement
    for (const [key, value] of Object.entries(data)) {
      template = template.replace(new RegExp(`{{${key}}}`, 'g'), String(value));
    }

    return {
      data: { text: template },
      timestamp: Date.now(),
    };
  },

  // DXF Parser
  'dxf-parser': async (_node, inputs, _config) => {
    const file = inputs.dxf_file;
    if (!file || !file.path) {
      return {
        data: {},
        timestamp: Date.now(),
        error: 'No DXF file provided',
      };
    }

    try {
      // In a real implementation, read file content via Tauri
      // For now, simulate with sample data
      const sampleDxf = `
0
SECTION
2
ENTITIES
0
TEXT
10
0.0
20
0.0
1
I0.0
0
TEXT
10
10.0
20
0.0
1
Q0.0
0
ENDSEC
0
EOF
`;
      const parsed = parseDxf(sampleDxf);
      const plcLabels = extractPLCLabels(parsed);

      return {
        data: {
          parsed_data: { ...parsed, plcLabels },
          summary: `Found ${parsed.summary.totalEntities} entities across ${parsed.layers.length} layers. Identified ${plcLabels.inputs.length} inputs and ${plcLabels.outputs.length} outputs.`,
        },
        timestamp: Date.now(),
      };
    } catch (error) {
      return {
        data: {},
        timestamp: Date.now(),
        error: `Failed to parse DXF: ${error}`,
      };
    }
  },

  // AI nodes
  'ai-prompt': async (_node, inputs, config) => {
    try {
      const response = await executeAINode({
        systemPrompt: config.systemPrompt || 'You are a helpful assistant.',
        inputData: inputs,
        contextFromKB: [],
        model: config.model,
      });

      return {
        data: { output: response.rawResponse },
        timestamp: Date.now(),
        tokenUsage: response.tokenUsage,
      };
    } catch (error) {
      return {
        data: {},
        timestamp: Date.now(),
        error: `AI execution failed: ${error}`,
      };
    }
  },

  'io-extract': async (_node, inputs, config) => {
    try {
      const response = await executeAINode({
        systemPrompt: IO_EXTRACTOR_PROMPT,
        inputData: {
          schematic_data: inputs.schematic_data,
          process_description: inputs.process_desc || '',
          plc_model: config.plcModel || 's7-1200',
        },
        contextFromKB: [],
        outputSchema: { type: 'io_table' },
      });

      // Try to parse the structured output
      const ioData = response.structured || {};

      // Convert to table format
      const allIO = [
        ...(ioData.digital_inputs || []).map((io: any) => ({ ...io, type: 'DI' })),
        ...(ioData.digital_outputs || []).map((io: any) => ({ ...io, type: 'DO' })),
        ...(ioData.analog_inputs || []).map((io: any) => ({ ...io, type: 'AI' })),
        ...(ioData.analog_outputs || []).map((io: any) => ({ ...io, type: 'AO' })),
      ];

      const tableData = {
        headers: ['Address', 'Label', 'Type', 'Signal Type', 'Description'],
        rows: allIO.map((io: any) => [
          io.address,
          io.label,
          io.type,
          io.signal_type || '',
          io.description || '',
        ]),
      };

      return {
        data: {
          io_table: tableData,
          io_json: ioData,
        },
        timestamp: Date.now(),
        tokenUsage: response.tokenUsage,
      };
    } catch (error) {
      return {
        data: {},
        timestamp: Date.now(),
        error: `I/O extraction failed: ${error}`,
      };
    }
  },

  'scl-gen': async (_node, inputs, config) => {
    try {
      const response = await executeAINode({
        systemPrompt: SCL_GENERATOR_PROMPT,
        inputData: {
          io_table: inputs.io_table,
          process_description: inputs.process_desc || '',
          include_comments: config.includeComments !== false,
          comment_language: config.language || 'both',
        },
        contextFromKB: [],
      });

      return {
        data: {
          scl_code: {
            language: 'scl',
            content: response.rawResponse,
          },
        },
        timestamp: Date.now(),
        tokenUsage: response.tokenUsage,
      };
    } catch (error) {
      return {
        data: {},
        timestamp: Date.now(),
        error: `SCL generation failed: ${error}`,
      };
    }
  },

  'component-analyze': async (_node, inputs, _config) => {
    try {
      const response = await executeAINode({
        systemPrompt: COMPONENT_ANALYZER_PROMPT,
        inputData: {
          schematic_data: inputs.schematic_data,
        },
        contextFromKB: [],
        outputSchema: { type: 'component_analysis' },
      });

      return {
        data: {
          components: response.structured?.components || [],
          wiring: response.structured?.wiring || [],
        },
        timestamp: Date.now(),
        tokenUsage: response.tokenUsage,
      };
    } catch (error) {
      return {
        data: {},
        timestamp: Date.now(),
        error: `Component analysis failed: ${error}`,
      };
    }
  },

  // Review node
  'review': async (_node, inputs, config) => {
    // Review nodes just pass through the input
    // The actual review happens in the UI
    if (config.autoApprove) {
      return {
        data: { approved: inputs.input },
        timestamp: Date.now(),
      };
    }

    // Otherwise, pause for review
    return {
      data: { approved: inputs.input },
      timestamp: Date.now(),
    };
  },

  // Output nodes
  'file-output': async (_node, inputs, config) => {
    // In a real implementation, save file via Tauri
    console.log('Would save file:', config.fileName, inputs.content);
    return {
      data: {},
      timestamp: Date.now(),
    };
  },

  'display': async (_node, inputs, _config) => {
    return {
      data: { content: inputs.content },
      timestamp: Date.now(),
    };
  },

  'scl-export': async (_node, inputs, config) => {
    // In a real implementation, save file via Tauri
    console.log('Would save SCL file:', config.fileName, inputs.scl_code);
    return {
      data: {},
      timestamp: Date.now(),
    };
  },
};

// Get inputs for a node from upstream results
function getNodeInputs(
  nodeId: string,
  edges: GraphEdge[],
  results: Record<string, NodeResult>
): Record<string, any> {
  const inputs: Record<string, any> = {};

  for (const edge of edges) {
    if (edge.target === nodeId && edge.data) {
      const sourceResult = results[edge.source];
      if (sourceResult && sourceResult.data) {
        const sourcePortId = edge.data.sourcePortId;
        const targetPortId = edge.data.targetPortId;
        inputs[targetPortId] = sourceResult.data[sourcePortId];
      }
    }
  }

  return inputs;
}

// Execute a single node
export async function executeNode(
  node: GraphNode,
  edges: GraphEdge[],
  results: Record<string, NodeResult>
): Promise<NodeResult> {
  const executor = executors[node.data.type];

  if (!executor) {
    // Default executor just passes through
    const inputs = getNodeInputs(node.id, edges, results);
    return {
      data: inputs,
      timestamp: Date.now(),
    };
  }

  const inputs = getNodeInputs(node.id, edges, results);
  return executor(node, inputs, node.data.config);
}

// Execute the entire workflow
export async function executeWorkflow(): Promise<void> {
  const { nodes, edges, updateNodeState, updateNodeResult } = useGraphStore.getState();
  const { startExecution, advanceToNextNode, setNodeResult, completeExecution } =
    useExecutionStore.getState();

  if (nodes.length === 0) return;

  // Get execution order
  const order = topologicalSort(nodes, edges);
  startExecution(order);

  const results: Record<string, NodeResult> = {};

  for (const nodeId of order) {
    const node = nodes.find((n) => n.id === nodeId);
    if (!node) continue;

    const definition = nodeRegistry.get(node.data.type);

    // Update state to running
    updateNodeState(nodeId, 'running');

    try {
      // Execute the node
      const result = await executeNode(node, edges, results);
      results[nodeId] = result;

      // Update stores
      setNodeResult(nodeId, result);
      updateNodeResult(nodeId, result);

      // Check if this is a review node and needs to pause
      if (definition?.category === 'review' && !node.data.config.autoApprove) {
        updateNodeState(nodeId, 'awaiting_review');
        // In a real implementation, we would pause here and wait for user action
        // For now, we auto-approve after a delay
        await new Promise((resolve) => setTimeout(resolve, 100));
        updateNodeState(nodeId, 'completed');
      }

      advanceToNextNode();
    } catch (error) {
      const errorResult: NodeResult = {
        data: {},
        timestamp: Date.now(),
        error: String(error),
      };
      results[nodeId] = errorResult;
      setNodeResult(nodeId, errorResult);
      updateNodeResult(nodeId, errorResult);
    }
  }

  completeExecution();
}
