import { CheckCircle2, Clock3, CircleDot, Download, RotateCcw } from 'lucide-react';
import { ActionItem, ActionStatus } from '../types/hr';
import { EmptyState } from '../components/ChartCard';

interface ActionCentrePageProps {
  actions: ActionItem[];
  filteredCount: number;
  onUpdateStatus: (id: string, status: ActionStatus) => void;
  onUpdateNotes: (id: string, notes: string) => void;
  onResetActionTracker: () => void;
  onResetFilters: () => void;
  onExportPDF: () => void;
}

const STATUS_OPTIONS: ActionStatus[] = ['Not Started', 'In Progress', 'Completed'];

export function ActionCentrePage({
  actions,
  filteredCount,
  onUpdateStatus,
  onUpdateNotes,
  onResetActionTracker,
  onResetFilters,
  onExportPDF,
}: ActionCentrePageProps) {
  if (filteredCount === 0) {
    return <EmptyState onResetFilters={onResetFilters} />;
  }

  const completedCount = actions.filter((a) => a.status === 'Completed').length;
  const inProgressCount = actions.filter((a) => a.status === 'In Progress').length;
  const hasProgressOrNotes = actions.some(
    (a) => a.status !== 'Not Started' || a.notes.trim() !== ''
  );

  return (
    <div className="space-y-7">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#090D1F] dark:text-[#F7F8FF]">
            HR Action Centre
          </h2>
          <p className="text-sm text-[#4B5578] dark:text-[#9EA8CC]">
            Executive retention action tracker powered by live supporting evidence from your filtered workforce view. Status updates save automatically in your browser.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="text-xs font-mono tabular-nums text-[#4B5578] dark:text-[#9EA8CC]">
            {completedCount}/{actions.length} Completed · {inProgressCount} In Progress
          </div>
          {hasProgressOrNotes && (
            <button
              type="button"
              onClick={onResetActionTracker}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-[#9B5CFF]/30 bg-white/80 dark:bg-[#121730] text-[#4B5578] dark:text-[#9EA8CC] hover:text-[#DB2777] dark:hover:text-[#FF4FA3] hover:border-[#FF4FA3]/45 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Progress</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExportPDF}
            className="neon-cta-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#090D1F] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Plan PDF</span>
          </button>
        </div>
      </div>

      {/* Action Cards */}
      <div className="space-y-5">
        {actions.map((item, idx) => {
          const statusStyle =
            item.status === 'Completed'
              ? 'text-[#059669] dark:text-[#42E6A4]'
              : item.status === 'In Progress'
              ? 'text-[#0284C7] dark:text-[#21D4FD]'
              : 'text-[#D97706] dark:text-[#FFB84D]';

          return (
            <section
              key={item.id}
              className="glass-panel neon-border-card rounded-2xl p-6 space-y-5"
            >
              {/* Header Row */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-200/80 dark:border-[#9B5CFF]/15">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-mono font-bold text-[#DB2777] dark:text-[#FF4FA3]">
                      0{idx + 1}. {item.priority}
                    </span>
                    <span aria-hidden="true" className="text-[#4B5578] dark:text-[#9EA8CC]">
                      ·
                    </span>
                    <span className="font-semibold text-[#6B2ED6] dark:text-[#21D4FD]">
                      {item.focusArea}
                    </span>
                    <span aria-hidden="true" className="text-[#4B5578] dark:text-[#9EA8CC]">
                      ·
                    </span>
                    <span className={`font-bold ${statusStyle}`}>
                      Status: {item.status}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-lg text-[#090D1F] dark:text-[#F7F8FF]">
                    {item.title}
                  </h3>
                </div>

                {/* Interactive Status Segmented Control */}
                <div
                  role="group"
                  aria-label={`Update status for ${item.title}`}
                  className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#090D1F] border border-slate-200 dark:border-[#9B5CFF]/25 shrink-0"
                >
                  {STATUS_OPTIONS.map((statusOpt) => {
                    const active = item.status === statusOpt;
                    const Icon =
                      statusOpt === 'Completed'
                        ? CheckCircle2
                        : statusOpt === 'In Progress'
                        ? Clock3
                        : CircleDot;
                    return (
                      <button
                        key={statusOpt}
                        type="button"
                        onClick={() => onUpdateStatus(item.id, statusOpt)}
                        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                          active
                            ? statusOpt === 'Completed'
                              ? 'bg-[#42E6A4] text-[#090D1F] shadow-xs'
                              : statusOpt === 'In Progress'
                              ? 'bg-[#21D4FD] text-[#090D1F] shadow-xs'
                              : 'bg-[#FFB84D] text-[#090D1F] shadow-xs'
                            : 'text-[#4B5578] dark:text-[#9EA8CC] hover:text-[#090D1F] dark:hover:text-[#F7F8FF]'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{statusOpt}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Structured Details Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5 text-xs">
                <div className="space-y-1.5">
                  <div className="font-semibold text-[#4B5578] dark:text-[#9EA8CC]">
                    Identified Problem
                  </div>
                  <p className="text-[#090D1F] dark:text-[#F7F8FF]/90 leading-relaxed">
                    {item.problem}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="font-semibold text-[#0284C7] dark:text-[#21D4FD]">
                    Live Supporting Data
                  </div>
                  <p className="font-mono text-[#090D1F] dark:text-[#F7F8FF]/90 leading-relaxed break-words">
                    {item.supportingData}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="font-semibold text-[#7C3AED] dark:text-[#9B5CFF]">
                    Recommended Intervention
                  </div>
                  <p className="text-[#090D1F] dark:text-[#F7F8FF]/90 leading-relaxed">
                    {item.intervention}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="font-semibold text-[#059669] dark:text-[#42E6A4]">
                    Expected Benefit
                  </div>
                  <p className="text-[#090D1F] dark:text-[#F7F8FF]/90 leading-relaxed">
                    {item.expectedBenefit}
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="font-semibold text-[#4B5578] dark:text-[#9EA8CC]">
                    KPI to Measure & Owner
                  </div>
                  <p className="text-[#090D1F] dark:text-[#F7F8FF]/90 leading-relaxed">
                    {item.kpiToMeasure} · <span className="font-semibold">{item.owner}</span>
                  </p>
                </div>

                <div className="space-y-1.5">
                  <div className="font-semibold text-[#D97706] dark:text-[#FFB84D]">
                    Suggested Review Period
                  </div>
                  <p className="text-[#090D1F] dark:text-[#F7F8FF]/90 leading-relaxed">
                    {item.reviewPeriod}
                  </p>
                </div>
              </div>

              {/* HR Implementation Notes */}
              <div className="pt-3.5 border-t border-slate-200/80 dark:border-[#9B5CFF]/15 flex flex-col sm:flex-row sm:items-center gap-3">
                <label className="flex-1 flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <span className="text-xs font-semibold text-[#4B5578] dark:text-[#9EA8CC] whitespace-nowrap">
                    HR Owner Notes:
                  </span>
                  <input
                    type="text"
                    value={item.notes}
                    onChange={(e) => onUpdateNotes(item.id, e.target.value)}
                    placeholder="Add owner update, target department, or review date..."
                    className="flex-1 rounded-xl border border-slate-200 dark:border-[#9B5CFF]/25 bg-white dark:bg-[#090D1F]/70 px-3.5 py-2 text-xs text-[#090D1F] dark:text-[#F7F8FF] focus:outline-none focus:border-[#21D4FD] focus:ring-2 focus:ring-[#21D4FD]/20"
                  />
                </label>
                {item.updatedAt && (
                  <span className="text-[11px] font-mono text-[#4B5578] dark:text-[#9EA8CC] shrink-0">
                    Saved {new Date(item.updatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                )}
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
