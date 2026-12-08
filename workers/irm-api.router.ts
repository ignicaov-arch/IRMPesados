import {
  errorResponse,
  extractClientIp,
  getAllowedCorsOrigin,
  IrmEnv,
  isAllowedMutationOrigin,
} from '../functions/env.types';
import { onRequestGet as healthGet, onRequestHead as healthHead } from '../functions/api/health';
import { onRequestGet as dealsGet, onRequestPost as dealsPost } from '../functions/api/deals/index';
import {
  onRequestDelete as dealDelete,
  onRequestGet as dealGet,
  onRequestPatch as dealPatch,
} from '../functions/api/deals/[id]/index';
import { onRequestPatch as dealStagePatch } from '../functions/api/deals/[id]/stage';
import { onRequestPost as dealAttachmentPost } from '../functions/api/deals/[id]/attachments';
import {
  onRequestDelete as attachmentDelete,
  onRequestGet as attachmentGet,
} from '../functions/api/attachments/[attachmentId]';
import { checkRateLimit } from '../src/infra/edge/kv-rate-limit';

function withCorsHeaders(response: Response, allowedOrigin: string | null): Response {
  const headers = new Headers(response.headers);
  headers.set('X-Content-Type-Options', 'nosniff');
  if (allowedOrigin) {
    headers.set('Access-Control-Allow-Origin', allowedOrigin);
    headers.set('Vary', 'Origin');
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function makeWorkerCtx(request: Request, env: IrmEnv, params: Record<string, string> = {}) {
  return {
    request,
    env,
    params,
    waitUntil: () => {},
    passThroughOnException: () => {},
    next: async () => new Response('ok', { status: 200 }),
    data: {},
  } as unknown as Parameters<PagesFunction<IrmEnv>>[0];
}

async function routeApiHandler(request: Request, env: IrmEnv, pathname: string): Promise<Response> {
  const method = request.method.toUpperCase();
  if (pathname === '/api/health') {
    if (method === 'GET') return healthGet(makeWorkerCtx(request, env));
    if (method === 'HEAD') return healthHead(makeWorkerCtx(request, env));
    return errorResponse('Método não permitido.', 405);
  }
  if (pathname === '/api/deals') {
    if (method === 'GET') return dealsGet(makeWorkerCtx(request, env));
    if (method === 'POST') return dealsPost(makeWorkerCtx(request, env));
    return errorResponse('Método não permitido.', 405);
  }
  const stageMatch = pathname.match(/^\/api\/deals\/([^/]+)\/stage$/);
  if (stageMatch && method === 'PATCH') {
    return dealStagePatch(makeWorkerCtx(request, env, { id: decodeURIComponent(stageMatch[1]) }));
  }
  const dealAttMatch = pathname.match(/^\/api\/deals\/([^/]+)\/attachments$/);
  if (dealAttMatch && method === 'POST') {
    return dealAttachmentPost(makeWorkerCtx(request, env, { id: decodeURIComponent(dealAttMatch[1]) }));
  }
  const dealMatch = pathname.match(/^\/api\/deals\/([^/]+)$/);
  if (dealMatch) {
    const id = decodeURIComponent(dealMatch[1]);
    if (method === 'GET') return dealGet(makeWorkerCtx(request, env, { id }));
    if (method === 'PATCH') return dealPatch(makeWorkerCtx(request, env, { id }));
    if (method === 'DELETE') return dealDelete(makeWorkerCtx(request, env, { id }));
    return errorResponse('Método não permitido.', 405);
  }
  const attMatch = pathname.match(/^\/api\/attachments\/([^/]+)$/);
  if (attMatch) {
    const attachmentId = decodeURIComponent(attMatch[1]);
    if (method === 'GET') return attachmentGet(makeWorkerCtx(request, env, { attachmentId }));
    if (method === 'DELETE') return attachmentDelete(makeWorkerCtx(request, env, { attachmentId }));
    return errorResponse('Método não permitido.', 405);
  }
  return errorResponse('Endpoint não encontrado.', 404);
}

export async function handleWorkerApiRequest(request: Request, env: IrmEnv): Promise<Response> {
  const url = new URL(request.url);
  const allowedOrigin = getAllowedCorsOrigin(request.headers.get('origin'));
  const method = request.method.toUpperCase();

  if (method === 'OPTIONS') {
    const headers = new Headers({
      'Access-Control-Allow-Methods': 'GET, HEAD, POST, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Idempotency-Key',
      'Access-Control-Max-Age': '86400',
    });
    if (allowedOrigin) {
      headers.set('Access-Control-Allow-Origin', allowedOrigin);
      headers.set('Vary', 'Origin');
    }
    return new Response(null, { status: 204, headers });
  }

  if (!isAllowedMutationOrigin(request)) {
    return withCorsHeaders(errorResponse('Origem não autorizada para esta operação.', 403), allowedOrigin);
  }

  const isWrite = !['GET', 'HEAD'].includes(method);
  const ip = extractClientIp(request);
  const rl = await checkRateLimit(env.CACHE_KV, `${isWrite ? 'w' : 'r'}:${ip}`, isWrite ? 90 : 240, 60);
  if (!rl.allowed) {
    return withCorsHeaders(
      new Response(JSON.stringify({ error: 'Limite de requisições excedido.' }), {
        status: 429,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'private, no-store',
          'Retry-After': String(rl.retryAfterSec),
        },
      }),
      allowedOrigin
    );
  }

  try {
    const res = await routeApiHandler(request, env, url.pathname);
    return withCorsHeaders(res, allowedOrigin);
  } catch (err) {
    console.error('Worker API error:', err instanceof Error ? err.message : 'unknown');
    return withCorsHeaders(errorResponse('Erro interno ao processar requisição.', 500), allowedOrigin);
  }
}
