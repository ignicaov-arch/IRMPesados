import { CreateDealInput, UpdateDealInput } from '../../../domain/deal.schemas';
import {
  AttachmentCategory,
  BoardSummary,
  DealActivity,
  DealAttachment,
  DealRecord,
  DealStage,
} from '../../../domain/deal.types';

const WORKER_API_BASE = 'https://irmpesados-worker.ignicaov.workers.dev';

export function resolveApiUrl(path: string): string {
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('.pages.dev')) {
    return `${WORKER_API_BASE}${path}`;
  }
  return path;
}

async function readJsonOrThrow<T>(res: Response): Promise<T> {
  const payload = (await res.json().catch(() => ({}))) as T & { error?: string };
  if (!res.ok) {
    throw new Error(payload.error || `Erro HTTP ${res.status}`);
  }
  return payload;
}

export async function fetchDealsBoard(filters?: {
  q?: string;
  priority?: string;
  fresh?: boolean;
}): Promise<{ deals: DealRecord[]; summary: BoardSummary }> {
  const params = new URLSearchParams();
  if (filters?.q?.trim()) params.set('q', filters.q.trim());
  if (filters?.priority?.trim()) params.set('priority', filters.priority.trim());
  if (filters?.fresh !== false) params.set('fresh', '1');
  const qs = params.toString();
  const res = await fetch(resolveApiUrl(`/api/deals${qs ? `?${qs}` : ''}`), { cache: 'no-store' });
  return readJsonOrThrow(res);
}

export async function fetchDealDetail(id: string): Promise<{
  deal: DealRecord;
  attachments: DealAttachment[];
  activities: DealActivity[];
}> {
  const res = await fetch(resolveApiUrl(`/api/deals/${encodeURIComponent(id)}`), { cache: 'no-store' });
  return readJsonOrThrow(res);
}

export async function createDealApi(input: CreateDealInput): Promise<{ deal: DealRecord }> {
  const res = await fetch(resolveApiUrl('/api/deals'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': crypto.randomUUID(),
    },
    body: JSON.stringify(input),
  });
  return readJsonOrThrow(res);
}

export async function updateDealApi(id: string, patch: UpdateDealInput): Promise<{ deal: DealRecord }> {
  const res = await fetch(resolveApiUrl(`/api/deals/${encodeURIComponent(id)}`), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  return readJsonOrThrow(res);
}

export async function moveDealStageApi(
  id: string,
  stage: DealStage,
  version?: number
): Promise<{ deal: DealRecord }> {
  const res = await fetch(resolveApiUrl(`/api/deals/${encodeURIComponent(id)}/stage`), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ stage, version }),
  });
  return readJsonOrThrow(res);
}

export async function deleteDealApi(id: string): Promise<{ deleted: boolean }> {
  const res = await fetch(resolveApiUrl(`/api/deals/${encodeURIComponent(id)}`), {
    method: 'DELETE',
  });
  return readJsonOrThrow(res);
}

export async function uploadDealAttachmentApi(
  dealId: string,
  category: AttachmentCategory,
  file: File,
  caption: string
): Promise<{ attachment: DealAttachment }> {
  const form = new FormData();
  form.append('category', category);
  form.append('caption', caption);
  form.append('file', file);
  const res = await fetch(resolveApiUrl(`/api/deals/${encodeURIComponent(dealId)}/attachments`), {
    method: 'POST',
    body: form,
  });
  return readJsonOrThrow(res);
}

export async function deleteAttachmentApi(attachmentId: string): Promise<{ deleted: boolean }> {
  const res = await fetch(resolveApiUrl(`/api/attachments/${encodeURIComponent(attachmentId)}`), {
    method: 'DELETE',
  });
  return readJsonOrThrow(res);
}
