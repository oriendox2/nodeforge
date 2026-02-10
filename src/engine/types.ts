// ============================================================
// DATA TYPES — what flows between nodes
// ============================================================

export type DataType =
  | "file"        // Raw file reference { path, name, size, mimeType }
  | "table"       // Row/column data { headers: string[], rows: any[][] }
  | "text"        // Plain text or Markdown string
  | "code"        // Code string { language: string, content: string }
  | "json"        // Arbitrary structured JSON
  | "image"       // Image reference { path, width, height }
  | "entities"    // Entity list for knowledge graph
  | "any";        // Wildcard — accepts anything

// Data type compatibility matrix
export const DATA_TYPE_COMPATIBILITY: Record<DataType, DataType[]> = {
  file: ["file", "any"],
  table: ["table", "json", "any"],
  text: ["text", "any"],
  code: ["code", "text", "any"],
  json: ["json", "any"],
  image: ["image", "file", "any"],
  entities: ["entities", "json", "any"],
  any: ["file", "table", "text", "code", "json", "image", "entities", "any"],
};

// Data type colors for visual consistency
export const DATA_TYPE_COLORS: Record<DataType, string> = {
  file: "#94a3b8",
  table: "#22c55e",
  text: "#f472b6",
  code: "#fbbf24",
  json: "#60a5fa",
  image: "#c084fc",
  entities: "#2dd4bf",
  any: "#9ca3af",
};

// ============================================================
// PORT DEFINITIONS — typed connectors on nodes
// ============================================================

export interface PortDefinition {
  id: string;                    // Unique within node: "dxf_file", "io_table"
  label: string;                 // Display name: "DXF File", "I/O Table"
  dataType: DataType;
  required: boolean;
}

// ============================================================
// NODE DEFINITIONS — registered node types
// ============================================================

export type NodeCategory = "input" | "ai" | "transform" | "output" | "review";

// Node category colors
export const NODE_CATEGORY_COLORS: Record<NodeCategory, string> = {
  input: "#10b981",
  ai: "#3b82f6",
  transform: "#eab308",
  review: "#f97316",
  output: "#8b5cf6",
};

export interface ConfigField {
  key: string;
  label: string;
  type: "text" | "textarea" | "select" | "number" | "boolean" | "file";
  options?: { label: string; value: string }[];  // For select type
  default?: any;
  placeholder?: string;
}

export interface NodeDefinition {
  type: string;                  // Unique ID: "dxf-parser", "io-extract", "scl-gen"
  category: NodeCategory;
  label: string;                 // Display name
  description: string;
  inputs: PortDefinition[];
  outputs: PortDefinition[];
  config: ConfigField[];
  icon: string;                  // Emoji or icon name
  color: string;                 // Hex color for node accent
}

// ============================================================
// NODE INSTANCES — live nodes on the canvas
// ============================================================

export type NodeState = "idle" | "running" | "completed" | "error" | "awaiting_review";

export interface NodeResult {
  data: Record<string, any>;     // Keyed by output port ID
  timestamp: number;
  tokenUsage?: { input: number; output: number };
  error?: string;
}

export interface NodeInstance {
  id: string;                    // UUID
  type: string;                  // References NodeDefinition.type
  position: { x: number; y: number };
  config: Record<string, any>;   // User-filled config values
  state: NodeState;
  result?: NodeResult;
}

// ============================================================
// EDGES — connections between nodes
// ============================================================

export interface EdgeData {
  sourcePortId: string;
  targetPortId: string;
  dataType: DataType;
  [key: string]: unknown;  // Index signature for React Flow compatibility
}

export interface EdgeInstance {
  id: string;
  source: string;              // Node ID
  target: string;              // Node ID
  data: EdgeData;
}

// ============================================================
// WORKFLOW — serializable graph
// ============================================================

export interface Workflow {
  id: string;
  name: string;
  projectId: string;
  nodes: NodeInstance[];
  edges: EdgeInstance[];
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// PROJECT — user workspace
// ============================================================

export type DomainType = "engineering" | "worldbuilding" | "custom";

export interface Project {
  id: string;
  name: string;
  domain: DomainType;
  rootPath: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================
// AI NODE EXECUTION — request/response for Claude API calls
// ============================================================

export interface AINodeRequest {
  systemPrompt: string;
  inputData: Record<string, any>;
  contextFromKB: string[];       // Retrieved knowledge base context
  outputSchema?: Record<string, any>;
  model?: string;                // Default: "claude-sonnet-4-20250514"
  maxTokens?: number;            // Default: 4096
}

export interface AINodeResponse {
  rawResponse: string;
  structured?: Record<string, any>;
  tokenUsage: { input: number; output: number };
}

// ============================================================
// FILE DATA STRUCTURES
// ============================================================

export interface FileData {
  path: string;
  name: string;
  size: number;
  mimeType: string;
}

export interface TableData {
  headers: string[];
  rows: any[][];
}

export interface CodeData {
  language: string;
  content: string;
}

export interface ImageData {
  path: string;
  width: number;
  height: number;
}

export interface EntityData {
  id: string;
  name: string;
  type: string;
  attributes: Record<string, any>;
  description?: string;
}

export interface RelationData {
  sourceId: string;
  targetId: string;
  type: string;
  description?: string;
}

// ============================================================
// KNOWLEDGE BASE TYPES
// ============================================================

export type ParseStatus = "pending" | "parsing" | "done" | "error";

export interface KBFile {
  id: string;
  projectId: string;
  filePath: string;
  fileType: string;
  fileSize: number;
  fileHash: string;
  parseStatus: ParseStatus;
  parsedAt?: string;
  createdAt: string;
}

export interface KBEntity {
  id: string;
  projectId: string;
  sourceFileId?: string;
  sourceNodeId?: string;
  type: string;
  name: string;
  data: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface KBRelation {
  id: string;
  projectId: string;
  sourceEntityId: string;
  targetEntityId: string;
  relationType: string;
  data?: Record<string, any>;
}
