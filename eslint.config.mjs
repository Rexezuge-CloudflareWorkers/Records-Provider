/**
 * The repo lint config, assembled from the kit factory.
 *
 * `defineRepoLintConfig` (from `@rexezuge/tooling`) owns the plugin set, the
 * family's layered boundary table and the dynamic-`import()` guard generated
 * from that table. The layers (`record-core` is the zero-dependency base; the
 * worker app may import it) come from `.rexezuge.jsonc`, so there is no delta.
 */
import { defineRepoLintConfig } from '@rexezuge/tooling/eslint';

const config = defineRepoLintConfig({
  scope: '@record-provider',
  tsconfigRootDir: import.meta.dirname,
});

// TODO(sdk): a manifest with no `browser` layer and no `features.web` makes the factory emit the browser-globals
// block with `files: []`, which ESLint rejects ("Expected value to be a non-empty array"). The factory should omit
// the block when `browserDirs` is empty; until then drop it here.
export default config.filter((entry) => entry.files === undefined || entry.files.length > 0);
