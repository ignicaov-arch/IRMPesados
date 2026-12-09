import { useEffect, useRef, useState } from 'react';
import { parseBrlInputToCents } from '../../../domain/deal.rules';
import { CreateDealInput } from '../../../domain/deal.schemas';
import { DealPriority, MACHINE_CATEGORIES, PAYMENT_METHODS } from '../../../domain/deal.types';
import { attachDialogLightDismissFallback } from '../../../shared/dom/dialogEnhancements';
import { CloseIcon } from '../../../shared/icons/IrmIcons';

interface NewDealDialogProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (input: CreateDealInput) => Promise<void>;
}

export function NewDealDialog({ open, onClose, onSubmit }: NewDealDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientDoc, setClientDoc] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientCity, setClientCity] = useState('');
  const [sellerName, setSellerName] = useState('Bruno');
  const [priority, setPriority] = useState<DealPriority>('normal');
  const [category, setCategory] = useState<string>(MACHINE_CATEGORIES[0]);
  const [model, setModel] = useState('');
  const [year, setYear] = useState('');
  const [hours, setHours] = useState('');
  const [valueInput, setValueInput] = useState('');
  const [entryInput, setEntryInput] = useState('');
  const [method, setMethod] = useState<string>(PAYMENT_METHODS[0]);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;
    if (open && !dlg.open) dlg.showModal();
    if (!open && dlg.open) dlg.close();
    return attachDialogLightDismissFallback(dlg, onClose);
  }, [open, onClose]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await onSubmit({
        client_name: clientName,
        client_document: clientDoc,
        client_phone: clientPhone,
        client_city_uf: clientCity,
        seller_name: sellerName || 'Bruno',
        priority,
        machine_category: category,
        machine_model: model,
        machine_year: year,
        machine_hours: hours,
        machine_value_cents: parseBrlInputToCents(valueInput),
        first_payment_cents: parseBrlInputToCents(entryInput),
        first_payment_method: method,
        structuring_notes: notes,
      });
      setClientName('');
      setModel('');
      setValueInput('');
      setEntryInput('');
      setNotes('');
      onClose();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Erro ao criar ficha.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <dialog ref={dialogRef} closedby="any" onClose={onClose} aria-labelledby="new-deal-title" className="irm-dialog">
      <div className="flex flex-col max-h-[calc(100dvh-24px)]">
        <div className="irm-frosted-bar px-6 py-4 border-b shrink-0 flex items-center justify-between gap-3">
          <div>
            <h1 id="new-deal-title" className="text-xl font-semibold text-[var(--ui-ink)]">
              Nova Ficha Pré-Aprovada
            </h1>
            <p className="text-sm text-[var(--ui-muted)]">Gera ticket sequencial automático no sistema</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="irm-btn min-h-[48px] min-w-[48px] rounded-2xl border border-[var(--ui-border)] flex items-center justify-center cursor-pointer"
          >
            <CloseIcon size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="ui-scroll-area p-6 flex-1 min-h-0 flex flex-col gap-4">
          {errorMsg && (
            <div role="alert" className="p-3.5 rounded-xl bg-red-600/12 text-red-700 dark:text-red-300 text-sm font-medium">
              {errorMsg}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="sm:col-span-2">
              <label htmlFor="nd-client" className="block text-sm font-semibold mb-1.5">Cliente / Empresa *</label>
              <input id="nd-client" className="ui-input" required minLength={2} value={clientName} onChange={(e) => setClientName(e.target.value)} placeholder="Ex.: Terraplenagem Vale Verde Ltda" />
            </div>
            <div>
              <label htmlFor="nd-doc" className="block text-sm font-semibold mb-1.5">CPF ou CNPJ</label>
              <input id="nd-doc" className="ui-input" value={clientDoc} onChange={(e) => setClientDoc(e.target.value)} placeholder="00.000.000/0001-00" />
            </div>
            <div>
              <label htmlFor="nd-phone" className="block text-sm font-semibold mb-1.5">Telefone / WhatsApp</label>
              <input id="nd-phone" type="tel" className="ui-input" value={clientPhone} onChange={(e) => setClientPhone(e.target.value)} placeholder="(31) 99999-0000" />
            </div>
            <div>
              <label htmlFor="nd-city" className="block text-sm font-semibold mb-1.5">Cidade / UF</label>
              <input id="nd-city" className="ui-input" value={clientCity} onChange={(e) => setClientCity(e.target.value)} placeholder="Belo Horizonte / MG" />
            </div>
            <div>
              <label htmlFor="nd-seller" className="block text-sm font-semibold mb-1.5">Vendedor Responsável</label>
              <input id="nd-seller" className="ui-input" value={sellerName} onChange={(e) => setSellerName(e.target.value)} />
            </div>
            <div>
              <label htmlFor="nd-cat" className="block text-sm font-semibold mb-1.5">Categoria da Máquina *</label>
              <select id="nd-cat" className="ui-select" value={category} onChange={(e) => setCategory(e.target.value)}>
                {MACHINE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="nd-model" className="block text-sm font-semibold mb-1.5">Marca / Modelo *</label>
              <input id="nd-model" className="ui-input" required minLength={2} value={model} onChange={(e) => setModel(e.target.value)} placeholder="Ex.: JCB 3CX 4x4 ou CAT 320" />
            </div>
            <div>
              <label htmlFor="nd-year" className="block text-sm font-semibold mb-1.5">Ano</label>
              <input id="nd-year" className="ui-input" inputMode="numeric" value={year} onChange={(e) => setYear(e.target.value)} placeholder="2023" />
            </div>
            <div>
              <label htmlFor="nd-hours" className="block text-sm font-semibold mb-1.5">Horímetro / Km</label>
              <input id="nd-hours" className="ui-input" value={hours} onChange={(e) => setHours(e.target.value)} placeholder="2.400h" />
            </div>
            <div>
              <label htmlFor="nd-val" className="block text-sm font-semibold mb-1.5">Valor da Máquina (R$) *</label>
              <input id="nd-val" className="ui-input" required inputMode="numeric" value={valueInput} onChange={(e) => setValueInput(e.target.value)} placeholder="450000,00 (em centavos ou R$)" />
            </div>
            <div>
              <label htmlFor="nd-entry" className="block text-sm font-semibold mb-1.5">Previsão 1º Pagamento (R$)</label>
              <input id="nd-entry" className="ui-input" inputMode="numeric" value={entryInput} onChange={(e) => setEntryInput(e.target.value)} placeholder="90000,00" />
            </div>
            <div>
              <label htmlFor="nd-method" className="block text-sm font-semibold mb-1.5">Forma do 1º Pagamento</label>
              <select id="nd-method" className="ui-select" value={method} onChange={(e) => setMethod(e.target.value)}>
                {PAYMENT_METHODS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="nd-prio" className="block text-sm font-semibold mb-1.5">Prioridade</label>
              <select id="nd-prio" className="ui-select" value={priority} onChange={(e) => setPriority(e.target.value as DealPriority)}>
                <option value="normal">Normal</option>
                <option value="alta">Alta</option>
                <option value="urgente">Urgente</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="nd-notes" className="block text-sm font-semibold mb-1.5">Resumo Inicial da Estruturação</label>
              <textarea id="nd-notes" className="ui-textarea" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Condições pré-aprovadas, permuta, observações..." />
            </div>
          </div>

          <div className="pt-2 flex flex-col sm:flex-row justify-end gap-3">
            <button type="button" onClick={onClose} className="irm-btn min-h-[52px] px-6 rounded-2xl border border-[var(--ui-border)] font-semibold cursor-pointer">
              Cancelar
            </button>
            <button type="submit" disabled={submitting} className="irm-btn min-h-[52px] px-7 rounded-2xl bg-[#0071e3] text-white font-semibold cursor-pointer disabled:opacity-60">
              {submitting ? 'Gerando Ticket...' : 'Criar Ficha Pré-Aprovada'}
            </button>
          </div>
        </form>
      </div>
    </dialog>
  );
}
