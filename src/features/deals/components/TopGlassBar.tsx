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
    <header className="irm-liquid-header sticky top-0 z-30 border-b shrink-0">
      <div className="max-w-[1680px] mx-auto px-3 sm:px-5 lg:px-6 py-2 lg:py-1.5 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="h-8 w-8 lg:h-9 lg:w-9 rounded-xl bg-[#0071e3] text-white flex items-center justify-center shadow-sm shrink-0">
              <TractorIcon size={17} />
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <h1 className="text-[14px] sm:text-[15px] lg:text-[17px] font-semibold tracking-[-0.02em] leading-none whitespace-nowrap">
                IRM System
              </h1>
              <span className="hidden xl:inline-flex px-2 py-0.5 rounded-full text-[11px] font-medium bg-[var(--ui-surface-solid)] border border-[var(--ui-border)] text-[var(--ui-muted)]">
                Pré-Aprovadas
              </span>
            </div>
          </div>

          <div className="flex items-center gap-1 lg:hidden shrink-0">
            <div className="flex p-0.5 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-solid)]">
              <button
                type="button"
                onClick={() => props.onViewModeChange('kanban')}
                className={`irm-btn min-h-[36px] px-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  props.viewMode === 'kanban'
                    ? 'bg-[#0071e3] text-white'
                    : 'text-[var(--ui-muted)]'
                }`}
              >
                Kanban
              </button>
              <button
                type="button"
                onClick={() => props.onViewModeChange('list')}
                className={`irm-btn min-h-[36px] px-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                  props.viewMode === 'list'
                    ? 'bg-[#0071e3] text-white'
                    : 'text-[var(--ui-muted)]'
                }`}
              >
                Lista
              </button>
            </div>

            <button
              type="button"
              onClick={props.onToggleTheme}
              aria-label={props.theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
              className="irm-btn min-h-[40px] min-w-[40px] rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-solid)] flex items-center justify-center cursor-pointer"
            >
              <SunMoonIcon size={17} />
            </button>

            <button
              type="button"
              onClick={props.onOpenNewDeal}
              className="irm-btn min-h-[40px] px-2.5 rounded-full bg-[#0071e3] hover:bg-[#0062c4] text-white font-semibold text-xs inline-flex items-center gap-1 shadow-sm cursor-pointer whitespace-nowrap"
            >
              <PlusIcon size={15} />
              <span>Nova</span>
            </button>
          </div>
        </div>

        <nav aria-label="Controles do painel" className="flex items-center gap-2 lg:gap-2">
          <search className="relative flex-1 min-w-0 lg:w-[240px] lg:flex-none">
            <label htmlFor="deal-search-input" className="sr-only">
              Buscar por cliente, ticket ou máquina
            </label>
            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ui-muted)]">
              <SearchIcon size={16} />
            </span>
            <input
              id="deal-search-input"
              type="search"
              value={props.query}
              onChange={(e) => props.onQueryChange(e.target.value)}
              placeholder="Buscar cliente, ticket..."
              className="ui-input ui-input-search ui-control-bar"
            />
          </search>

          <div className="w-[142px] lg:w-[156px] shrink-0">
            <label htmlFor="priority-filter" className="sr-only">
              Filtrar por prioridade
            </label>
            <select
              id="priority-filter"
              value={props.priorityFilter}
              onChange={(e) => props.onPriorityChange(e.target.value)}
              className="ui-select ui-control-bar"
            >
              <option value="">Prioridades</option>
              <option value="urgente">Urgente</option>
              <option value="alta">Alta</option>
              <option value="normal">Normal</option>
            </select>
          </div>

          <div className="hidden lg:flex p-0.5 rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-solid)] h-[38px] items-center">
            <button
              type="button"
              onClick={() => props.onViewModeChange('kanban')}
              className={`irm-btn h-[30px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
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
              className={`irm-btn h-[30px] px-3 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                props.viewMode === 'list'
                  ? 'bg-[#0071e3] text-white'
                  : 'text-[var(--ui-muted)] hover:text-[var(--ui-ink)]'
              }`}
            >
              Lista
            </button>
          </div>

          <button
            type="button"
            onClick={props.onToggleTheme}
            aria-label={props.theme === 'dark' ? 'Ativar tema claro' : 'Ativar tema escuro'}
            className="irm-btn hidden lg:inline-flex h-[38px] w-[38px] rounded-xl border border-[var(--ui-border)] bg-[var(--ui-surface-solid)] items-center justify-center cursor-pointer"
          >
            <SunMoonIcon size={18} />
          </button>

          <button
            type="button"
            onClick={props.onOpenNewDeal}
            className="irm-btn hidden lg:inline-flex h-[38px] px-4 rounded-full bg-[#0071e3] hover:bg-[#0062c4] text-white font-semibold text-sm items-center justify-center gap-1.5 shadow-sm cursor-pointer whitespace-nowrap"
          >
            <PlusIcon size={17} />
            <span>Nova Ficha</span>
          </button>
        </nav>
      </div>
    </header>
  );
}
