/**
 * The one frontend HTTP/configuration boundary. Feature slices own endpoint
 * functions under `features/<feature>/api/`; they use these helpers and return
 * transport DTOs. Feature mappers then turn DTOs into UI/domain models.
 */

import {
  NO_RETRY,
  retryDelayMs,
  shouldRetryRead,
  type RetryPolicy,
} from '@/lib/retryPolicy';

export const DIAGNOSTICS_HEADER = 'x-diagnostics-key';

const apiBaseUrl =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? 'http://localhost:9000' : undefined);
/** Configured API origin ('' when requests use relative URLs). */
export function getApiBaseUrl(): string {
  return (apiBaseUrl ?? '').replace(/\/+$/, '');
}

/**
 * Each attempt is aborted after this long. Reads make one attempt here; Query
 * owns their retries, and features not yet on Query use `getWithRetry` with
 * the budget in `config/queryDefaults.ts`.
 */
const REQUEST_TIMEOUT_MS = 15_000;

if (!apiBaseUrl && import.meta.env.PROD) {
  console.error(
    'VITE_API_URL is not configured. API requests will use relative URLs.',
  );
}

export type QueryParams = Record<
  string,
  string | number | boolean | null | undefined
>;

export type RequestOptions = { headers?: HeadersInit };

export class ApiError extends Error {
  constructor(
    public readonly status: number,
    statusText: string,
    /** The error response's parsed JSON body, when it had one. */
    public readonly body?: unknown,
  ) {
    super(`API request failed: ${status} ${statusText}`.trim());
    this.name = 'ApiError';
  }
}

/**
 * Keeps query values out of feature URL construction. Optional values are not
 * emitted, matching the previous client behavior.
 */
function urlFor(path: string, params?: QueryParams): string {
  const query = new URLSearchParams();
  for (const [key, value] of Object.entries(params ?? {})) {
    if (value !== null && value !== undefined && value !== '') {
      query.set(key, String(value));
    }
  }

  const url = apiBaseUrl
    ? `${apiBaseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
    : path;
  const serialized = query.toString();
  return serialized
    ? `${url}${url.includes('?') ? '&' : '?'}${serialized}`
    : url;
}

/** The parsed JSON in `text`, or undefined when it is not JSON. */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** Sends one JSON request with a timeout and returns the parsed body; throws ApiError on a non-OK status. */
async function request<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  path: string,
  requestBody?: unknown,
  params?: QueryParams,
  options?: RequestOptions,
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  const headers = new Headers(options?.headers);
  const body =
    requestBody === undefined
      ? undefined
      : typeof requestBody === 'string'
        ? requestBody
        : JSON.stringify(requestBody);

  if (body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  try {
    const response = await fetch(urlFor(path, params), {
      method,
      headers,
      body,
      signal: controller.signal,
    });
    const text = await response.text();
    if (!response.ok) {
      throw new ApiError(response.status, response.statusText, parseJson(text));
    }
    try {
      return JSON.parse(text) as T;
    } catch {
      return text as T;
    }
  } finally {
    clearTimeout(timeout);
  }
}

/** Resolves after `ms` milliseconds; used to space out retries. */
function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Runs one request, retrying transient failures as `retryPolicy` allows (none
 * by default). Logs only the final failure, then re-throws so callers keep
 * their own error UI.
 */
async function send<T>(
  attempt: () => Promise<T>,
  retryPolicy: RetryPolicy = NO_RETRY,
): Promise<T> {
  for (let retryIndex = 0; ; retryIndex++) {
    try {
      return await attempt();
    } catch (error) {
      if (!shouldRetryRead(retryPolicy, retryIndex, error)) {
        console.error('API request failed:', error);
        throw error;
      }
      await delay(retryDelayMs(retryPolicy, retryIndex));
    }
  }
}

/** True when a non-production build answers this PWHL read from the mock. */
function isPwhlMockRead(params?: QueryParams): boolean {
  return (
    import.meta.env.MODE !== 'production' &&
    import.meta.env.VITE_PWHL_MOCK === 'true' &&
    params?.league === 'pwhl'
  );
}

/** The mock's answer for a PWHL read (see `isPwhlMockRead`). */
function readPwhlMock<T>(path: string): Promise<T> {
  return import('@/lib/pwhlMock').then(
    (mock) => mock.answerPwhlRequest(path) as T,
  );
}

/**
 * Sends one GET with `retryPolicy`. In a non-production build with
 * `VITE_PWHL_MOCK=true`, `league=pwhl` reads are answered by the mock; the
 * build folds the checks to constants, so production ships no mock.
 */
function read<T>(
  retryPolicy: RetryPolicy,
  path: string,
  params?: QueryParams,
  options?: RequestOptions,
): Promise<T> {
  if (isPwhlMockRead(params)) return readPwhlMock<T>(path);
  return send(
    () => request<T>('GET', path, undefined, params, options),
    retryPolicy,
  );
}

/**
 * Shared GET wrapper: one attempt with the request timeout. Query owns the
 * retries of reads it runs; feature callers retain ownership of user-facing
 * error UI.
 */
export function get<T>(
  path: string,
  params?: QueryParams,
  options?: RequestOptions,
): Promise<T> {
  return read<T>(NO_RETRY, path, params, options);
}

/**
 * GET that retries transient failures as `retryPolicy` allows (pass
 * `READ_RETRY_POLICY` from `config/queryDefaults.ts`). For reads not yet on
 * Query; each feature drops it when it moves (ARCH-10 and ARCH-11), so no read
 * is retried twice.
 */
export function getWithRetry<T>(
  retryPolicy: RetryPolicy,
  path: string,
  params?: QueryParams,
  options?: RequestOptions,
): Promise<T> {
  return read<T>(retryPolicy, path, params, options);
}

/**
 * Shared POST wrapper: returns `response.data`, and logs then re-throws so
 * callers keep their own error UI.
 */
export function post<T>(
  path: string,
  requestBody?: unknown,
  options?: RequestOptions,
): Promise<T> {
  return send(() => request<T>('POST', path, requestBody, undefined, options));
}

/**
 * Shared PUT wrapper: returns `response.data`, and logs then re-throws so
 * callers keep their own error UI.
 */
export function put<T>(
  path: string,
  requestBody?: unknown,
  options?: RequestOptions,
): Promise<T> {
  return send(() => request<T>('PUT', path, requestBody, undefined, options));
}

/**
 * Shared PATCH wrapper: returns `response.data`, and logs then re-throws so
 * callers keep their own error UI.
 */
export function patch<T>(
  path: string,
  data?: unknown,
  options?: RequestOptions,
): Promise<T> {
  return send(() => request<T>('PATCH', path, data, undefined, options));
}

/**
 * Shared DELETE wrapper: returns `response.data`, and logs then re-throws so
 * callers keep their own error UI. `requestBody` is an optional JSON body.
 */
export function del<T>(
  path: string,
  options?: RequestOptions,
  requestBody?: unknown,
): Promise<T> {
  return send(() =>
    request<T>('DELETE', path, requestBody, undefined, options),
  );
}
