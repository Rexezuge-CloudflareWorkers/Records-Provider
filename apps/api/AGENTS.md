# Record-Provider — Worker

Scope: `apps/api/**`. Parent index: `../../AGENTS.md`.

- `src/RecordWorker.ts` — `RecordProviderWorker extends AbstractEntrypointWorker`, whose HTTP surface is `createApiApp` (one wildcard `GET /*` route; not an `@rexezuge/contracts` endpoint, because the path is a catch-all and the response is `text/plain`). `GET /<record-path>` → `RECORD_CACHE.get(key)` → base64-decode → `200 text/plain`. No auth, no writes. `onScheduled` is a no-op (no cron triggers).
- `src/index.ts` — instantiates `RecordProviderWorker` as the default export (excluded from coverage, per repo pattern).
- `src/types.d.ts` — `type Env = CloudflareEnv` global.
- Key mapping: `pathname.slice(1)` → strip trailing `/+` → `decodeURIComponent`, in `record-core`. The reasons come back as a `Result` (`missing` | `invalid-encoding` | `key-too-long`) and the worker maps them to `400` envelopes; `/` → `400`, bad `%`-encoding → `400`, key bytes `>512` → `400`.
- KV miss → `404`. Corrupt base64 / non-UTF-8 bytes → `500` (masked message). Non-`GET` (including `HEAD`) → `405` from the kit's method guard; the worker adds `Allow: GET` (`TODO(sdk)`: the guard should).
- Every response — success, refusal, and unexpected failure — carries `Cache-Control: no-store` (`sensitivePaths: [() => true]`) and `X-Request-Id`; refusals carry the family envelope. A `5xx` logs the kit's static line plus `reportUnhandled` with the raw cause. `/docs` and `/openapi.json` are not served (`docs: false`): they are record paths.
- `packages/record-core` holds pure logic (`RecordKeyUtil`, `RecordCodecUtil`); the worker only does I/O.
