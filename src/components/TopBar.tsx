import {
  Database,
  FileDown,
  HelpCircle,
  Menu,
  Moon,
  SlidersHorizontal,
  Sun,
  UserCheck,
} from 'lucide-react';
import { DatasetMeta, FilterState, PageId } from '../types/hr';

interface TopBarProps {
  activePage: PageId;
  meta: DatasetMeta;
  filters: FilterState;
  activeFilterCount: number;
  filteredCount: number;
  totalCount: number;
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  onOpenMobileNav: () => void;
  onToggleFilterPanel: () => void;
  filterPanelOpen: boolean;
  onOpenDatasetModal: () => void;
  onOpenGuideModal: () => void;
  onExportPDF: () => void;
}

const PAGE_TITLES: Record<PageId, string> = {
  overview: 'Executive Overview',
  analytics: 'Workforce Analytics',
  'deep-dive': 'Attrition Deep Dive',
  'employee-insights': 'Employee Insights',
  'story-desk': 'AI Story Desk',
  'action-centre': 'HR Action Centre',
  'data-explorer': 'Data Explorer',
};

export function TopBar({
  activePage,
  meta,
  activeFilterCount,
  filteredCount,
  totalCount,
  theme,
  onToggleTheme,
  onOpenMobileNav,
  onToggleFilterPanel,
  filterPanelOpen,
  onOpenDatasetModal,
  onOpenGuideModal,
  onExportPDF,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4 border-b border-slate-200/80 dark:border-[#9B5CFF]/20 bg-white/85 dark:bg-[#090D1F]/80 backdrop-blur-xl">
      {/* Zone 1: Menu toggle + Active View Title & Clean Unboxed Metadata */}
      <div className="flex items-center gap-3.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="lg:hidden min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl text-[#4B5578] dark:text-[#9EA8CC] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <h1 className="font-display font-bold text-base sm:text-lg tracking-tight text-[#090D1F] dark:text-[#F7F8FF] truncate">
            {PAGE_TITLES[activePage]}
          </h1>
          <div className="hidden md:flex items-center gap-2 text-xs text-[#4B5578] dark:text-[#9EA8CC] whitespace-nowrap">
            <span>{meta.reportingPeriodLabel}</span>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={onOpenDatasetModal}
              className="inline-flex items-center gap-1 font-medium hover:text-[#6B2ED6] dark:hover:text-[#21D4FD] transition-colors cursor-pointer"
            >
              <Database className="w-3 h-3" />
              <span>{meta.sourceType}</span>
            </button>
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {filteredCount.toLocaleString()}/{totalCount.toLocaleString()} selected
              {activeFilterCount > 0 ? ` (${activeFilterCount} active)` : ''}
            </span>
          </div>
        </div>
      </div>

      {/* Zone 2: Interactive Workspace Controls */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleFilterPanel}
          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer border ${
            filterPanelOpen || activeFilterCount > 0
              ? 'bg-[#9B5CFF]/15 border-[#9B5CFF]/50 text-[#6B2ED6] dark:text-[#21D4FD] shadow-[0_0_16px_-6px_rgba(155,92,255,0.5)]'
              : 'bg-slate-50 dark:bg-[#151A35]/80 border-slate-200 dark:border-[#9B5CFF]/20 text-[#090D1F] dark:text-[#F7F8FF] hover:border-[#21D4FD]/55'
          }`}
        >
          <SlidersHorizontal className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Filters</span>
          {activeFilterCount > 0 && (
            <span className="font-mono tabular-nums">({activeFilterCount})</span>
          )}
        </button>

        <button
          type="button"
          onClick={onOpenGuideModal}
          aria-label="How to read this dashboard"
          title="How to read this dashboard"
          className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-xl border border-slate-200 dark:border-[#9B5CFF]/20 bg-slate-50 dark:bg-[#151A35]/80 text-xs font-semibold text-[#4B5578] dark:text-[#9EA8CC] hover:text-[#090D1F] dark:hover:text-[#F7F8FF] hover:border-[#21D4FD]/55 transition-colors cursor-pointer shrink-0"
        >
          <HelpCircle className="w-4 h-4 text-[#0284C7] dark:text-[#21D4FD]" />
          <span className="hidden sm:inline">Guide</span>
        </button>

        <button
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          title={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
          className="p-2 rounded-xl border border-slate-200 dark:border-[#9B5CFF]/20 bg-slate-50 dark:bg-[#151A35]/80 text-[#4B5578] dark:text-[#9EA8CC] hover:text-[#090D1F] dark:hover:text-[#F7F8FF] hover:border-[#21D4FD]/55 transition-colors cursor-pointer shrink-0"
        >
          {theme === 'dark' ? (
            <Sun className="w-4 h-4 text-[#FFB84D]" />
          ) : (
            <Moon className="w-4 h-4 text-[#7C3AED]" />
          )}
        </button>

        <button
          type="button"
          onClick={onExportPDF}
          className="neon-cta-btn inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold text-[#090D1F] whitespace-nowrap shrink-0 cursor-pointer"
        >
          <FileDown className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Export PDF</span>
        </button>

        <div
          className="hidden xl:flex items-center gap-2 pl-2.5 ml-1 border-l border-slate-200 dark:border-[#9B5CFF]/20 whitespace-nowrap shrink-0"
          title="HR Head / CHRO Analyst Workspace"
        >
          <div className="w-7 h-7 rounded-full bg-gradient-to-br from-[#9B5CFF]/25 to-[#21D4FD]/25 border border-[#9B5CFF]/35 flex items-center justify-center">
            <UserCheck className="w-3.5 h-3.5 text-[#6B2ED6] dark:text-[#21D4FD]" />
          </div>
          <span className="text-xs font-semibold text-[#090D1F] dark:text-[#F7F8FF]">
            CHRO Desk
          </span>
        </div>
      </div>
    </header>
  );
}
