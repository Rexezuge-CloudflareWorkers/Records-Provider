# AGENTS.md

Guidance for agents working in Record-Provider.

## Overview

Record-Provider is a Cloudflare Worker + pnpm workspace (`@record-provider/monorepo`, `packageManager: pnpm@11.2.2`), built on the `@rexezuge/*` kernel (SDK 1.15.0, pinned in the `catalog:` of `pnpm-workspace.yaml`). The family conventions and charter live in the SDK repo (`docs/conventions.md`, `docs/design-charter.md`, `docs/workflows.md`); this file only records what is specific to this repo. `.rexezuge.jsonc` is the family manifest (layers, KV binding, coverage floor); `pnpm exec rexezuge doctor` scores conformance and `rexezuge sync` repairs it.

- **Core**: public `GET /<record-path>` reads KV `RECORD_CACHE`, base64-decodes the stored value, returns `200 text/plain`. See `apps/api/AGENTS.md`.
- **Packages**: `packages/record-core` holds pure key/codec logic — zero `@record-provider/*` deps, `@rexezuge/shared` only.

## Kernel

- `@rexezuge/runtime` — `AbstractEntrypointWorker` base (`fetch`/`scheduled` wiring, `reportUnhandled`), `createLogger`.
- `@rexezuge/http/hono` — `createApiApp`: request id, security headers (`no-store` everywhere here), method guard (`GET` only), error boundary and the family envelope. `docs` is off because every path is a record path.
- `@rexezuge/errors` — error taxonomy; `createApiApp`'s boundary maps every throw to the family envelope `{"Exception":{"Type","Message"}}`.
- `@rexezuge/shared` — `Result`/`ok`/`err` and the Base64 byte codec.
- `@rexezuge/tooling` — ESLint / Vitest factories, god-file budget, `.github` templates.

## Cloudflare Documentation

**STOP.** APIs, limits, and behavior change frequently. Before any Workers or KV task, retrieve current official docs.

- Workers: https://developers.cloudflare.com/workers/
- KV read pairs: https://developers.cloudflare.com/kv/api/read-key-value-pairs/
- KV limits: https://developers.cloudflare.com/kv/platform/limits/
- Worker errors: https://developers.cloudflare.com/workers/observability/errors/

## Commands

Plain `pnpm` is canonical (CI uses `pnpm/action-setup@v4` + `setup-node node 24`).

```bash
pnpm install
pnpm run checks   # typecheck + lint + format:check + check:god-files + test:coverage
pnpm run typegen   # after changing wrangler bindings
pnpm run prepare-config  # `rexezuge prepare-wrangler`: template → wrangler.jsonc + provision RECORD_CACHE (named in the manifest)
pnpm exec wrangler dev
pnpm exec wrangler deploy
```

## Import Direction

```
Layer 0: packages/record-core   — @rexezuge/shared only, zero @record-provider/* deps
Layer 5: apps/api   → record-core + @rexezuge/{runtime,errors,http}
```

Enforced by the `@rexezuge/tooling` boundary table generated from the manifest's `layers`.

## Index

| Area                                  | Guide                |
| ------------------------------------- | -------------------- |
| Record worker, key mapping, responses | `apps/api/AGENTS.md` |
| Bindings, wrangler, deploy            | `README.md`          |
