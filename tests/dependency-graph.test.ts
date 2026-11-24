import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  DependencyGraph,
  CircularDependencyError,
  MissingDependencyError,
  InvalidNodeError,
  CalculationError,
  type GraphNodeDefinition,
} from '../src/engine/graph/index.js';

describe('WhatIf Dependency Graph Engine - Construction & Validation', () => {
  test('creates a valid graph and computes topological calculation order', () => {
    const nodes: GraphNodeDefinition[] = [
      { id: 'a', label: 'Node A', kind: 'input', dependencies: [], defaultValue: 10 },
      {
        id: 'b',
        label: 'Node B',
        kind: 'intermediate',
        dependencies: ['a'],
        calculate: (deps) => deps.a * 2,
      },
      {
        id: 'c',
        label: 'Node C',
        kind: 'output',
        dependencies: ['b'],
        calculate: (deps) => deps.b + 5,
      },
    ];

    const graph = new DependencyGraph(nodes);
    const order = graph.getTopologicalOrder();

    assert.deepEqual(order, ['a', 'b', 'c']);
    assert.equal(graph.getAllNodes().length, 3);
    assert.equal(graph.isInput('a'), true);
    assert.equal(graph.isCalculated('b'), true);
    assert.equal(graph.isCalculated('c'), true);
  });

  test('correctly orders diamond dependencies', () => {
    // a -> b, a -> c; b -> d, c -> d
    const nodes: GraphNodeDefinition[] = [
      { id: 'a', label: 'A', kind: 'input', dependencies: [], defaultValue: 5 },
      { id: 'b', label: 'B', kind: 'intermediate', dependencies: ['a'], calculate: (d) => d.a + 1 },
      { id: 'c', label: 'C', kind: 'intermediate', dependencies: ['a'], calculate: (d) => d.a + 2 },
      { id: 'd', label: 'D', kind: 'output', dependencies: ['b', 'c'], calculate: (d) => d.b * d.c },
    ];

    const graph = new DependencyGraph(nodes);
    const order = graph.getTopologicalOrder();

    // 'a' must come first; 'd' must come last; 'b' and 'c' between 'a' and 'd'
    assert.equal(order[0], 'a');
    assert.equal(order[3], 'd');
    assert.ok(order.indexOf('b') > order.indexOf('a') && order.indexOf('b') < order.indexOf('d'));
    assert.ok(order.indexOf('c') > order.indexOf('a') && order.indexOf('c') < order.indexOf('d'));
  });

  test('throws MissingDependencyError when a dependency does not exist in graph', () => {
    const nodes: GraphNodeDefinition[] = [
      { id: 'a', label: 'A', kind: 'input', dependencies: [] },
      { id: 'b', label: 'B', kind: 'output', dependencies: ['ghostNode'], calculate: (d) => d.ghostNode + 1 },
    ];

    assert.throws(() => new DependencyGraph(nodes), (err: unknown) => {
      assert.ok(err instanceof MissingDependencyError);
      assert.equal(err.nodeId, 'b');
      assert.equal(err.missingDependencyId, 'ghostNode');
      return true;
    });
  });

  test('throws InvalidNodeError on duplicate node IDs', () => {
    const nodes: GraphNodeDefinition[] = [
      { id: 'dup', label: 'First', kind: 'input', dependencies: [] },
      { id: 'dup', label: 'Second', kind: 'input', dependencies: [] },
    ];

    assert.throws(() => new DependencyGraph(nodes), (err: unknown) => {
      assert.ok(err instanceof InvalidNodeError);
      assert.equal(err.nodeId, 'dup');
      return true;
    });
  });

  test('throws InvalidNodeError when an input node declares dependencies', () => {
    const nodes: GraphNodeDefinition[] = [
      { id: 'a', label: 'A', kind: 'input', dependencies: [] },
      { id: 'b', label: 'B', kind: 'input', dependencies: ['a'] },
    ];

    assert.throws(() => new DependencyGraph(nodes), (err: unknown) => {
      assert.ok(err instanceof InvalidNodeError);
      assert.equal(err.nodeId, 'b');
      return true;
    });
  });

  test('throws InvalidNodeError when a calculated node lacks a calculate function', () => {
    const nodes: GraphNodeDefinition[] = [
      { id: 'a', label: 'A', kind: 'input', dependencies: [] },
      { id: 'b', label: 'B', kind: 'output', dependencies: ['a'] },
    ];

    assert.throws(() => new DependencyGraph(nodes), (err: unknown) => {
      assert.ok(err instanceof InvalidNodeError);
      assert.equal(err.nodeId, 'b');
      return true;
    });
  });
});

describe('WhatIf Dependency Graph Engine - Cycle Detection', () => {
  test('detects direct 2-node cycle (A -> B -> A)', () => {
    const nodes: GraphNodeDefinition[] = [
      { id: 'a', label: 'A', kind: 'intermediate', dependencies: ['b'], calculate: (d) => d.b },
      { id: 'b', label: 'B', kind: 'intermediate', dependencies: ['a'], calculate: (d) => d.a },
    ];

    assert.throws(() => new DependencyGraph(nodes), (err: unknown) => {
      assert.ok(err instanceof CircularDependencyError);
      assert.ok(err.cyclePath.includes('a') && err.cyclePath.includes('b'));
      return true;
    });
  });

  test('detects multi-node transitive cycle (A -> B -> C -> A)', () => {
    const nodes: GraphNodeDefinition[] = [
      { id: 'a', label: 'A', kind: 'intermediate', dependencies: ['c'], calculate: (d) => d.c },
      { id: 'b', label: 'B', kind: 'intermediate', dependencies: ['a'], calculate: (d) => d.a },
      { id: 'c', label: 'C', kind: 'intermediate', dependencies: ['b'], calculate: (d) => d.b },
    ];

    assert.throws(() => new DependencyGraph(nodes), (err: unknown) => {
      assert.ok(err instanceof CircularDependencyError);
      assert.ok(err.message.includes('Circular dependency detected'));
      return true;
    });
  });
});

describe('WhatIf Dependency Graph Engine - Traversal & Queries', () => {
  const nodes: GraphNodeDefinition[] = [
    { id: 'root1', label: 'Root 1', kind: 'input', dependencies: [] },
    { id: 'root2', label: 'Root 2', kind: 'input', dependencies: [] },
    { id: 'mid1', label: 'Mid 1', kind: 'intermediate', dependencies: ['root1'], calculate: (d) => d.root1 },
    { id: 'mid2', label: 'Mid 2', kind: 'intermediate', dependencies: ['root1', 'root2'], calculate: (d) => d.root1 + d.root2 },
    { id: 'leaf', label: 'Leaf', kind: 'output', dependencies: ['mid1', 'mid2'], calculate: (d) => d.mid1 + d.mid2 },
    { id: 'unrelated', label: 'Unrelated Input', kind: 'input', dependencies: [] },
  ];

  const graph = new DependencyGraph(nodes);

  test('reports direct upstream and downstream correctly', () => {
    assert.deepEqual(graph.getDirectUpstream('mid1'), ['root1']);
    assert.deepEqual(graph.getDirectUpstream('mid2').sort(), ['root1', 'root2'].sort());
    assert.deepEqual(graph.getDirectDownstream('root1').sort(), ['mid1', 'mid2'].sort());
    assert.deepEqual(graph.getDirectDownstream('mid1'), ['leaf']);
  });

  test('reports transitive upstream ancestors', () => {
    const leafAncestors = graph.getTransitiveUpstream('leaf');
    assert.ok(leafAncestors.includes('mid1'));
    assert.ok(leafAncestors.includes('mid2'));
    assert.ok(leafAncestors.includes('root1'));
    assert.ok(leafAncestors.includes('root2'));
    assert.ok(!leafAncestors.includes('unrelated'));
  });

  test('reports transitive downstream descendants', () => {
    const root1Descendants = graph.getTransitiveDownstream('root1');
    assert.deepEqual(root1Descendants.sort(), ['mid1', 'mid2', 'leaf'].sort());

    const root2Descendants = graph.getTransitiveDownstream('root2');
    assert.deepEqual(root2Descendants.sort(), ['mid2', 'leaf'].sort());

    const unrelatedDescendants = graph.getTransitiveDownstream('unrelated');
    assert.deepEqual(unrelatedDescendants, []);
  });

  test('returns graph edges', () => {
    const edges = graph.getEdges();
    assert.equal(edges.length, 5); // root1->mid1, root1->mid2, root2->mid2, mid1->leaf, mid2->leaf
  });
});

describe('WhatIf Dependency Graph Engine - Evaluation & Incremental Propagation', () => {
  const nodes: GraphNodeDefinition[] = [
    // Branch 1: commercial
    { id: 'price', label: 'Price', kind: 'input', dependencies: [], defaultValue: 50 },
    { id: 'demand', label: 'Demand', kind: 'input', dependencies: [], defaultValue: 100 },
    {
      id: 'revenue',
      label: 'Revenue',
      kind: 'output',
      dependencies: ['price', 'demand'],
      calculate: (d) => d.price * d.demand,
      format: (v) => `$${v}`,
    },
    // Branch 2: operational
    { id: 'costPerUnit', label: 'Unit Cost', kind: 'input', dependencies: [], defaultValue: 20 },
    {
      id: 'cost',
      label: 'Total Cost',
      kind: 'output',
      dependencies: ['demand', 'costPerUnit'],
      calculate: (d) => d.demand * d.costPerUnit,
      format: (v) => `$${v}`,
    },
    // Convergence: profit
    {
      id: 'profit',
      label: 'Profit',
      kind: 'output',
      dependencies: ['revenue', 'cost'],
      calculate: (d) => d.revenue - d.cost,
      format: (v) => `$${v}`,
    },
  ];

  const graph = new DependencyGraph(nodes);

  test('evaluates entire graph deterministically from inputs', () => {
    const result = graph.evaluate({ price: 50, demand: 100, costPerUnit: 20 });

    assert.equal(result.values.price, 50);
    assert.equal(result.values.demand, 100);
    assert.equal(result.values.costPerUnit, 20);
    assert.equal(result.values.revenue, 5000);
    assert.equal(result.values.cost, 2000);
    assert.equal(result.values.profit, 3000);
    assert.equal(result.proofs.profit, 'Profit = $3000');
  });

  test('incremental propagation recalculates only affected descendants when price changes', () => {
    const initial = graph.evaluate({ price: 50, demand: 100, costPerUnit: 20 });

    // Only price changes from 50 to 75
    const propagation = graph.propagate(['price'], initial.values, { price: 75 });

    // price -> revenue -> profit
    assert.deepEqual(propagation.recalculatedNodeIds, ['revenue', 'profit']);
    assert.ok(propagation.affectedNodeIds.includes('price'));
    assert.ok(propagation.affectedNodeIds.includes('revenue'));
    assert.ok(propagation.affectedNodeIds.includes('profit'));

    // Independent branch 'cost' was NOT recalculated
    assert.ok(!propagation.recalculatedNodeIds.includes('cost'));
    assert.equal(propagation.values.cost, 2000); // Preserved exactly

    // Updated values
    assert.equal(propagation.values.price, 75);
    assert.equal(propagation.values.revenue, 7500);
    assert.equal(propagation.values.profit, 5500);
  });

  test('incremental propagation recalculates cost and profit when costPerUnit changes', () => {
    const initial = graph.evaluate({ price: 50, demand: 100, costPerUnit: 20 });

    // costPerUnit changes from 20 to 30
    const propagation = graph.propagate(['costPerUnit'], initial.values, { costPerUnit: 30 });

    // costPerUnit -> cost -> profit
    assert.deepEqual(propagation.recalculatedNodeIds, ['cost', 'profit']);
    assert.ok(!propagation.recalculatedNodeIds.includes('revenue'));
    assert.equal(propagation.values.revenue, 5000); // Preserved

    assert.equal(propagation.values.cost, 3000);
    assert.equal(propagation.values.profit, 2000);
  });

  test('throws CalculationError if node calculation produces NaN or non-finite', () => {
    const faultyNodes: GraphNodeDefinition[] = [
      { id: 'in', label: 'Input', kind: 'input', dependencies: [] },
      { id: 'out', label: 'Output', kind: 'output', dependencies: ['in'], calculate: () => Number.NaN },
    ];

    const faultyGraph = new DependencyGraph(faultyNodes);
    assert.throws(() => faultyGraph.evaluate({ in: 10 }), (err: unknown) => {
      assert.ok(err instanceof CalculationError);
      assert.equal(err.nodeId, 'out');
      return true;
    });
  });
});
