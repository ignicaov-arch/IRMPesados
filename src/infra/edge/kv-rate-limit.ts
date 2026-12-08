import { BoardSummary, DealRecord } from '../../domain/deal.types';

const BOARD_CACHE_KEY = 'board:summary:v1';

export async function checkRateLimit(
  kv: KVNamespace | undefined,
  bucketKey: string,
  maxRequests: number,
  windowSeconds: number
): Promise<{ allowed: boolean; retryAfterSec: number }> {
  if (!kv) return { allowed: true, retryAfterSec: 0 };
  const nowBucket = Math.floor(Date.now() / (windowSeconds * 1000));
  const fullKey = `rl:${bucketKey}:${nowBucket}`;
  const raw = await kv.get(fullKey);
  const current = raw ? Number.parseInt(raw, 10) : 0;

  if (Number.isFinite(current) && current >= maxRequests) {
    return { allowed: false, retryAfterSec: windowSeconds };
  }

  await kv.put(fullKey, String((Number.isFinite(current) ? current : 0) + 1), {
    expirationTtl: windowSeconds + 10,
  });
  return { allowed: true, retryAfterSec: 0 };
}

export interface CachedBoardPayload {
  deals: DealRecord[];
  summary: BoardSummary;
  cachedAt: string;
}

export async function readBoardSummaryCache(kv: KVNamespace | undefined): Promise<CachedBoardPayload | null> {
  if (!kv) return null;
  try {
    const raw = await kv.get(BOARD_CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as CachedBoardPayload;
  } catch {
    return null;
  }
}

export async function writeBoardSummaryCache(
  kv: KVNamespace | undefined,
  payload: CachedBoardPayload
): Promise<void> {
  if (!kv) return;
  await kv.put(BOARD_CACHE_KEY, JSON.stringify(payload), { expirationTtl: 120 });
}

export async function purgeBoardSummaryCache(kv: KVNamespace | undefined): Promise<void> {
  if (!kv) return;
  await kv.delete(BOARD_CACHE_KEY);
}
