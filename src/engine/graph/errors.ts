/**
 * WhatIf Dependency Graph Engine - Custom Error Classes
 * Structured, descriptive errors for validation and cycle detection.
 */

export class GraphError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GraphError';
  }
}

export class CircularDependencyError extends GraphError {
  public readonly cyclePath: string[];

  constructor(cyclePath: string[]) {
    super(`Circular dependency detected in graph: ${cyclePath.join(' -> ')}`);
    this.name = 'CircularDependencyError';
    this.cyclePath = cyclePath;
  }
}

export class MissingDependencyError extends GraphError {
  public readonly nodeId: string;
  public readonly missingDependencyId: string;

  constructor(nodeId: string, missingDependencyId: string) {
    super(`Graph validation error: Node '${nodeId}' references missing dependency '${missingDependencyId}'`);
    this.name = 'MissingDependencyError';
    this.nodeId = nodeId;
    this.missingDependencyId = missingDependencyId;
  }
}

export class InvalidNodeError extends GraphError {
  public readonly nodeId: string;

  constructor(nodeId: string, reason: string) {
    super(`Invalid node '${nodeId}': ${reason}`);
    this.name = 'InvalidNodeError';
    this.nodeId = nodeId;
  }
}

export class CalculationError extends GraphError {
  public readonly nodeId: string;

  constructor(nodeId: string, details: string) {
    super(`Calculation error at node '${nodeId}': ${details}`);
    this.name = 'CalculationError';
    this.nodeId = nodeId;
  }
}
