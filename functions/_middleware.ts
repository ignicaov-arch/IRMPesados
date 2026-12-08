import { checkRateLimit } from '../src/infra/edge/kv-rate-limit';
import { errorResponse, extractClientIp, IrmEnv, isAllowedMutationOrigin } from './env.types';

export const onRequest: PagesFunction<IrmEnv> = async (context) => {
  const { request, env, next } = context;
  const url = new URL(request.url);

  if (url.pathname.startsWith('/api/')) {
    if (!isAllowedMutationOrigin(request)) {
      return errorResponse('Origem não autorizada para esta operação.', 403);
    }
    const isWrite = !['GET', 'HEAD', 'OPTIONS'].includes(request.method.toUpperCase());
    const ip = extractClientIp(request);
    const limit = isWrite ? 90 : 240;
    const rl = await checkRateLimit(env.CACHE_KV, `${isWrite ? 'w' : 'r'}:${ip}`, limit, 60);
    if (!rl.allowed) {
      return new Response(JSON.stringify({ error: 'Limite de requisições excedido.' }), {
        status: 429,
        headers: {
          'Content-Type': 'application/json; charset=utf-8',
          'Cache-Control': 'private, no-store',
          'Retry-After': String(rl.retryAfterSec),
        },
      });
    }
  }

  try {
    const response = await next();
    const headers = new Headers(response.headers);
    headers.set('X-Content-Type-Options', 'nosniff');
    if (url.pathname.startsWith('/api/')) {
      headers.set('Cache-Control', headers.get('Cache-Control') || 'private, no-store');
    }
    return new Response(response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  } catch (err) {
    console.error('Unhandled API error:', err instanceof Error ? err.message : 'unknown');
    return errorResponse('Erro interno ao processar requisição.', 500);
  }
};
