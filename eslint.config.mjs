/**
 * The repo lint config, assembled from the kit factory.
 *
 * `defineRepoLintConfig` (from `@rexezuge/tooling`) owns the plugin set, the
 * family's layered boundary table and the dynamic-`import()` guard generated
 * from that table. The layers (`record-core` is the zero-dependency base; the
 * worker app may import it) come from `.rexezuge.jsonc`, so there is no delta.
 */
import { defineRepoLintConfig } from '@rexezuge/tooling/eslint';

export default defineRepoLintConfig({
  scope: '@record-provider',
  tsconfigRootDir: import.meta.dirname,
});
