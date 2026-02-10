import DxfParser from 'dxf-parser';

export interface DxfEntity {
  type: string;
  layer: string;
  [key: string]: any;
}

export interface DxfTextEntity extends DxfEntity {
  text: string;
  position: { x: number; y: number; z?: number };
}

export interface DxfInsertEntity extends DxfEntity {
  blockName: string;
  position: { x: number; y: number; z?: number };
}

export interface DxfLineEntity extends DxfEntity {
  start: { x: number; y: number; z?: number };
  end: { x: number; y: number; z?: number };
}

export interface ParsedDxf {
  layers: string[];
  entities: {
    texts: DxfTextEntity[];
    inserts: DxfInsertEntity[];
    lines: DxfLineEntity[];
    all: DxfEntity[];
  };
  blocks: string[];
  summary: {
    totalEntities: number;
    byType: Record<string, number>;
    byLayer: Record<string, number>;
  };
}

export function parseDxf(fileContent: string): ParsedDxf {
  const parser = new DxfParser();
  const dxf = parser.parseSync(fileContent);

  if (!dxf) {
    throw new Error('Failed to parse DXF file');
  }

  // Extract layers
  const layers = Object.keys(dxf.tables?.layer?.layers || {});

  // Extract entities
  const entities = dxf.entities || [];

  // Extract text entities
  const texts: DxfTextEntity[] = entities
    .filter((e: any) => e.type === 'TEXT' || e.type === 'MTEXT')
    .map((e: any) => ({
      type: e.type,
      layer: e.layer || 'default',
      text: e.text || e.string || '',
      position: e.position || { x: 0, y: 0 },
    }));

  // Extract insert entities (block references)
  const inserts: DxfInsertEntity[] = entities
    .filter((e: any) => e.type === 'INSERT')
    .map((e: any) => ({
      type: e.type,
      layer: e.layer || 'default',
      blockName: e.name || '',
      position: e.position || { x: 0, y: 0 },
    }));

  // Extract line entities
  const lines: DxfLineEntity[] = entities
    .filter((e: any) => e.type === 'LINE')
    .map((e: any) => ({
      type: e.type,
      layer: e.layer || 'default',
      start: e.vertices?.[0] || e.start || { x: 0, y: 0 },
      end: e.vertices?.[1] || e.end || { x: 0, y: 0 },
    }));

  // All entities with basic info
  const all: DxfEntity[] = entities.map((e: any) => ({
    type: e.type,
    layer: e.layer || 'default',
    ...e,
  }));

  // Build summary
  const byType: Record<string, number> = {};
  const byLayer: Record<string, number> = {};

  entities.forEach((e: any) => {
    byType[e.type] = (byType[e.type] || 0) + 1;
    const layer = e.layer || 'default';
    byLayer[layer] = (byLayer[layer] || 0) + 1;
  });

  // Extract blocks
  const blocks = Object.keys(dxf.blocks || {});

  return {
    layers,
    entities: {
      texts,
      inserts,
      lines,
      all,
    },
    blocks,
    summary: {
      totalEntities: entities.length,
      byType,
      byLayer,
    },
  };
}

// Extract PLC-related labels from DXF text entities
export function extractPLCLabels(parsed: ParsedDxf): {
  inputs: { address: string; label: string; layer: string }[];
  outputs: { address: string; label: string; layer: string }[];
  components: { name: string; type: string; layer: string }[];
} {
  const inputs: { address: string; label: string; layer: string }[] = [];
  const outputs: { address: string; label: string; layer: string }[] = [];
  const components: { name: string; type: string; layer: string }[] = [];

  // Regex patterns for PLC addresses
  const inputPattern = /^I\d+\.\d+$/i;  // I0.0, I1.3, etc.
  const outputPattern = /^Q\d+\.\d+$/i; // Q0.0, Q1.2, etc.
  const componentPatterns = [
    { pattern: /^KM\d+$/i, type: 'contactor' },
    { pattern: /^KA\d+$/i, type: 'relay' },
    { pattern: /^SB\d+$/i, type: 'push_button' },
    { pattern: /^SA\d+$/i, type: 'selector_switch' },
    { pattern: /^HL\d+$/i, type: 'indicator_light' },
    { pattern: /^M\d+$/i, type: 'motor' },
    { pattern: /^FU\d+$/i, type: 'fuse' },
    { pattern: /^QF\d+$/i, type: 'circuit_breaker' },
    { pattern: /^FR\d+$/i, type: 'thermal_relay' },
  ];

  for (const textEntity of parsed.entities.texts) {
    const text = textEntity.text.trim().toUpperCase();

    if (inputPattern.test(text)) {
      inputs.push({
        address: text,
        label: text,
        layer: textEntity.layer,
      });
    } else if (outputPattern.test(text)) {
      outputs.push({
        address: text,
        label: text,
        layer: textEntity.layer,
      });
    } else {
      for (const { pattern, type } of componentPatterns) {
        if (pattern.test(text)) {
          components.push({
            name: text,
            type,
            layer: textEntity.layer,
          });
          break;
        }
      }
    }
  }

  return { inputs, outputs, components };
}
