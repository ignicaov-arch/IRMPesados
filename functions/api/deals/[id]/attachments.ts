import { UploadAttachmentMetaSchema } from '../../../../src/domain/deal.schemas';
import { MAX_ATTACHMENT_BYTES, verifyAttachmentMagicBytes } from '../../../../src/domain/file-magic.rules';
import { insertAttachmentInD1 } from '../../../../src/infra/d1/attachment.repository';
import { findDealByIdInD1, insertDealActivity } from '../../../../src/infra/d1/deal.repository';
import { purgeBoardSummaryCache } from '../../../../src/infra/edge/kv-rate-limit';
import { errorResponse, IrmEnv, jsonNoStore } from '../../../env.types';

export const onRequestPost: PagesFunction<IrmEnv> = async ({ params, request, env }) => {
  const dealId = String(params.id || '').trim();
  if (!dealId) return errorResponse('Ficha não encontrada.', 404);

  const deal = await findDealByIdInD1(env.DB, dealId);
  if (!deal) return errorResponse('Ficha não encontrada.', 404);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return errorResponse('Formato multipart/form-data inválido.', 400);
  }

  const meta = UploadAttachmentMetaSchema.safeParse({
    category: form.get('category'),
    caption: typeof form.get('caption') === 'string' ? form.get('caption') : '',
  });
  if (!meta.success) {
    return errorResponse('Categoria ou legenda inválida.', 400);
  }

  const fileEntry = form.get('file');
  if (!fileEntry || typeof fileEntry === 'string') {
    return errorResponse('Arquivo obrigatório não enviado.', 400);
  }

  if (fileEntry.size <= 0 || fileEntry.size > MAX_ATTACHMENT_BYTES) {
    return errorResponse('Arquivo excede o limite de 10 MB.', 413);
  }

  const buffer = new Uint8Array(await fileEntry.arrayBuffer());
  const verified = verifyAttachmentMagicBytes(buffer);
  if (!verified) {
    return errorResponse('Tipo de arquivo não permitido. Envie JPG, PNG, WebP ou PDF válido.', 415);
  }

  const attachmentId = crypto.randomUUID();
  const r2Key = `deals/${dealId}/${meta.data.category}/${attachmentId}.${verified.extension}`;

  await env.STORAGE.put(r2Key, buffer, {
    httpMetadata: { contentType: verified.mimeType },
  });

  const attachment = await insertAttachmentInD1(env.DB, {
    id: attachmentId,
    dealId,
    category: meta.data.category,
    r2Key,
    originalName: fileEntry.name || `anexo.${verified.extension}`,
    caption: meta.data.caption,
    mimeType: verified.mimeType,
    sizeBytes: buffer.byteLength,
  });

  await insertDealActivity(env.DB, dealId, 'ATTACHMENT_ADDED', `Anexo adicionado em ${meta.data.category}.`);
  await purgeBoardSummaryCache(env.CACHE_KV);
  return jsonNoStore({ attachment }, 201);
};
