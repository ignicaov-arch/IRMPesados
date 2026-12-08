import { centsToInputString, parseBrlInputToCents } from '../../../domain/deal.rules';
import { DealPriority, DealRecord, MACHINE_CATEGORIES } from '../../../domain/deal.types';

interface DealSummaryTabProps {
  draft: DealRecord;
  onChange: (patch: Partial<DealRecord>) => void;
}

export function DealSummaryTab({ draft, onChange }: DealSummaryTabProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
      <div className="sm:col-span-2">
        <label htmlFor="ws-client" className="block text-sm font-semibold mb-1.5">Cliente / Razão Social</label>
        <input id="ws-client" className="ui-input" value={draft.client_name} onChange={(e) => onChange({ client_name: e.target.value })} />
      </div>
      <div>
        <label htmlFor="ws-doc" className="block text-sm font-semibold mb-1.5">CPF / CNPJ</label>
        <input id="ws-doc" className="ui-input" value={draft.client_document} onChange={(e) => onChange({ client_document: e.target.value })} />
      </div>
      <div>
        <label htmlFor="ws-phone" className="block text-sm font-semibold mb-1.5">Telefone / WhatsApp</label>
        <input id="ws-phone" className="ui-input" value={draft.client_phone} onChange={(e) => onChange({ client_phone: e.target.value })} />
      </div>
      <div>
        <label htmlFor="ws-city" className="block text-sm font-semibold mb-1.5">Cidade / UF</label>
        <input id="ws-city" className="ui-input" value={draft.client_city_uf} onChange={(e) => onChange({ client_city_uf: e.target.value })} />
      </div>
      <div>
        <label htmlFor="ws-seller" className="block text-sm font-semibold mb-1.5">Vendedor</label>
        <input id="ws-seller" className="ui-input" value={draft.seller_name} onChange={(e) => onChange({ seller_name: e.target.value })} />
      </div>
      <div>
        <label htmlFor="ws-cat" className="block text-sm font-semibold mb-1.5">Categoria</label>
        <select id="ws-cat" className="ui-select" value={draft.machine_category} onChange={(e) => onChange({ machine_category: e.target.value })}>
          {MACHINE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="ws-model" className="block text-sm font-semibold mb-1.5">Modelo da Máquina</label>
        <input id="ws-model" className="ui-input" value={draft.machine_model} onChange={(e) => onChange({ machine_model: e.target.value })} />
      </div>
      <div>
        <label htmlFor="ws-year" className="block text-sm font-semibold mb-1.5">Ano</label>
        <input id="ws-year" className="ui-input" value={draft.machine_year} onChange={(e) => onChange({ machine_year: e.target.value })} />
      </div>
      <div>
        <label htmlFor="ws-hours" className="block text-sm font-semibold mb-1.5">Horímetro</label>
        <input id="ws-hours" className="ui-input" value={draft.machine_hours} onChange={(e) => onChange({ machine_hours: e.target.value })} />
      </div>
      <div>
        <label htmlFor="ws-val" className="block text-sm font-semibold mb-1.5">Valor da Máquina (R$)</label>
        <input id="ws-val" className="ui-input" inputMode="numeric" defaultValue={centsToInputString(draft.machine_value_cents)} onBlur={(e) => onChange({ machine_value_cents: parseBrlInputToCents(e.target.value) })} />
      </div>
      <div>
        <label htmlFor="ws-prio" className="block text-sm font-semibold mb-1.5">Prioridade</label>
        <select id="ws-prio" className="ui-select" value={draft.priority} onChange={(e) => onChange({ priority: e.target.value as DealPriority })}>
          <option value="normal">Normal</option>
          <option value="alta">Alta</option>
          <option value="urgente">Urgente</option>
        </select>
      </div>
    </div>
  );
}
