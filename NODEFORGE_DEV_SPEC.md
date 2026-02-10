# NodeForge — Development Specification

## Project Overview

NodeForge is a **node-based visual AI workspace** — essentially "Claude Code for non-programmers." It uses a ComfyUI-style drag-and-drop node graph where each node represents an AI task, file operation, or data transformation. Users build workflows by connecting nodes visually. Code execution is hidden; users see only inputs, outputs, and results.

**Target users:** Domain experts who are not programmers — mechanical/electrical engineers, creative writers, designers — who need AI to perform code-mediated tasks (file parsing, code generation, data transformation) but cannot use terminal-based tools.

**MVP scope:** Two domain packs:
1. **Industrial Engineering** — Parse electrical schematics (DXF), extract PLC I/O tables, generate Siemens SCL control code
2. **Worldbuilding** — Extract entities from fiction lore documents, maintain a knowledge graph, check new content for consistency against established canon

**Development environment:** macOS (Apple Silicon M1 Max), Claude Code CLI

---

## Tech Stack

| Layer | Choice | Version | Why |
|-------|--------|---------|-----|
| Desktop shell | **Tauri 2.0** | latest stable | Rust backend, 10x lighter than Electron, native M1 support |
| Frontend | **React 18** + TypeScript | ^18.0 | React Flow requires React; mature ecosystem |
| Node canvas | **@xyflow/react** (React Flow) | ^12.0 | Most mature node editor library, MIT license |
| State management | **Zustand** | ^5.0 | Lightweight, ideal for complex graph state |
| AI backend | **Claude API** | claude-sonnet-4-20250514 | Primary model; balance of cost and capability |
| File storage | **Local filesystem** | Tauri fs API | Raw files stored in user-visible project folders |
| Index database | **SQLite** | via `better-sqlite3` | Backend index engine; user never touches it directly |
| Vector search | **vectra** | latest | Lightweight local vector retrieval for semantic search |
| Styling | **Tailwind CSS** | ^4.0 | Rapid UI iteration |
| Build tool | **Vite** | latest | Tauri-recommended, fast HMR |

### Key npm dependencies
```
@xyflow/react        # Node canvas
zustand              # State management
@anthropic-ai/sdk    # Claude API client
better-sqlite3       # SQLite bindings (Node.js side)
dxf-parser           # DXF file parsing
xlsx                 # Excel/CSV parsing (sheetjs)
papaparse            # CSV parsing
pdf-parse            # PDF text extraction
vectra               # Local vector index
@tailwindcss/vite    # Tailwind integration
```

### Key Rust crates (src-tauri/Cargo.toml)
```toml
[dependencies]
tauri = { version = "2", features = ["shell-open"] }
notify = "7"          # Filesystem watcher
serde = { version = "1", features = ["derive"] }
serde_json = "1"
uuid = { version = "1", features = ["v4"] }
sha2 = "0.10"         # File hash for change detection
tokio = { version = "1", features = ["full"] }
```

---

## System Architecture

```
┌─────────────────────────────────────────────────────────┐
│                      Tauri Shell                         │
│                                                          │
│  ┌────────────────────────────────────────────────────┐  │
│  │                 React Frontend                      │  │
│  │  ┌────────────┐ ┌─────────────┐ ┌──────────────┐  │  │
│  │  │ Node Canvas │ │ Properties  │ │  Knowledge   │  │  │
│  │  │ (ReactFlow) │ │   Panel     │ │  File Panel  │  │  │
│  │  └──────┬──────┘ └──────┬──────┘ └──────┬───────┘  │  │
│  │         └───────────────┼───────────────┘           │  │
│  │                   ┌─────┴──────┐                    │  │
│  │                   │  Zustand   │                    │  │
│  │                   │  Stores    │                    │  │
│  │                   └─────┬──────┘                    │  │
│  └─────────────────────────┼──────────────────────────┘  │
│                            │ Tauri IPC (invoke)           │
│  ┌─────────────────────────┼──────────────────────────┐  │
│  │                  Rust Backend                       │  │
│  │  ┌───────────┐ ┌──────────────┐ ┌──────────────┐  │  │
│  │  │ Executor  │ │ FileWatcher  │ │  Knowledge   │  │  │
│  │  │ Engine    │ │ Service      │ │  Engine      │  │  │
│  │  └─────┬─────┘ └──────┬───────┘ └──────┬───────┘  │  │
│  │        │              │                │           │  │
│  │  ┌─────┴──────────────┴────────────────┴────────┐  │  │
│  │  │              Node Runtime                     │  │  │
│  │  │  - Claude API calls (via frontend bridge)     │  │  │
│  │  │  - Local script execution                     │  │  │
│  │  │  - Auto-parse pipeline                        │  │  │
│  │  └──────────────────────────────────────────────┘  │  │
│  └─────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────┘
          │                  │                  │
     Claude API      Project Directory       SQLite
                    (user-visible folder)   (hidden index)
```

---

## Directory Structure

```
nodeforge/
├── src-tauri/                        # Rust backend
│   ├── src/
│   │   ├── main.rs                   # Tauri entry point + IPC command registration
│   │   ├── commands/
│   │   │   ├── mod.rs
│   │   │   ├── executor.rs           # Workflow execution engine
│   │   │   ├── files.rs              # File I/O operations
│   │   │   ├── projects.rs           # Project CRUD
│   │   │   └── knowledge.rs          # Knowledge base query interface
│   │   ├── knowledge/
│   │   │   ├── mod.rs
│   │   │   ├── file_watcher.rs       # FS watcher (notify crate)
│   │   │   ├── parse_pipeline.rs     # Auto-parse dispatcher
│   │   │   ├── indexer.rs            # SQLite write operations
│   │   │   └── search.rs             # FTS5 + vector hybrid search
│   │   ├── db/
│   │   │   ├── mod.rs                # Connection pool, migrations
│   │   │   └── schema.sql            # Full DDL
│   │   └── lib.rs
│   ├── Cargo.toml
│   └── tauri.conf.json
│
├── src/                              # React frontend
│   ├── App.tsx                       # Root layout: sidebar + canvas + panel
│   ├── components/
│   │   ├── Canvas/
│   │   │   ├── NodeCanvas.tsx        # React Flow wrapper
│   │   │   ├── CustomEdge.tsx        # Animated edge with data type colors
│   │   │   └── CanvasToolbar.tsx     # Run/stop/save buttons
│   │   ├── Nodes/
│   │   │   ├── BaseNode.tsx          # Shared node chrome (ports, status, label)
│   │   │   ├── InputNode.tsx         # File drop + text input variants
│   │   │   ├── AINode.tsx            # Shows model, token count, spinner
│   │   │   ├── TransformNode.tsx
│   │   │   ├── ReviewNode.tsx        # Approve/edit/retry controls
│   │   │   └── OutputNode.tsx        # Export format selector
│   │   ├── Panels/
│   │   │   ├── PropertiesPanel.tsx   # Node config form (right side)
│   │   │   ├── PreviewPanel.tsx      # Result viewer (table/code/text/image)
│   │   │   ├── KnowledgePanel.tsx    # File list + drag-drop + search
│   │   │   └── FileDropzone.tsx      # Reusable drag-drop area
│   │   └── shared/
│   │       ├── CodeViewer.tsx        # Syntax-highlighted code display
│   │       └── TableViewer.tsx       # Editable data table
│   ├── store/
│   │   ├── graphStore.ts            # Node graph: nodes, edges, selection
│   │   ├── executionStore.ts        # Run state: queue, results, errors
│   │   └── projectStore.ts          # Active project, settings
│   ├── engine/
│   │   ├── types.ts                 # All TypeScript interfaces (see below)
│   │   ├── topology.ts              # Topological sort for execution order
│   │   ├── executor.ts              # Orchestrates node-by-node execution
│   │   └── portValidator.ts         # Check edge data type compatibility
│   ├── domains/
│   │   ├── engineering/
│   │   │   ├── nodes.ts             # Register engineering node definitions
│   │   │   ├── templates.ts         # Pre-built workflow templates
│   │   │   └── prompts.ts           # System prompts for engineering AI nodes
│   │   └── worldbuilding/
│   │       ├── nodes.ts
│   │       ├── templates.ts
│   │       └── prompts.ts
│   └── lib/
│       ├── claude.ts                # Claude API wrapper
│       ├── knowledge.ts             # Tauri IPC bridge for knowledge ops
│       └── parsers/
│           └── dxf.ts               # DXF parsing via dxf-parser
│
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── vite.config.ts
```

---

## Core Type System

Place in `src/engine/types.ts`. This is the single source of truth for the entire node system.

```typescript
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
}

// ============================================================
// WORKFLOW — serializable graph
// ============================================================

export interface Workflow {
  id: string;
  name: string;
  projectId: string;
  nodes: NodeInstance[];
  edges: Array<{
    id: string;
    source: string;              // Node ID
    target: string;              // Node ID
    data: EdgeData;
  }>;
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
```

---

## Knowledge Base — File-First Architecture

### Design Principle

**Users see a folder, not a database.** The knowledge base is a normal directory where users drag files. All parsing, indexing, and relationship extraction happens automatically in the background.

### Two-Layer Structure

```
User drops/imports file
      │
      ▼
┌──────────────────────────────────────────────────────────┐
│  FILE LAYER (user-visible)                                │
│  ~/NodeForge/projects/{project_name}/files/               │
│  ├── schematic.dxf            ← User's original files     │
│  ├── inverter_manual.pdf                                  │
│  ├── io_table.xlsx                                        │
│  ├── process_description.txt                              │
│  └── .nodeforge/              ← Hidden directory           │
│      ├── index.db             ← SQLite index               │
│      ├── parsed/              ← Parse cache (JSON)         │
│      └── embeddings/          ← Vector embedding cache     │
└──────────────────────────────────────────────────────────┘
      │
      │ FileWatcher (Rust `notify` crate)
      │ Triggers on new file / file change
      ▼
┌──────────────────────────────────────────────────────────┐
│  AUTO-PARSE PIPELINE                                      │
│                                                           │
│  .dxf     → dxf-parser      → entities/layers/labels JSON │
│  .pdf     → pdf-parse / OCR  → text blocks + tables       │
│  .xlsx    → sheetjs (xlsx)   → table data JSON            │
│  .csv     → papaparse        → table data JSON            │
│  .md/.txt → direct read      → plain text                 │
│  .png/jpg → Claude Vision    → structural description     │
│  .dwg     → prompt user to save as DXF                    │
└──────────────────────────────────────────────────────────┘
      │
      ▼
┌──────────────────────────────────────────────────────────┐
│  INDEX LAYER (hidden, backend-only)                       │
│  SQLite: .nodeforge/index.db                              │
│                                                           │
│  Stores:                                                  │
│  - File metadata (path, type, size, hash, parse status)   │
│  - Parsed entities (components, I/O points, characters)   │
│  - Entity relationships (wiring, character relations)      │
│  - Vector embeddings (for semantic search)                │
│  - Workflow-derived data                                  │
│                                                           │
│  Does NOT store:                                          │
│  - Raw file content (already on filesystem)               │
└──────────────────────────────────────────────────────────┘
```

### SQLite Schema

```sql
-- File registry: tracks files in the file layer
CREATE TABLE files (
  id TEXT PRIMARY KEY,
  project_id TEXT NOT NULL,
  file_path TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER,
  file_hash TEXT,
  parse_status TEXT DEFAULT 'pending',  -- pending | parsing | done | error
  parsed_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Projects
CREATE TABLE projects (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  domain TEXT NOT NULL,  -- engineering | worldbuilding | custom
  root_path TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Entities: extracted from files or produced by AI nodes
CREATE TABLE entities (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id),
  source_file_id TEXT REFERENCES files(id),
  source_node_id TEXT,
  type TEXT NOT NULL,  -- io_point | component | character | location | event ...
  name TEXT NOT NULL,
  data JSON NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Entity relationships
CREATE TABLE relations (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id),
  source_entity_id TEXT REFERENCES entities(id),
  target_entity_id TEXT REFERENCES entities(id),
  relation_type TEXT NOT NULL,  -- controls | connects_to | parent_of | ally_of ...
  data JSON
);

-- Vector embeddings (separate table for easy rebuild)
CREATE TABLE embeddings (
  entity_id TEXT PRIMARY KEY REFERENCES entities(id),
  vector BLOB NOT NULL,
  model TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Saved workflows
CREATE TABLE workflows (
  id TEXT PRIMARY KEY,
  project_id TEXT REFERENCES projects(id),
  name TEXT NOT NULL,
  graph JSON NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- FTS5 virtual table for full-text search
CREATE VIRTUAL TABLE entities_fts USING fts5(
  name, data, content=entities, content_rowid=rowid
);
```

### FileWatcher Behavior

```
On app launch / when knowledge panel opens:

1. Rust FileWatcher (notify crate) monitors project files/ directory
2. On new file or modification detected:
   a. Compute SHA-256 hash → compare with files.file_hash
   b. New file → INSERT into files table, trigger parse pipeline
   c. Changed file → UPDATE file_hash, re-parse, mark old entities stale
   d. Deleted file → mark associated entities as orphaned (don't delete immediately)
3. Parse results → INSERT into entities table
4. Async: generate vector embeddings → INSERT into embeddings table
5. Notify frontend to refresh knowledge panel via Tauri event
```

### Fault Tolerance Rules

- **Raw files are always the source of truth.** SQLite index can be rebuilt from files at any time.
- **Index corruption doesn't affect files.** Worst case: delete .nodeforge/ and rebuild.
- **Parse failure is non-blocking.** One file failing doesn't affect other files or the index.
- **Large file skip.** Files over a configurable threshold (e.g. 100MB) → index metadata only, skip deep parsing.

---

## Execution Engine

### Execution Model

```
1. User clicks "Run Workflow"
2. Engine performs topological sort on the node graph
3. Execute nodes in order, one at a time
4. On REVIEW node → pause, wait for user action
5. User approves → continue to downstream nodes
6. Completed node results are cached; only re-run if upstream changes
```

### Rules

- AI nodes **must pass through a review node** before flowing to the next AI node (configurable: can auto-approve)
- Transform and output nodes execute automatically, no pause
- Node failure only marks that node red; other branches continue
- Support "partial re-run" from any node
- Parallel branches can execute concurrently (future optimization)

### Review Node Interaction

When a review node activates, the right panel shows:
- AI-generated result (table / code / text / image, each with appropriate viewer)
- Three buttons: **Approve** / **Edit & Approve** / **Retry with Guidance**
- Edit mode: inline editing of the content
- Retry: user can add guidance text ("Change I0.3 to limit switch") that gets appended to the prompt

---

## AI Node Execution Flow

Every AI node follows this universal execution pattern:

```
1. Collect input data (from upstream node outputs)
2. Auto-retrieve relevant context from knowledge base (semantic search)
3. Assemble prompt:
   - system: Node role definition + output format requirements
   - user message: upstream data + knowledge context + user config
4. Call Claude API
5. Parse response, extract structured output
6. Cache result, update node state
7. If downstream is a review node → pause
```

### Claude API Wrapper (`src/lib/claude.ts`)

```typescript
import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY || '',
});

export async function executeAINode(request: AINodeRequest): Promise<AINodeResponse> {
  const systemPrompt = request.systemPrompt;
  const userContent = [
    "## Input Data",
    JSON.stringify(request.inputData, null, 2),
    "",
    request.contextFromKB.length > 0
      ? `## Project Context\n${request.contextFromKB.join("\n\n")}`
      : "",
  ].filter(Boolean).join("\n");

  const response = await client.messages.create({
    model: request.model || "claude-sonnet-4-20250514",
    max_tokens: request.maxTokens || 4096,
    system: systemPrompt,
    messages: [{ role: "user", content: userContent }],
  });

  const rawText = response.content
    .filter(block => block.type === "text")
    .map(block => block.text)
    .join("\n");

  let structured: Record<string, any> | undefined;
  if (request.outputSchema) {
    try {
      const jsonMatch = rawText.match(/```json\n?([\s\S]*?)```/) || [null, rawText];
      structured = JSON.parse(jsonMatch[1] || rawText);
    } catch {
      // Fall back to raw text if JSON parsing fails
    }
  }

  return {
    rawResponse: rawText,
    structured,
    tokenUsage: {
      input: response.usage.input_tokens,
      output: response.usage.output_tokens,
    },
  };
}
```

---

## Domain Pack: Industrial Engineering (MVP)

### Workflow Template

```
[File Import] → [DXF Parser] → [I/O Extractor] → [Review] → [SCL Generator] → [Review] → [SCL Export]
                                       ↗
           [Text Input: Process Desc] →
```

### Node: DXF Parser

**Type:** `dxf-parser` | **Category:** `ai`

**Internal logic:**
1. Use `dxf-parser` npm package to parse DXF file into entity list
2. Extract TEXT/MTEXT entities (component labels: I0.0, Q0.1, KM1, etc.)
3. Extract LINE/POLYLINE entities (wiring relationships)
4. Extract INSERT entities (block references = component symbols)
5. Group by LAYER — electrical schematics typically organize by component type
6. Send structured parse result to Claude to identify component types and connections

**System prompt:**
```
You are an industrial automation engineer analyzing a parsed electrical schematic.
Given the DXF entity data (text labels, line connections, block references grouped by layer),
identify all electrical components, their types, and how they connect.

Output JSON:
{
  "components": [
    { "id": "KM1", "type": "contactor", "layer": "...", "connections": ["L1", "motor1"] },
    ...
  ],
  "plc_modules": [
    { "model": "S7-1214C", "order_number": "6ES7 214-1AG40-0XB0", "type": "cpu" },
    ...
  ],
  "wiring": [
    { "from": "KM1.A1", "to": "Q0.0", "wire_type": "control" },
    ...
  ]
}
```

### Node: I/O Extractor

**Type:** `io-extract` | **Category:** `ai`

**System prompt:**
```
You are an industrial automation engineer. Given parsed electrical schematic data,
extract the complete PLC I/O allocation table.

Output strict JSON:
{
  "plc_model": "S7-1214C",
  "digital_inputs": [
    { "address": "I0.0", "label": "Manual/Auto", "signal_type": "DI-NPN", "description": "Mode switch" }
  ],
  "digital_outputs": [
    { "address": "Q0.0", "label": "Main Contactor", "signal_type": "DO", "description": "Main circuit breaker" }
  ],
  "analog_inputs": [...],
  "analog_outputs": [...]
}
```

### Node: SCL Code Generator

**Type:** `scl-gen` | **Category:** `ai`

**System prompt:**
```
You are a Siemens PLC programmer. Given an I/O allocation table and process description,
generate a complete SCL (Structured Control Language) program for TIA Portal.

Requirements:
- Declare all I/O variables with correct addresses and comments
- Create a main function block (FB) with a state machine for automatic mode
- Implement emergency stop logic (highest priority)
- Implement manual/auto mode switching
- Include safety interlocks based on limit switches
- Add comments in both English and Chinese

Output the complete SCL code as a single code block.
```

---

## Domain Pack: Worldbuilding (MVP)

### Workflow Template

```
[File Import: Lore Doc] → [Entity Extractor] → [Review] → [KB Write]
                                                              ↓
[Text Input: New Chapter] → [Consistency Check] ← ──── [KB Query]
                                    ↓
                        [Suggestions] → [Review] → [Export]
```

### Node: Entity Extractor

**Type:** `entity-extract` | **Category:** `ai`

**System prompt:**
```
You are a fantasy worldbuilding assistant. Given a lore document,
extract all named entities and their relationships.

Output JSON:
{
  "entities": [
    { "name": "...", "type": "character|location|organization|event|artifact|species",
      "attributes": { ... }, "description": "..." }
  ],
  "relations": [
    { "source": "entity_name", "target": "entity_name",
      "type": "rules|allied_with|located_in|participated_in|created_by|...",
      "description": "..." }
  ]
}
```

### Node: Consistency Checker

**Type:** `consistency-check` | **Category:** `ai`

**System prompt:**
```
You are a continuity editor for a fantasy world. Given:
1. An established canon (entities and relations from the knowledge base)
2. A new piece of writing (draft chapter, scene, etc.)

Check for contradictions, timeline inconsistencies, and geographical errors.

Output JSON:
{
  "issues": [
    {
      "severity": "error|warning|info",
      "entity": "affected entity name",
      "detail": "description of the inconsistency",
      "canon_reference": "what the established canon says",
      "suggestion": "how to fix it"
    }
  ],
  "new_entities": [
    { "name": "...", "type": "...", "note": "Not found in canon; consider adding" }
  ]
}
```

---

## UI Layout

```
┌──────────────────────────────────────────────────────────────┐
│  [⬡ NodeForge]  [🔧 Engineering ▾] [🐉 Worldbuilding]  [▶ Run] │  ← Top bar
├────────┬──────────────────────────────────────┬──────────────┤
│        │                                      │              │
│ Node   │           Node Canvas                │  Properties  │
│ Palette│         (React Flow)                 │  / Preview   │
│        │                                      │   Panel      │
│ ----   │   [DXF Import] → [Parser] → [I/O]   │              │
│ INPUT  │                       ↗              │  ┌────────┐  │
│ AI     │   [Process Desc] ────┘               │  │Selected│  │
│ XFORM  │                                      │  │ Node   │  │
│ REVIEW │                                      │  │ Config │  │
│ OUTPUT │                                      │  │        │  │
│        │                                      │  │Result  │  │
│ ----   │                                      │  │Preview │  │
│ Domain │                                      │  │        │  │
│ Nodes  │                                      │  └────────┘  │
│        │                                      │              │
├────────┤                                      ├──────────────┤
│  KB    │                                      │              │
│ Files  │  (drag-and-drop canvas area)         │  (context-   │
│ Panel  │                                      │   sensitive) │
│  📁    │                                      │              │
└────────┴──────────────────────────────────────┴──────────────┘
```

- **Left sidebar** (180px): Node palette (draggable node types) + Knowledge base file list
- **Center**: React Flow canvas with zoom/pan
- **Right sidebar** (300px): Properties panel (when node selected) or Preview panel (when viewing results)

### Node Visual Design

Each node category has a distinct color:
- **Input**: `#10b981` (green)
- **AI**: `#3b82f6` (blue)
- **Transform**: `#eab308` (yellow)
- **Review**: `#f97316` (orange)
- **Output**: `#8b5cf6` (purple)

Node appearance:
- Dark background (`#1e1e2e`) with colored left accent bar
- Status indicator: ○ idle, ⟳ running (animated), ✓ completed, ✗ error
- Typed ports: colored dots matching data type
- Running nodes have a pulsing glow animation

---

## Implementation Phases

### Phase 1: Skeleton (Target: 1-2 weeks)

**Goal:** Empty Tauri + React app with a working React Flow canvas where you can drag nodes and connect them.

Tasks:
- [ ] `npm create tauri-app nodeforge -- --template react-ts`
- [ ] Install deps: `@xyflow/react`, `zustand`, `tailwindcss`
- [ ] Set up Tailwind with dark theme defaults
- [ ] Create `graphStore.ts` with Zustand (nodes array, edges array, add/remove/update)
- [ ] Create `NodeCanvas.tsx` wrapping React Flow with zoom/pan/minimap
- [ ] Create `BaseNode.tsx` rendering component with ports, label, status
- [ ] Create node palette sidebar with draggable items
- [ ] Create properties panel that shows config form for selected node
- [ ] Implement `topology.ts` — Kahn's algorithm for topological sort
- [ ] Implement basic executor: traverse sorted nodes, log to console
- [ ] Wire up "Run" button in toolbar

**Validation:** User can drag nodes onto canvas, connect ports, click Run, see execution order logged.

### Phase 2: Core AI Pipeline (Target: 2-3 weeks)

**Goal:** A complete engineering workflow runs end-to-end: DXF in → SCL code out.

Tasks:
- [ ] Integrate Claude API (`src/lib/claude.ts`) with API key from env/config
- [ ] Implement `AINode` execution: system prompt + input assembly + API call + response parsing
- [ ] Create `InputNode` for file import (file picker + drag-drop)
- [ ] Create `InputNode` for text input (textarea)
- [ ] Implement DXF parser node using `dxf-parser` npm package
- [ ] Implement I/O extractor node (Claude API call with engineering prompt)
- [ ] Implement SCL generator node (Claude API call with SCL prompt)
- [ ] Create `ReviewNode` with approve/edit/retry UI
- [ ] Create `OutputNode` — save generated code to file
- [ ] Build `PreviewPanel` with viewers:
  - `CodeViewer.tsx` — syntax highlighted (use a lightweight lib like `prism-react-renderer`)
  - `TableViewer.tsx` — renders I/O table with editable cells
- [ ] Implement result caching in `executionStore`
- [ ] Register engineering domain nodes in `domains/engineering/nodes.ts`
- [ ] Create engineering workflow template (pre-connected graph)

**Validation:** Import a DXF file + type process description → get SCL code after human review steps.

### Phase 3: Knowledge Base (Target: 1-2 weeks)

**Goal:** Users can drag files into the knowledge panel; AI nodes automatically use project context.

Tasks:
- [ ] Implement project directory creation: `files/` + `.nodeforge/`
- [ ] Initialize SQLite with schema (via Tauri Rust backend or `better-sqlite3`)
- [ ] Implement `FileWatcher` in Rust using `notify` crate
- [ ] Build auto-parse pipeline: dispatch by file type to appropriate parser
- [ ] Create `KnowledgePanel.tsx`: file list with parse status icons + drag-drop zone
- [ ] Support external file addition (detect files added via OS file manager)
- [ ] Implement search: SQLite FTS5 full-text search
- [ ] Wire up AI node context injection: before each AI call, query KB for relevant entities
- [ ] Create "KB Write" output node — save structured results back to entities table

**Validation:** Drop a PDF manual into KB panel → it auto-parses → next AI node run includes its content as context.

### Phase 4: Polish + Worldbuilding (Target: 1-2 weeks)

**Goal:** App feels solid; worldbuilding domain works.

Tasks:
- [ ] Workflow save/load (serialize graph to JSON, store in workflows table)
- [ ] Node result caching with smart invalidation
- [ ] Error handling: retry with exponential backoff, user-friendly error messages
- [ ] Register worldbuilding domain nodes: entity extractor, consistency checker
- [ ] Create worldbuilding workflow template
- [ ] UI polish: animations, transitions, loading states
- [ ] Settings panel: API key configuration, default model selection
- [ ] Keyboard shortcuts: Delete node, Ctrl+Z undo, Space to pan

**Validation:** Both engineering and worldbuilding workflows work reliably with good UX.

---

## Critical Implementation Notes

### Port Compatibility

Edges should only connect compatible ports. Compatibility matrix:

| Source Type | Can connect to |
|-------------|---------------|
| `file` | `file`, `any` |
| `table` | `table`, `json`, `any` |
| `text` | `text`, `any` |
| `code` | `code`, `text`, `any` |
| `json` | `json`, `any` |
| `image` | `image`, `file`, `any` |
| `entities` | `entities`, `json`, `any` |
| `any` | anything |

Validate on edge creation in React Flow's `onConnect` callback. Reject invalid connections with a brief toast message.

### API Key Management

For MVP, store the Claude API key in a local config file:
`~/.nodeforge/config.json` → `{ "anthropic_api_key": "sk-ant-..." }`

Load it on app startup via Tauri's filesystem API. Show a settings dialog on first launch if the key is missing.

### DXF Parsing Details

```typescript
// src/lib/parsers/dxf.ts
import DxfParser from 'dxf-parser';

export function parseDxf(fileContent: string) {
  const parser = new DxfParser();
  const dxf = parser.parseSync(fileContent);

  return {
    layers: Object.keys(dxf.tables?.layer?.layers || {}),
    entities: {
      texts: dxf.entities?.filter(e => e.type === 'TEXT' || e.type === 'MTEXT')
        .map(e => ({ text: e.text || e.string, position: e.position, layer: e.layer })),
      inserts: dxf.entities?.filter(e => e.type === 'INSERT')
        .map(e => ({ blockName: e.name, position: e.position, layer: e.layer })),
      lines: dxf.entities?.filter(e => e.type === 'LINE')
        .map(e => ({ start: e.vertices?.[0], end: e.vertices?.[1], layer: e.layer })),
    },
    blocks: Object.keys(dxf.blocks || {}),
  };
}
```

### Multi-Platform Code Generation (Future)

The architecture is designed so code generation is the **last node** in the pipeline. The intermediate representation (I/O table JSON + control logic JSON) is platform-agnostic. To support different PLC platforms, add new output nodes:

```
[I/O Table] → [Control Logic] → [Code Gen] ──┬→ [SCL Export]     (TIA Portal)
                                               ├→ [ST Export]      (CODESYS / Chinese PLCs)
                                               ├→ [Ladder Export]  (if needed)
                                               └→ [C Export]       (embedded)
```

For MVP, only implement SCL export. Other platforms are future output nodes.

---

## Cost Estimates

### API Cost (Claude Sonnet)
- Typical engineering workflow (5 AI nodes) ≈ $0.05-0.15 per run
- Worldbuilding consistency check (long context) ≈ $0.10-0.30 per run
- Daily usage estimate ≈ $5-15/month

### All dependencies are free/open-source
- Tauri: MIT
- React Flow: MIT (free tier is sufficient for MVP)
- SQLite: Public Domain
- dxf-parser: MIT
- All other npm packages: MIT or similar
