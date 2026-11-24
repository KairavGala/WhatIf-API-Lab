/**
 * WhatIf Multi-Domain Simulation Platform - Main Registry & Entry Point
 *
 * Automatically registers all 4 core simulation domains:
 * 1. Business & Supply Chain (M1-M7)
 * 2. Personal Finance & Wealth (M8 Domain A)
 * 3. SaaS Subscription Economics (M8 Domain B)
 * 4. Cloud Infrastructure & Capacity (M8 Domain C)
 */

import { registerDomain } from './registry.js';
import { businessSupplyDomain } from './businessSupply/index.js';
import { personalFinanceDomain } from './personalFinance/index.js';
import { saasMetricsDomain } from './saasMetrics/index.js';
import { cloudInfrastructureDomain } from './cloudInfrastructure/index.js';

// Register all domains immediately on module evaluation
registerDomain(businessSupplyDomain);
registerDomain(personalFinanceDomain);
registerDomain(saasMetricsDomain);
registerDomain(cloudInfrastructureDomain);

export * from './types.js';
export * from './registry.js';
export { businessSupplyDomain } from './businessSupply/index.js';
export { personalFinanceDomain } from './personalFinance/index.js';
export { saasMetricsDomain } from './saasMetrics/index.js';
export { cloudInfrastructureDomain } from './cloudInfrastructure/index.js';
