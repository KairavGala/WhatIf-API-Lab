/**
 * WhatIf Dependency Graph Engine
 *
 * Deterministic calculation engine based on directed acyclic graph (DAG) topology.
 * Handles validation, cycle detection, topological ordering, and incremental change propagation.
 */

import type {
  NodeId,
  GraphNodeDefinition,
  GraphEdge,
  GraphEvaluationResult,
  GraphPropagationResult,
} from './types.js';
import {
  CircularDependencyError,
  MissingDependencyError,
  InvalidNodeError,
  CalculationError,
} from './errors.js';

export class DependencyGraph {
  private readonly nodes: Map<NodeId, GraphNodeDefinition> = new Map();
  private readonly upstreamMap: Map<NodeId, Set<NodeId>> = new Map();
  private readonly downstreamMap: Map<NodeId, Set<NodeId>> = new Map();
  private readonly globalTopologicalOrder: NodeId[] = [];

  constructor(nodeDefinitions: GraphNodeDefinition[]) {
    // 1. Register nodes & validate against duplicate IDs
    for (const def of nodeDefinitions) {
      if (this.nodes.has(def.id)) {
        throw new InvalidNodeError(def.id, `Duplicate node ID found in graph definition`);
      }
      this.nodes.set(def.id, { ...def, dependencies: [...def.dependencies] });
      this.upstreamMap.set(def.id, new Set());
      this.downstreamMap.set(def.id, new Set());
    }

    // 2. Validate dependencies and build adjacency maps
    for (const [id, def] of this.nodes) {
      if (def.kind === 'input') {
        if (def.dependencies.length > 0) {
          throw new InvalidNodeError(id, `Input nodes must not declare upstream dependencies`);
        }
      } else {
        if (typeof def.calculate !== 'function') {
          throw new InvalidNodeError(id, `Calculated node must provide a deterministic calculation function`);
        }
      }

      for (const depId of def.dependencies) {
        if (!this.nodes.has(depId)) {
          throw new MissingDependencyError(id, depId);
        }
        this.upstreamMap.get(id)!.add(depId);
        this.downstreamMap.get(depId)!.add(id);
      }
    }

    // 3. Detect circular dependencies
    this.detectCycles();

    // 4. Compute global topological calculation order
    this.globalTopologicalOrder = this.computeTopologicalSort();
  }

  /**
   * Cycle detection using DFS with recursion stack tracking.
   * Throws CircularDependencyError with the exact cycle path if a cycle exists.
   */
  private detectCycles(): void {
    const visited = new Set<NodeId>();
    const recStack: NodeId[] = [];
    const inRecStack = new Set<NodeId>();

    const dfs = (nodeId: NodeId): void => {
      visited.add(nodeId);
      recStack.push(nodeId);
      inRecStack.add(nodeId);

      // Inspect downstream edges (from dependency -> dependent)
      const downstream = this.downstreamMap.get(nodeId) || new Set();
      for (const nextNodeId of downstream) {
        if (!visited.has(nextNodeId)) {
          dfs(nextNodeId);
        } else if (inRecStack.has(nextNodeId)) {
          // Cycle found! Extract cycle path from nextNodeId to current and back
          const cycleStartIdx = recStack.indexOf(nextNodeId);
          const cyclePath = recStack.slice(cycleStartIdx).concat(nextNodeId);
          throw new CircularDependencyError(cyclePath);
        }
      }

      recStack.pop();
      inRecStack.delete(nodeId);
    };

    for (const nodeId of this.nodes.keys()) {
      if (!visited.has(nodeId)) {
        dfs(nodeId);
      }
    }
  }

  /**
   * Computes topological sorting via Kahn's algorithm.
   */
  private computeTopologicalSort(): NodeId[] {
    // In-degree is the count of upstream dependencies
    const inDegree = new Map<NodeId, number>();
    for (const [id, def] of this.nodes) {
      inDegree.set(id, def.dependencies.length);
    }

    // Queue of nodes with 0 upstream dependencies (all input nodes)
    const queue: NodeId[] = [];
    for (const [id, deg] of inDegree) {
      if (deg === 0) {
        queue.push(id);
      }
    }

    const order: NodeId[] = [];

    while (queue.length > 0) {
      const current = queue.shift()!;
      order.push(current);

      const downstream = this.downstreamMap.get(current) || new Set();
      for (const nextId of downstream) {
        const remaining = (inDegree.get(nextId) || 0) - 1;
        inDegree.set(nextId, remaining);
        if (remaining === 0) {
          queue.push(nextId);
        }
      }
    }

    if (order.length !== this.nodes.size) {
      throw new CircularDependencyError(['<unresolved cycle>']);
    }

    return order;
  }

  /**
   * Returns a single node definition by ID.
   */
  public getNode(id: NodeId): GraphNodeDefinition | undefined {
    return this.nodes.get(id);
  }

  /**
   * Returns all node definitions in the graph.
   */
  public getAllNodes(): GraphNodeDefinition[] {
    return Array.from(this.nodes.values());
  }

  /**
   * Returns all directed edges in the graph (from upstream dependency -> to downstream dependent).
   */
  public getEdges(): GraphEdge[] {
    const edges: GraphEdge[] = [];
    for (const [toId, def] of this.nodes) {
      for (const fromId of def.dependencies) {
        edges.push({ from: fromId, to: toId });
      }
    }
    return edges;
  }

  /**
   * Returns direct upstream dependencies of a node.
   */
  public getDirectUpstream(id: NodeId): NodeId[] {
    return Array.from(this.upstreamMap.get(id) || []);
  }

  /**
   * Returns direct downstream dependents of a node.
   */
  public getDirectDownstream(id: NodeId): NodeId[] {
    return Array.from(this.downstreamMap.get(id) || []);
  }

  /**
   * Returns all transitive upstream ancestors of a node, sorted topologically.
   */
  public getTransitiveUpstream(id: NodeId): NodeId[] {
    const ancestors = new Set<NodeId>();
    const queue: NodeId[] = [id];

    while (queue.length > 0) {
      const curr = queue.shift()!;
      const parents = this.upstreamMap.get(curr) || new Set();
      for (const p of parents) {
        if (!ancestors.has(p)) {
          ancestors.add(p);
          queue.push(p);
        }
      }
    }

    // Filter global topological order to keep consistent sequence
    return this.globalTopologicalOrder.filter((n) => ancestors.has(n));
  }

  /**
   * Returns all transitive downstream descendants of a node, sorted topologically.
   */
  public getTransitiveDownstream(id: NodeId): NodeId[] {
    const descendants = new Set<NodeId>();
    const queue: NodeId[] = [id];

    while (queue.length > 0) {
      const curr = queue.shift()!;
      const children = this.downstreamMap.get(curr) || new Set();
      for (const c of children) {
        if (!descendants.has(c)) {
          descendants.add(c);
          queue.push(c);
        }
      }
    }

    // Filter global topological order to keep consistent sequence
    return this.globalTopologicalOrder.filter((n) => descendants.has(n));
  }

  /**
   * Returns global calculation order.
   */
  public getTopologicalOrder(): NodeId[] {
    return [...this.globalTopologicalOrder];
  }

  /**
   * Checks if node is an input node.
   */
  public isInput(id: NodeId): boolean {
    return this.nodes.get(id)?.kind === 'input';
  }

  /**
   * Checks if node is a calculated node.
   */
  public isCalculated(id: NodeId): boolean {
    const kind = this.nodes.get(id)?.kind;
    return kind === 'intermediate' || kind === 'output';
  }

  /**
   * Complete evaluation of all nodes in topological calculation order.
   */
  public evaluate(inputs: Record<NodeId, number>): GraphEvaluationResult {
    const values: Record<NodeId, number> = {};
    const proofs: Record<NodeId, string> = {};

    for (const nodeId of this.globalTopologicalOrder) {
      const node = this.nodes.get(nodeId)!;

      if (node.kind === 'input') {
        const rawVal = inputs[nodeId] ?? node.defaultValue;
        if (rawVal === undefined || rawVal === null || !Number.isFinite(rawVal)) {
          throw new CalculationError(
            nodeId,
            `Input node requires a finite numeric value. Received: ${String(rawVal)}`
          );
        }
        values[nodeId] = rawVal;
      } else {
        // Prepare direct dependencies
        const deps: Record<NodeId, number> = {};
        for (const depId of node.dependencies) {
          deps[depId] = values[depId];
        }

        try {
          const result = node.calculate!(deps, values);
          if (typeof result !== 'number' || !Number.isFinite(result)) {
            throw new Error(`Produced non-finite value: ${String(result)}`);
          }
          values[nodeId] = result;
          proofs[nodeId] = `${node.label} = ${node.format ? node.format(result) : result}`;
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          throw new CalculationError(nodeId, msg);
        }
      }
    }

    return {
      values,
      calculationOrder: [...this.globalTopologicalOrder],
      proofs,
    };
  }

  /**
   * Propagates changes incrementally.
   * Only affected descendants of the changed inputs are recalculated.
   * Unaffected nodes are preserved.
   */
  public propagate(
    changedNodeIds: NodeId[],
    currentValues: Record<NodeId, number>,
    newInputs: Record<NodeId, number>
  ): GraphPropagationResult {
    if (changedNodeIds.length === 0) {
      return {
        values: { ...currentValues },
        affectedNodeIds: [],
        recalculatedNodeIds: [],
        calculationOrder: [],
        proofs: {},
      };
    }

    // 1. Identify all affected descendants (transitive downstream)
    const affectedSet = new Set<NodeId>(changedNodeIds);
    for (const changedId of changedNodeIds) {
      const descendants = this.getTransitiveDownstream(changedId);
      for (const d of descendants) {
        affectedSet.add(d);
      }
    }

    // 2. Identify which affected nodes are calculated (need recomputation)
    const affectedCalculated = this.globalTopologicalOrder.filter(
      (id) => affectedSet.has(id) && this.isCalculated(id)
    );

    // 3. Clone current values and apply new input values
    const nextValues: Record<NodeId, number> = { ...currentValues };
    for (const changedId of changedNodeIds) {
      if (this.isInput(changedId)) {
        const val = newInputs[changedId];
        if (val === undefined || !Number.isFinite(val)) {
          throw new CalculationError(
            changedId,
            `Input node requires a finite numeric value. Received: ${String(val)}`
          );
        }
        nextValues[changedId] = val;
      }
    }

    // 4. Recalculate affected calculated nodes in strict topological sequence
    const proofs: Record<NodeId, string> = {};
    for (const nodeId of affectedCalculated) {
      const node = this.nodes.get(nodeId)!;
      const deps: Record<NodeId, number> = {};
      for (const depId of node.dependencies) {
        deps[depId] = nextValues[depId];
      }

      try {
        const res = node.calculate!(deps, nextValues);
        if (typeof res !== 'number' || !Number.isFinite(res)) {
          throw new Error(`Produced non-finite value: ${String(res)}`);
        }
        nextValues[nodeId] = res;
        proofs[nodeId] = `${node.label} = ${node.format ? node.format(res) : res}`;
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        throw new CalculationError(nodeId, msg);
      }
    }

    return {
      values: nextValues,
      affectedNodeIds: Array.from(affectedSet),
      recalculatedNodeIds: affectedCalculated,
      calculationOrder: affectedCalculated,
      proofs,
    };
  }
}
