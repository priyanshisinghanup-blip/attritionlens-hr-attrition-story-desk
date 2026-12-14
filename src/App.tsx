import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AlertCircle, Layers, RotateCcw, Upload } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ActionStatus,
  DatasetMeta,
  EmployeeRecord,
  FilterState,
  PageId,
  ToastMessage,
} from './types/hr';
import { loadBuiltinDataset, parseUploadedFile } from './utils/dataset';
import {
  applyFilters,
  buildDynamicActionItems,
  computeKPIs,
  DEFAULT_FILTERS,
  generateStoryAnalysis,
  getFilterOptions,
  getReportingPeriodOptions,
} from './utils/analytics';
import {
  downloadStoryBrief,
  exportAnalyticalSummaryExcel,
  exportFilteredCSV,
  generateExecutivePDFReport,
} from './utils/exporters';
import { Sidebar } from './components/Sidebar';
import { TopBar } from './components/TopBar';
import { FilterPanel } from './components/FilterPanel';
import { ToastContainer } from './components/ToastContainer';
import { DatasetInfoModal, GuideModal } from './components/Modals';
import { OverviewPage } from './pages/OverviewPage';
import { WorkforceAnalyticsPage } from './pages/WorkforceAnalyticsPage';
import { DeepDivePage } from './pages/DeepDivePage';
import { EmployeeInsightsPage } from './pages/EmployeeInsightsPage';
import { StoryDeskPage } from './pages/StoryDeskPage';
import { ActionCentrePage } from './pages/ActionCentrePage';
import { DataExplorerPage } from './pages/DataExplorerPage';

const STORAGE_ACTIONS_KEY = 'attritionlens_action_statuses_v1';
const STORAGE_THEME_KEY = 'attritionlens_theme_v1';

export default function App() {
  const [activePage, setActivePage] = useState<PageId>('overview');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [filterPanelOpen, setFilterPanelOpen] = useState(false);
  const [showWelcomeBanner, setShowWelcomeBanner] = useState(true);
  const [datasetModalOpen, setDatasetModalOpen] = useState(false);
  const [guideModalOpen, setGuideModalOpen] = useState(false);

  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      if (saved === 'light' || saved === 'dark') return saved;
    } catch {
      // ignore storage errors
    }
    return 'dark';
  });

  const [records, setRecords] = useState<EmployeeRecord[]>([]);
  const [meta, setMeta] = useState<DatasetMeta | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const fallbackFileRef = useRef<HTMLInputElement>(null);

  const [filters, setFilters] = useState<FilterState>(DEFAULT_FILTERS);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const [savedActionState, setSavedActionState] = useState<
    Record<string, { status: ActionStatus; notes: string; updatedAt: string }>
  >(() => {
    try {
      const raw = localStorage.getItem(STORAGE_ACTIONS_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  const pushToast = useCallback(
    (type: ToastMessage['type'], title: string, description?: string) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, type, title, description }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4500);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const initBuiltin = useCallback(async (announce = false) => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const loaded = await loadBuiltinDataset();
      setRecords(loaded.records);
      setMeta(loaded.meta);
      setFilters(DEFAULT_FILTERS);
      if (announce) {
        pushToast(
          'success',
          'Built-in dataset restored',
          `Loaded ${loaded.records.length.toLocaleString()} employee records.`
        );
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : 'Unable to load built-in HR dataset.';
      setLoadError(message);
      pushToast('error', 'Dataset Load Failed', message);
    } finally {
      setIsLoading(false);
    }
  }, [pushToast]);

  useEffect(() => {
    void initBuiltin(false);
  }, [initBuiltin]);

  const filterOptions = useMemo(() => getFilterOptions(records), [records]);
  const periodOptions = useMemo(() => getReportingPeriodOptions(records), [records]);

  const { filtered: filteredRecords, dimensionalPopulation } = useMemo(
    () => applyFilters(records, filters, periodOptions),
    [records, filters, periodOptions]
  );

  const kpis = useMemo(
    () => computeKPIs(filteredRecords, dimensionalPopulation, filters),
    [filteredRecords, dimensionalPopulation, filters]
  );

  const story = useMemo(
    () =>
      generateStoryAnalysis(
        filteredRecords,
        kpis,
        filters,
        dimensionalPopulation
      ),
    [filteredRecords, kpis, filters, dimensionalPopulation]
  );

  const actions = useMemo(
    () =>
      buildDynamicActionItems(
        filteredRecords,
        kpis,
        savedActionState,
        dimensionalPopulation
      ),
    [filteredRecords, kpis, savedActionState, dimensionalPopulation]
  );

  const activeFilterCount = useMemo(
    () =>
      (Object.keys(filters) as (keyof FilterState)[]).filter(
        (k) => filters[k] !== 'All'
      ).length,
    [filters]
  );

  const handleChangeFilter = (key: keyof FilterState, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
  };

  const handleToggleFilter = (key: keyof FilterState, value: string) => {
    if (!value) return;
    setFilters((prev) => ({
      ...prev,
      [key]: prev[key] === value ? 'All' : value,
    }));
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
    pushToast('info', 'Filters cleared', 'Displaying all records in the active dataset.');
  };

  const handleUploadFile = async (file: File) => {
    setIsUploading(true);
    try {
      const parsed = await parseUploadedFile(file);
      setRecords(parsed.records);
      setMeta(parsed.meta);
      setLoadError(null);
      setFilters(DEFAULT_FILTERS);
      pushToast(
        'success',
        'Dataset uploaded successfully',
        `${parsed.records.length.toLocaleString()} records loaded from ${file.name}.`
      );
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to parse uploaded dataset.';
      pushToast('error', 'Upload Error', msg);
    } finally {
      setIsUploading(false);
    }
  };

  const persistActions = (
    next: Record<string, { status: ActionStatus; notes: string; updatedAt: string }>
  ) => {
    setSavedActionState(next);
    try {
      localStorage.setItem(STORAGE_ACTIONS_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleUpdateActionStatus = (id: string, status: ActionStatus) => {
    const existing = savedActionState[id] || { status: 'Not Started', notes: '', updatedAt: '' };
    const next = {
      ...savedActionState,
      [id]: {
        ...existing,
        status,
        updatedAt: new Date().toISOString(),
      },
    };
    persistActions(next);
    pushToast('success', 'Action status updated', `Marked as "${status}" and saved locally.`);
  };

  const handleUpdateActionNotes = (id: string, notes: string) => {
    const existing = savedActionState[id] || { status: 'Not Started', notes: '', updatedAt: '' };
    const next = {
      ...savedActionState,
      [id]: {
        ...existing,
        notes,
        updatedAt: new Date().toISOString(),
      },
    };
    persistActions(next);
  };

  const handleResetActionTracker = () => {
    setSavedActionState({});
    try {
      localStorage.removeItem(STORAGE_ACTIONS_KEY);
    } catch {
      // ignore storage errors
    }
    pushToast('info', 'Action tracker reset', 'All action statuses and HR notes restored to default.');
  };

  const guardNonEmptyExport = (): boolean => {
    if (filteredRecords.length === 0) {
      pushToast(
        'error',
        'No matching records to export',
        'Reset or adjust active filters before exporting.'
      );
      return false;
    }
    return true;
  };

  const handleExportCSV = () => {
    if (!guardNonEmptyExport()) return;
    exportFilteredCSV(filteredRecords, filters);
    pushToast(
      'success',
      'Filtered CSV exported',
      `${filteredRecords.length.toLocaleString()} rows downloaded.`
    );
  };

  const handleExportExcel = () => {
    if (!meta || !guardNonEmptyExport()) return;
    exportAnalyticalSummaryExcel(filteredRecords, kpis, filters, meta);
    pushToast(
      'success',
      'Analytical summary exported',
      'Downloaded multi-sheet Excel workbook.'
    );
  };

  const handleDownloadStory = () => {
    if (!meta || !guardNonEmptyExport()) return;
    downloadStoryBrief(story, kpis, filters, meta);
    pushToast(
      'success',
      'Story brief downloaded',
      'Saved Context–Insight–Action executive brief.'
    );
  };

  const handleExportPDF = () => {
    if (!meta || !guardNonEmptyExport()) return;
    generateExecutivePDFReport(
      filteredRecords,
      kpis,
      story,
      actions,
      filters,
      meta
    );
    pushToast(
      'success',
      'Executive PDF generated',
      'Downloaded formatted AttritionLens retention report.'
    );
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex app-backdrop text-[#090D1F] dark:text-[#F7F8FF]">
        <aside className="hidden lg:flex w-[264px] shrink-0 border-r border-slate-200/80 dark:border-[#9B5CFF]/20 bg-white/80 dark:bg-[#090D20]/90 p-4 flex-col gap-5">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#9B5CFF] via-[#21D4FD] to-[#42E6A4] p-[1.5px]">
              <div className="w-full h-full rounded-[10px] bg-white dark:bg-[#090D20] flex items-center justify-center">
                <Layers className="w-4 h-4 text-[#7C3AED] dark:text-[#21D4FD]" />
              </div>
            </div>
            <div className="space-y-1">
              <div className="font-display font-extrabold text-base">AttritionLens</div>
              <div className="text-[11px] text-[#4B5578] dark:text-[#9EA8CC]">HR Attrition Story Desk</div>
            </div>
          </div>
          <div className="space-y-2.5 pt-2">
            {Array.from({ length: 7 }).map((_, i) => (
              <div
                key={i}
                className="h-10 rounded-xl bg-slate-200/70 dark:bg-white/5 animate-pulse"
              />
            ))}
          </div>
        </aside>

        <div className="flex-1 flex flex-col min-w-0">
          <div className="h-16 px-6 border-b border-slate-200/80 dark:border-[#9B5CFF]/20 flex items-center justify-between">
            <div className="h-5 w-44 rounded-lg bg-slate-200/70 dark:bg-white/10 animate-pulse" />
            <div className="flex items-center gap-2">
              <div className="h-9 w-24 rounded-xl bg-slate-200/70 dark:bg-white/10 animate-pulse" />
              <div className="h-9 w-28 rounded-xl bg-slate-200/70 dark:bg-white/10 animate-pulse" />
            </div>
          </div>
          <div className="p-6 lg:p-8 max-w-[1440px] w-full mx-auto space-y-6">
            <div className="space-y-2">
              <div className="h-9 w-80 max-w-full rounded-xl bg-slate-200/70 dark:bg-white/10 animate-pulse" />
              <div className="h-4 w-96 max-w-full rounded-lg bg-slate-200/60 dark:bg-white/5 animate-pulse" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
              {Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="glass-panel neon-border-card rounded-2xl p-6 h-40 animate-pulse"
                />
              ))}
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="glass-panel neon-border-card rounded-2xl p-6 h-80 animate-pulse" />
              <div className="glass-panel neon-border-card rounded-2xl p-6 h-80 animate-pulse" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loadError || !meta) {
    return (
      <div className="min-h-screen flex items-center justify-center app-backdrop text-[#090D1F] dark:text-[#F7F8FF] p-6">
        <div className="max-w-md w-full glass-panel neon-border-card rounded-2xl p-7 text-center space-y-5">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FF4FA3]/15 border border-[#FF4FA3]/35 flex items-center justify-center">
            <AlertCircle className="w-6 h-6 text-[#DB2777] dark:text-[#FF4FA3]" />
          </div>
          <div className="space-y-1.5">
            <h1 className="font-display font-bold text-lg text-[#090D1F] dark:text-[#F7F8FF]">
              Dataset Initialization Failed
            </h1>
            <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC] leading-relaxed">
              {loadError || 'Unable to load the built-in HR dataset.'}
            </p>
          </div>
          <input
            ref={fallbackFileRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleUploadFile(f);
            }}
          />
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={() => void initBuiltin(false)}
              className="neon-cta-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-[#090D1F] cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Retry Built-in Dataset</span>
            </button>
            <button
              type="button"
              onClick={() => fallbackFileRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-slate-200 dark:border-[#9B5CFF]/30 bg-white/80 dark:bg-[#121730] text-[#090D1F] dark:text-[#F7F8FF] hover:border-[#21D4FD] cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Excel / CSV</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex app-backdrop text-[#090D1F] dark:text-[#F7F8FF] transition-colors duration-200">
      <Sidebar
        activePage={activePage}
        onSelectPage={setActivePage}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileNavOpen}
        onCloseMobile={() => setMobileNavOpen(false)}
        totalCount={records.length}
        filteredCount={filteredRecords.length}
      />

      <div className="flex-1 flex flex-col min-w-0 subtle-grid-pattern">
        <TopBar
          activePage={activePage}
          meta={meta}
          filters={filters}
          activeFilterCount={activeFilterCount}
          filteredCount={filteredRecords.length}
          totalCount={records.length}
          theme={theme}
          onToggleTheme={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
          onOpenMobileNav={() => setMobileNavOpen(true)}
          onToggleFilterPanel={() => setFilterPanelOpen((o) => !o)}
          filterPanelOpen={filterPanelOpen}
          onOpenDatasetModal={() => setDatasetModalOpen(true)}
          onOpenGuideModal={() => setGuideModalOpen(true)}
          onExportPDF={handleExportPDF}
        />

        <FilterPanel
          isOpen={filterPanelOpen}
          filters={filters}
          options={filterOptions}
          periodOptions={periodOptions}
          selectedCount={filteredRecords.length}
          totalCount={records.length}
          onChangeFilter={handleChangeFilter}
          onResetFilters={handleResetFilters}
        />

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          <AnimatePresence mode="wait">
            <motion.div
              key={activePage}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            >
              {activePage === 'overview' && (
                <OverviewPage
                  records={filteredRecords}
                  kpis={kpis}
                  story={story}
                  filters={filters}
                  workModes={filterOptions.workModes}
                  activeFilterCount={activeFilterCount}
                  showWelcomeBanner={showWelcomeBanner}
                  onDismissWelcome={() => setShowWelcomeBanner(false)}
                  onNavigate={setActivePage}
                  onToggleFilter={handleToggleFilter}
                  onResetFilters={handleResetFilters}
                  onExportCSV={handleExportCSV}
                  onExportExcel={handleExportExcel}
                  onDownloadStory={handleDownloadStory}
                  onExportPDF={handleExportPDF}
                  theme={theme}
                />
              )}

              {activePage === 'analytics' && (
                <WorkforceAnalyticsPage
                  records={filteredRecords}
                  kpis={kpis}
                  filters={filters}
                  onToggleFilter={handleToggleFilter}
                  onResetFilters={handleResetFilters}
                  theme={theme}
                />
              )}

              {activePage === 'deep-dive' && (
                <DeepDivePage
                  records={filteredRecords}
                  kpis={kpis}
                  onResetFilters={handleResetFilters}
                  theme={theme}
                />
              )}

              {activePage === 'employee-insights' && (
                <EmployeeInsightsPage
                  records={filteredRecords}
                  kpis={kpis}
                  filters={filters}
                  onToggleFilter={handleToggleFilter}
                  onResetFilters={handleResetFilters}
                  theme={theme}
                />
              )}

              {activePage === 'story-desk' && (
                <StoryDeskPage
                  records={filteredRecords}
                  kpis={kpis}
                  story={story}
                  filters={filters}
                  onResetFilters={handleResetFilters}
                  onDownloadStory={handleDownloadStory}
                  onExportPDF={handleExportPDF}
                  onNavigate={setActivePage}
                />
              )}

              {activePage === 'action-centre' && (
                <ActionCentrePage
                  actions={actions}
                  filteredCount={filteredRecords.length}
                  onUpdateStatus={handleUpdateActionStatus}
                  onUpdateNotes={handleUpdateActionNotes}
                  onResetActionTracker={handleResetActionTracker}
                  onResetFilters={handleResetFilters}
                  onExportPDF={handleExportPDF}
                />
              )}

              {activePage === 'data-explorer' && (
                <DataExplorerPage
                  allRecords={records}
                  filteredRecords={filteredRecords}
                  meta={meta}
                  isUploading={isUploading}
                  onUploadFile={handleUploadFile}
                  onRestoreBuiltin={() => void initBuiltin(true)}
                  onExportFilteredCSV={handleExportCSV}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      <DatasetInfoModal
        isOpen={datasetModalOpen}
        onClose={() => setDatasetModalOpen(false)}
        meta={meta}
      />

      <GuideModal
        isOpen={guideModalOpen}
        onClose={() => setGuideModalOpen(false)}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
