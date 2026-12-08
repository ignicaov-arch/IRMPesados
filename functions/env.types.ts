export interface IrmEnv {
  DB: D1Database;
  STORAGE: R2Bucket;
  CACHE_KV: KVNamespace;
}

const ALLOWED_ORIGINS = new Set([
  'https://irmpesados.pages.dev',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
  'http://localhost:8788',
  'http://127.0.0.1:8788',
]);

const PAGES_PREVIEW_RE = /^https:\/\/[a-z0-9-]+\.irmpesados\.pages\.dev$/i;

export function getAllowedCorsOrigin(origin: string | null): string | null {
  if (!origin || origin === 'null') return null;
  if (ALLOWED_ORIGINS.has(origin) || PAGES_PREVIEW_RE.test(origin)) return origin;
  return null;
}

export function jsonNoStore(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  const headers = new Headers({
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) {
      headers.set(k, v);
    }
  }
  return new Response(JSON.stringify(data), { status, headers });
}

export function errorResponse(message: string, status: number): Response {
  return jsonNoStore({ error: message }, status);
}

export function extractClientIp(request: Request): string {
  const cfIp = request.headers.get('cf-connecting-ip')?.trim();
  if (cfIp) return cfIp;
  const xff = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  return xff || 'local';
}

export function isAllowedMutationOrigin(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  const origin = request.headers.get('origin');
  if (origin) {
    if (getAllowedCorsOrigin(origin)) return true;
    try {
      return origin === new URL(request.url).origin;
    } catch {
      return false;
    }
  }
  const secFetchSite = request.headers.get('sec-fetch-site');
  if (secFetchSite && secFetchSite !== 'same-origin' && secFetchSite !== 'none') {
    return false;
  }
  return true;
}
