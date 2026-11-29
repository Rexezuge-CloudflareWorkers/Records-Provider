import { defineUnitVitestConfig } from '@rexezuge/tooling/vitest';

/**
 * The unit suite: resolver and coverage floors.
 *
 * The alias table, the `cloudflare:*` mocks and the inlining that keeps
 * `@rexezuge/*` inside Vite's pipeline all come from the kit factory, derived
 * from the manifest's layers (`record-core`, `api`). The coverage floor is the
 * manifest's `quality.coverage` (100 across the board).
 */
export default defineUnitVitestConfig({
  scope: '@record-provider',
  root: new URL('.', import.meta.url).href,
  coverageInclude: ['apps/api/src/**/*.ts', 'packages/**/src/**/*.ts'],
});
