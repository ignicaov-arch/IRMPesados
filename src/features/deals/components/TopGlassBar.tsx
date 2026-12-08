import { PlusIcon, SearchIcon, SunMoonIcon, TractorIcon } from '../../../shared/icons/IrmIcons';

interface TopGlassBarProps {
  query: string;
  onQueryChange: (val: string) => void;
  priorityFilter: string;
  onPriorityChange: (val: string) => void;
  viewMode: 'kanban' | 'list';
  onViewModeChange: (mode: 'kanban' | 'list') => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenNewDeal: () => void;
}

export function TopGlassBar(props: TopGlassBarProps) {
  return (
    <header className="irm-liquid-header sticky top-0 z-30 border-b">
      <div className="max-w-screen-2xl mx-auto px-4 sm:px-6 lg:px-8 py-3.5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-[#0071e3] text-white flex items-center justify-center shadow-sm">
              <TractorIcon size={24} />
            </div>
            <div>
              <h1 className="text-lg sm:text-xl font-semibold tracking-[-0.02em] leading-tight">
                IRM System
              </h1>
              <p className="text-xs sm:text-sm text-[var(--ui-muted)]">
                Operação Comercial · Fichas Pré-Aprovadas
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={props.onToggleTheme}
            aria-label={props.theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
            className="irm-btn lg:hidden min-h-[48px] min-w-[48px] px-3 rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface-solid)] flex items-center justify-center cursor-pointer"
          >
            <SunMoonIcon size={20} />
          </button>
        </div>

        <nav aria-label="Controles do painel" className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <search className="relative flex-1 sm:min-w-[230px]">
            <label htmlFor="deal-search-input" className="sr-only">
              Buscar por cliente, ticket ou máquina
            </label>
            <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--ui-muted)]">
              <SearchIcon size={18} />
            </span>
            <input
              id="deal-search-input"
              type="search"
              value={props.query}
              onChange={(e) => props.onQueryChange(e.target.value)}
              placeholder="Buscar cliente, ticket ou máquina..."
              className="ui-input ui-input-search"
            />
          </search>

          <div className="grid grid-cols-2 sm:flex items-center gap-2.5">
            <div>
              <label htmlFor="priority-filter" className="sr-only">
                Filtrar por prioridade
              </label>
              <select
                id="priority-filter"
                value={props.priorityFilter}
                onChange={(e) => props.onPriorityChange(e.target.value)}
                className="ui-select sm:w-[155px]"
              >
                <option value="">Todas Prioridades</option>
                <option value="urgente">Urgente</option>
                <option value="alta">Alta</option>
                <option value="normal">Normal</option>
              </select>
            </div>

            <div className="flex p-1 rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface-solid)]">
              <button
                type="button"
                onClick={() => props.onViewModeChange('kanban')}
                className={`irm-btn flex-1 min-h-[44px] px-3.5 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
                  props.viewMode === 'kanban'
                    ? 'bg-[#0071e3] text-white'
                    : 'text-[var(--ui-muted)] hover:text-[var(--ui-ink)]'
                }`}
              >
                Kanban
              </button>
              <button
                type="button"
                onClick={() => props.onViewModeChange('list')}
                className={`irm-btn flex-1 min-h-[44px] px-3.5 rounded-xl text-sm font-semibold cursor-pointer transition-colors ${
                  props.viewMode === 'list'
                    ? 'bg-[#0071e3] text-white'
                    : 'text-[var(--ui-muted)] hover:text-[var(--ui-ink)]'
                }`}
              >
                Lista
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={props.onToggleTheme}
            aria-label={props.theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
            className="irm-btn hidden lg:inline-flex min-h-[52px] min-w-[52px] px-3.5 rounded-2xl border border-[var(--ui-border)] bg-[var(--ui-surface-solid)] items-center justify-center cursor-pointer"
          >
            <SunMoonIcon size={20} />
          </button>

          <button
            type="button"
            onClick={props.onOpenNewDeal}
            className="irm-btn irm-btn-lg min-h-[52px] px-5 rounded-full bg-[#0071e3] hover:bg-[#0062c4] text-white font-semibold text-base inline-flex items-center justify-center gap-2 shadow-sm cursor-pointer whitespace-nowrap"
          >
            <PlusIcon size={20} />
            <span>Nova Ficha</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
