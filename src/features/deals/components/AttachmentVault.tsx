import { useId, useState } from 'react';
import { AttachmentCategory, ATTACHMENT_CATEGORY_LABELS, DealAttachment } from '../../../domain/deal.types';
import { CameraUploadIcon, TrashIcon } from '../../../shared/icons/IrmIcons';
import { deleteAttachmentApi, resolveApiUrl, uploadDealAttachmentApi } from '../api/deals.client';

interface AttachmentVaultProps {
  dealId: string;
  category: AttachmentCategory;
  attachments: ReadonlyArray<DealAttachment>;
  onUploaded: (att: DealAttachment) => void;
  onDeleted: (attId: string) => void;
}

export function AttachmentVault({ dealId, category, attachments, onUploaded, onDeleted }: AttachmentVaultProps) {
  const inputId = useId();
  const [caption, setCaption] = useState('');
  const [uploading, setUploading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const scoped = attachments.filter((a) => a.category === category);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setErrorMsg('');
    setUploading(true);
    try {
      const res = await uploadDealAttachmentApi(dealId, category, file, caption || file.name);
      onUploaded(res.attachment);
      setCaption('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao enviar arquivo.');
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (attId: string) => {
    setErrorMsg('');
    try {
      await deleteAttachmentApi(attId);
      onDeleted(attId);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao excluir anexo.');
    }
  };

  return (
    <section className="p-4 rounded-[24px] border border-[var(--ui-border)] bg-[var(--ui-surface-hover)] flex flex-col gap-3">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <div>
          <h3 className="text-base font-semibold text-[var(--ui-ink)]">
            Fotos e Arquivos: {ATTACHMENT_CATEGORY_LABELS[category]}
          </h3>
          <p className="text-xs text-[var(--ui-muted)]">
            Aceita câmera/foto (JPG, PNG, WebP) ou PDF até 10 MB direto no cofre R2
          </p>
        </div>
        <span className="text-xs font-semibold px-3 py-1 rounded-full bg-[var(--ui-surface-solid)] border border-[var(--ui-border)] self-start">
          {scoped.length} arquivo(s)
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <div className="sm:col-span-7">
          <label htmlFor={`${inputId}-caption`} className="sr-only">
            Descrição do arquivo
          </label>
          <input
            id={`${inputId}-caption`}
            type="text"
            className="ui-input"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Legenda opcional (ex.: Comprovante PIX, CNH, Foto Chassi)"
          />
        </div>
        <div className="sm:col-span-5">
          <label
            htmlFor={inputId}
            className={`irm-btn min-h-[52px] px-4 rounded-2xl bg-[#0071e3] hover:bg-[#0062c4] text-white font-semibold text-sm flex items-center justify-center gap-2 cursor-pointer ${
              uploading ? 'opacity-60 pointer-events-none' : ''
            }`}
          >
            <CameraUploadIcon size={20} />
            <span>{uploading ? 'Enviando...' : 'Fotografar / Anexar'}</span>
          </label>
          <input
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp,application/pdf"
            onChange={handleFileChange}
            className="sr-only"
          />
        </div>
      </div>

      {errorMsg && (
        <p role="alert" className="text-sm font-medium text-red-600 dark:text-red-400">
          {errorMsg}
        </p>
      )}

      {scoped.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {scoped.map((att) => {
            const isImage = att.mime_type.startsWith('image/');
            const fileUrl = resolveApiUrl(`/api/attachments/${encodeURIComponent(att.id)}`);
            return (
              <div
                key={att.id}
                className="p-3 rounded-[20px] border border-[var(--ui-border)] bg-[var(--ui-surface-solid)] flex items-center gap-3"
              >
                {isImage ? (
                  <img
                    src={fileUrl}
                    alt={att.caption || att.original_name}
                    width={64}
                    height={64}
                    loading="lazy"
                    className="h-16 w-16 rounded-lg object-cover shrink-0 border border-[var(--ui-border)]"
                  />
                ) : (
                  <div className="h-16 w-16 rounded-lg bg-[#0071e3]/12 text-[#0071e3] font-bold text-xs flex items-center justify-center shrink-0">
                    PDF
                  </div>
                )}

                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold text-[var(--ui-ink)] truncate">
                    {att.caption || att.original_name}
                  </p>
                  <p className="text-xs text-[var(--ui-muted)]">
                    {Math.max(1, Math.round(att.size_bytes / 1024))} KB
                  </p>
                  <a
                    href={fileUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-semibold text-[#0071e3] dark:text-[#60a5fa] underline inline-block mt-1"
                  >
                    Abrir arquivo
                  </a>
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(att.id)}
                  aria-label={`Remover ${att.caption || att.original_name}`}
                  className="irm-btn min-h-[48px] min-w-[48px] rounded-xl border border-[var(--ui-border)] text-red-600 hover:bg-red-600/10 flex items-center justify-center cursor-pointer"
                >
                  <TrashIcon size={18} />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
