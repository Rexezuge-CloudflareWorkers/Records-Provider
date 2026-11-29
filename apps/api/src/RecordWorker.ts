import { BadRequestError, InternalServerError, NotFoundError } from '@rexezuge/errors';
import { createApiApp } from '@rexezuge/http/hono';
import type { ApiApp, FamilyContext } from '@rexezuge/http/hono';
import { AbstractEntrypointWorker, BASE_WORKER_MESSAGES, createLogger } from '@rexezuge/runtime';
import { decodeBase64ToText, extractRecordKey, MAX_KV_KEY_BYTES } from '@record-provider/record-core';
import type { RecordKeyFailureReason } from '@record-provider/record-core';

const ALLOWED_METHOD = 'GET';
const PLAIN_TEXT_CONTENT_TYPE = 'text/plain; charset=utf-8';

/**
 * What a client is told when a path does not yield a key.
 *
 * The reason codes are `record-core`'s; the sentences are this API's, because a
 * message is a response concern and the parser is a pure function.
 */
const RECORD_KEY_FAILURE_MESSAGES = {
  missing: 'A record path is required.',
  'invalid-encoding': 'The record path contains invalid percent-encoding.',
  'key-too-long': `A record key must be at most ${MAX_KV_KEY_BYTES} bytes.`,
} as const satisfies Record<RecordKeyFailureReason, string>;

/**
 * `GET /<record-path>` — read one base64-encoded record.
 *
 * The HTTP surface is the kit's `createApiApp`: the request id, the security
 * headers, the method guard (`GET` only, `405` otherwise) and the error
 * boundary that maps every throw below to the family `Exception` envelope. This
 * is a catch-all text endpoint, not a JSON API, so it is registered as one
 * wildcard route rather than as an `@rexezuge/contracts` endpoint (a contract
 * names its path parameters and answers JSON).
 */
class RecordProviderWorker extends AbstractEntrypointWorker {
  private readonly app: ApiApp<Env> = createApiApp<Env>({
    logger: (env) => createLogger('api', 'Rexezuge-CloudflareWorkers/Records-Provider', env),
    // Every path is a record path, so `/docs` and `/openapi.json` must not shadow one.
    docs: false,
    // Every response of this worker, success or refusal, is a record read: none may be cached.
    sensitivePaths: [() => true],
    hardening: { methods: [ALLOWED_METHOD] },
    errors: {
      // A 5xx message is for operators: the kit masks it for the client and the raw cause goes here.
      reportUnhandled: (error) => {
        this.reportUnhandled(BASE_WORKER_MESSAGES.fetch, error);
      },
    },
    routes: (app) => {
      app.get('/*', (c: FamilyContext<Env>) => getRecord(c));
    },
  });

  protected async onRequest(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const response = await this.app.fetch(request, env, ctx);
    // TODO(sdk): the method guard's 405 carries no `Allow` header (RFC 9110 requires one); `hardening.methods` should add `Allow: <methods>`.
    if (response.status !== 405) {
      return response;
    }
    const headers = new Headers(response.headers);
    headers.set('Allow', ALLOWED_METHOD);
    return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  }

  protected onScheduled(): Promise<void> {
    // This worker declares no cron triggers; the platform never dispatches here.
    return Promise.resolve();
  }
}

async function getRecord(c: FamilyContext<Env>): Promise<Response> {
  const key = extractRecordKey(new URL(c.req.url).pathname);
  if (!key.ok) {
    throw new BadRequestError(RECORD_KEY_FAILURE_MESSAGES[key.error]);
  }

  const storedValue = await c.env.RECORD_CACHE.get(key.value);
  if (storedValue === null) {
    throw new NotFoundError('No record is stored under this path.');
  }

  return new Response(decodeStoredRecord(storedValue), { status: 200, headers: { 'Content-Type': PLAIN_TEXT_CONTENT_TYPE } });
}

/**
 * Decode one stored value, naming a corrupt record as a server fault: the
 * client asked for a record that exists, and what was stored under it is not
 * something this API can serve.
 */
function decodeStoredRecord(storedValue: string): string {
  try {
    return decodeBase64ToText(storedValue);
  } catch (cause: unknown) {
    throw new InternalServerError('The stored record is not valid base64-encoded UTF-8 text.', { cause });
  }
}

export { RecordProviderWorker };
