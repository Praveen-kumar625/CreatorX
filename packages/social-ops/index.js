/* Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. */
'use strict';

/**
 * @CreatorX/social-ops — public entry.
 *
 * Usage:
 *   const so = require('@CreatorX/social-ops');
 *   const ops = so.createSocialOps({ fetch });
 */

const capabilities = require('./capabilities');
const refusals = require('./refusals');
const result = require('./result');
const oauth = require('./oauth');
const adapt = require('./adapt');
const connectors = require('./connectors');
const pipeline = require('./pipeline');
const edm = require('./edm');
const community = require('./community');
const matrix = require('./matrix');

function manifest() {
  const all = capabilities.listPlatforms();
  return {
    name: '@CreatorX/social-ops',
    version: '0.1.0',
    holdsCredentials: false,
    platforms: all.map((p) => ({
      id: p.id,
      label: p.label,
      region: p.region,
      publishMode: p.publishMode,
      publishModeBeforeAudit: p.publishModeBeforeAudit || null,
      oauth: p.auth.kind.startsWith('oauth'),
      pricing: p.pricing || null,
      tokens: p.tokens || null,
      aiLabel: p.aiLabel || null,
      apiVersion: p.apiVersion || null,
      limits: p.limits,
      requiresPlatformAudit: p.requiresPlatformAudit,
      endpointsVerified: p.endpointsVerified,
    })),
    capabilities: {
      oauth: all.filter((p) => p.auth.kind.startsWith('oauth')).map((p) => p.id),
      manualPackage: capabilities.platformsByMode(capabilities.PUBLISH_MODES.MANUAL_PACKAGE).map((p) => p.id),
      apiDraft: capabilities.platformsByMode(capabilities.PUBLISH_MODES.API_DRAFT).map((p) => p.id),
      apiDirect: capabilities.platformsByMode(capabilities.PUBLISH_MODES.API_DIRECT).map((p) => p.id),
    },
    refusals: refusals.REFUSALS,
    hostResponsibilities: [
      'Persist and encrypt OAuth tokens and app credentials',
      'Provide fetch, LLM, and image generator dependencies',
      'Enforce tenant isolation, scheduling, and human approval gates',
    ],
  };
}

function createSocialOps(depsIn = {}) {
  const deps = result.resolveDeps(depsIn);
  return {
    capabilities,
    refusals,
    oauth,
    adapt,
    connectors,
    pipeline,
    edm,
    community,
    matrix,
    manifest,
    validate(platform, payload) {
      const c = connectors.getConnector(platform);
      if (!c) return [`unknown platform: ${platform}`];
      return c.validate(payload);
    },
    async publish(platform, credentials, payload) {
      const c = connectors.getConnector(platform);
      if (!c) return result.fail(`unknown platform: ${platform}`, { kind: 'client' });
      return c.publish(credentials, payload, deps);
    },
    async fetchMetrics(platform, credentials, externalId) {
      const c = connectors.getConnector(platform);
      if (!c) return { available: false, reason: `unknown platform: ${platform}` };
      return c.fetchMetrics(credentials, externalId, deps);
    },
  };
}

module.exports = {
  capabilities,
  refusals,
  result,
  oauth,
  adapt,
  connectors,
  pipeline,
  edm,
  community,
  matrix,
  manifest,
  createSocialOps,
};
