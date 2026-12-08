import { IrmEnv, jsonNoStore } from '../env.types';

export const onRequestGet: PagesFunction<IrmEnv> = async ({ env }) => {
  if (!env.DB) {
    return jsonNoStore(
      {
        status: 'ok',
        edge: 'pages',
        apiWorker: 'https://irmpesados-worker.ignicaov.workers.dev',
        timestamp: new Date().toISOString(),
      },
      200
    );
  }

  let dbOk = false;
  let kvOk = false;
  const r2Ok = Boolean(env.STORAGE);

  try {
    const row = await env.DB.prepare('SELECT 1 AS ok').first<{ ok: number }>();
    dbOk = row?.ok === 1;
  } catch {
    dbOk = false;
  }

  try {
    await env.CACHE_KV.get('health:ping');
    kvOk = true;
  } catch {
    kvOk = false;
  }

  const healthy = dbOk && kvOk && r2Ok;
  return jsonNoStore(
    {
      status: healthy ? 'ok' : 'degraded',
      db: dbOk,
      kv: kvOk,
      r2: r2Ok,
      timestamp: new Date().toISOString(),
    },
    healthy ? 200 : 503
  );
};

export const onRequestHead: PagesFunction<IrmEnv> = async () => {
  return new Response(null, {
    status: 200,
    headers: { 'Cache-Control': 'private, no-store' },
  });
};
