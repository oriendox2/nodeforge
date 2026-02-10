import { type GraphNode, type GraphEdge } from '../store';

/**
 * Performs topological sort on the node graph using Kahn's algorithm.
 * Returns an array of node IDs in execution order.
 *
 * @param nodes - Array of nodes in the graph
 * @param edges - Array of edges connecting the nodes
 * @returns Array of node IDs in topologically sorted order
 * @throws Error if the graph contains a cycle
 */
export function topologicalSort(nodes: GraphNode[], edges: GraphEdge[]): string[] {
  if (nodes.length === 0) return [];

  // Build adjacency list and in-degree map
  const adjacencyList = new Map<string, string[]>();
  const inDegree = new Map<string, number>();

  // Initialize all nodes
  nodes.forEach((node) => {
    adjacencyList.set(node.id, []);
    inDegree.set(node.id, 0);
  });

  // Build the graph
  edges.forEach((edge) => {
    const sourceNeighbors = adjacencyList.get(edge.source);
    if (sourceNeighbors) {
      sourceNeighbors.push(edge.target);
    }

    const currentInDegree = inDegree.get(edge.target) || 0;
    inDegree.set(edge.target, currentInDegree + 1);
  });

  // Find all nodes with no incoming edges (in-degree = 0)
  const queue: string[] = [];
  inDegree.forEach((degree, nodeId) => {
    if (degree === 0) {
      queue.push(nodeId);
    }
  });

  // Kahn's algorithm
  const result: string[] = [];

  while (queue.length > 0) {
    const current = queue.shift()!;
    result.push(current);

    // Reduce in-degree for all neighbors
    const neighbors = adjacencyList.get(current) || [];
    for (const neighbor of neighbors) {
      const newInDegree = (inDegree.get(neighbor) || 0) - 1;
      inDegree.set(neighbor, newInDegree);

      if (newInDegree === 0) {
        queue.push(neighbor);
      }
    }
  }

  // Check for cycles
  if (result.length !== nodes.length) {
    throw new Error('Graph contains a cycle - cannot determine execution order');
  }

  return result;
}

/**
 * Gets all nodes that are upstream (ancestors) of the given node.
 */
export function getUpstreamNodes(nodeId: string, edges: GraphEdge[]): string[] {
  const upstream = new Set<string>();
  const queue = [nodeId];

  while (queue.length > 0) {
    const current = queue.shift()!;

    // Find all edges that target this node
    edges.forEach((edge) => {
      if (edge.target === current && !upstream.has(edge.source)) {
        upstream.add(edge.source);
        queue.push(edge.source);
      }
    });
  }

  return Array.from(upstream);
}

/**
 * Gets all nodes that are downstream (descendants) of the given node.
 */
export function getDownstreamNodes(nodeId: string, edges: GraphEdge[]): string[] {
  const downstream = new Set<string>();
  const queue = [nodeId];

  while (queue.length > 0) {
    const current = queue.shift()!;

    // Find all edges that source from this node
    edges.forEach((edge) => {
      if (edge.source === current && !downstream.has(edge.target)) {
        downstream.add(edge.target);
        queue.push(edge.target);
      }
    });
  }

  return Array.from(downstream);
}

/**
 * Checks if the graph contains a cycle.
 */
export function hasCycle(nodes: GraphNode[], edges: GraphEdge[]): boolean {
  try {
    topologicalSort(nodes, edges);
    return false;
  } catch {
    return true;
  }
}

/**
 * Gets the execution order starting from a specific node.
 * Only includes the node and its downstream nodes.
 */
export function getPartialExecutionOrder(
  startNodeId: string,
  nodes: GraphNode[],
  edges: GraphEdge[]
): string[] {
  // Get all downstream nodes including the start node
  const downstream = getDownstreamNodes(startNodeId, edges);
  downstream.unshift(startNodeId); // Include start node

  // Filter nodes to only include relevant ones
  const relevantNodes = nodes.filter((n) => downstream.includes(n.id));
  const relevantEdges = edges.filter(
    (e) => downstream.includes(e.source) && downstream.includes(e.target)
  );

  // Get topological order of the subgraph
  return topologicalSort(relevantNodes, relevantEdges);
}

/**
 * Validates if adding an edge would create a cycle.
 */
export function wouldCreateCycle(
  sourceId: string,
  targetId: string,
  nodes: GraphNode[],
  edges: GraphEdge[]
): boolean {
  // Create a temporary edge
  const tempEdge: GraphEdge = {
    id: 'temp',
    source: sourceId,
    target: targetId,
  };

  // Check if the new graph has a cycle
  return hasCycle(nodes, [...edges, tempEdge]);
}
