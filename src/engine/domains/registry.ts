/**
 * WhatIf Multi-Domain Platform - Domain Registry
 *
 * Provides central registration, discovery, and retrieval for simulation domains.
 */

import type { DomainDefinition, DomainId } from './types.js';

const DOMAIN_REGISTRY = new Map<DomainId, DomainDefinition>();

export const DEFAULT_DOMAIN_ID: DomainId = 'business_supply';

export function registerDomain(domain: DomainDefinition): void {
  DOMAIN_REGISTRY.set(domain.id, domain);
}

export function getDomain(id: DomainId): DomainDefinition {
  const domain = DOMAIN_REGISTRY.get(id);
  if (!domain) {
    // Graceful fallback to default domain
    const fallback = DOMAIN_REGISTRY.get(DEFAULT_DOMAIN_ID);
    if (fallback) return fallback;
    throw new Error(`Domain "${id}" not found in registry and default domain unavailable`);
  }
  return domain;
}

export function getAllDomains(): DomainDefinition[] {
  return Array.from(DOMAIN_REGISTRY.values());
}

export function isValidDomainId(id: string): id is DomainId {
  return DOMAIN_REGISTRY.has(id as DomainId);
}
