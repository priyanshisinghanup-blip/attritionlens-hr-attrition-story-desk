import {
  ArrowRight,
  CheckCircle2,
  Download,
  FileText,
  Layers,
  Lightbulb,
  Target,
} from 'lucide-react';
import {
  EmployeeRecord,
  FilterState,
  KPIMetrics,
  PageId,
  StoryAnalysis,
} from '../types/hr';
import { getActiveFilterSummary } from '../utils/exporters';
import { EmptyState } from '../components/ChartCard';

interface StoryDeskPageProps {
  records: EmployeeRecord[];
  kpis: KPIMetrics;
  story: StoryAnalysis;
  filters: FilterState;
  onResetFilters: () => void;
  onDownloadStory: () => void;
  onExportPDF: () => void;
  onNavigate: (page: PageId) => void;
}

export function StoryDeskPage({
  records,
  kpis,
  story,
  filters,
  onResetFilters,
  onDownloadStory,
  onExportPDF,
  onNavigate,
}: StoryDeskPageProps) {
  if (records.length === 0) {
    return <EmptyState onResetFilters={onResetFilters} />;
  }

  const toneColors: Record<string, string> = {
    cyan: 'text-[#0284C7] dark:text-[#21D4FD] border-[#21D4FD]/35 bg-gradient-to-br from-[#21D4FD]/10 to-transparent',
    purple: 'text-[#7C3AED] dark:text-[#9B5CFF] border-[#9B5CFF]/35 bg-gradient-to-br from-[#9B5CFF]/12 to-transparent',
    pink: 'text-[#DB2777] dark:text-[#FF4FA3] border-[#FF4FA3]/35 bg-gradient-to-br from-[#FF4FA3]/10 to-transparent',
    mint: 'text-[#059669] dark:text-[#42E6A4] border-[#42E6A4]/35 bg-gradient-to-br from-[#42E6A4]/10 to-transparent',
    amber: 'text-[#D97706] dark:text-[#FFB84D] border-[#FFB84D]/35 bg-gradient-to-br from-[#FFB84D]/10 to-transparent',
  };

  return (
    <div className="space-y-7">
      {/* Flagship Hero Stage */}
      <div className="relative overflow-hidden rounded-2xl border border-[#9B5CFF]/40 bg-gradient-to-br from-[#161B3A] via-[#090D1F] to-[#1E1442] p-7 sm:p-9 text-[#F7F8FF] shadow-[0_24px_60px_-20px_rgba(9,13,31,0.9)]">
        {/* Geometric orbital ring decoration (SVG lines) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 400 400"
          className="pointer-events-none absolute -right-24 -top-24 w-96 h-96 opacity-20"
        >
          <circle cx="200" cy="200" r="170" fill="none" stroke="#21D4FD" strokeWidth="1" strokeDasharray="6 8" />
          <circle cx="200" cy="200" r="120" fill="none" stroke="#9B5CFF" strokeWidth="1" />
          <circle cx="200" cy="200" r="70" fill="none" stroke="#FF4FA3" strokeWidth="1" strokeDasharray="3 5" />
        </svg>

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-3xl">
            <div className="text-xs font-bold tracking-wide text-[#21D4FD]">
              AI Story Desk · Deterministic Executive Narrative
            </div>
            <h2 className="font-display font-extrabold text-3xl sm:text-5xl tracking-tight text-balance leading-[1.08]">
              FROM DATA TO{' '}
              <span className="bg-gradient-to-r from-[#21D4FD] via-[#9B5CFF] to-[#FF4FA3] bg-clip-text text-transparent">
                DECISIONS
              </span>
            </h2>
            <p className="text-sm text-[#9EA8CC] leading-relaxed">
              Live narrative computed directly from your active filter slice (
              <span className="font-mono tabular-nums text-[#F7F8FF]">
                {kpis.headcount.toLocaleString()} employees
              </span>{' '}
              · {getActiveFilterSummary(filters)}). Every figure matches the live charts with zero invented numbers and zero external data transmission.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onDownloadStory}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold border border-[#21D4FD]/45 bg-[#21D4FD]/10 text-[#21D4FD] hover:bg-[#21D4FD]/20 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileText className="w-4 h-4" />
              <span>Download Story Brief</span>
            </button>
            <button
              type="button"
              onClick={onExportPDF}
              className="neon-cta-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-[#090D1F] cursor-pointer whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Generate PDF Report</span>
            </button>
          </div>
        </div>
      </div>

      {/* Headline Finding */}
      <div className="glass-panel neon-border-card rounded-2xl p-6 space-y-2">
        <div className="text-xs font-bold text-[#6B2ED6] dark:text-[#21D4FD]">
          Headline Finding
        </div>
        <p className="font-display font-bold text-lg sm:text-2xl text-[#090D1F] dark:text-[#F7F8FF] leading-snug text-balance">
          {story.headlineFinding}
        </p>
      </div>

      {/* Context – Insight – Recommended Action Triad */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <article className="glass-panel neon-border-card rounded-2xl p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#21D4FD]/20 to-[#9B5CFF]/15 border border-[#21D4FD]/30 flex items-center justify-center">
                <Layers className="w-4 h-4 text-[#0284C7] dark:text-[#21D4FD]" />
              </div>
              <div>
                <div className="text-[11px] font-mono text-[#0284C7] dark:text-[#21D4FD] font-semibold">01</div>
                <h3 className="font-display font-bold text-base text-[#090D1F] dark:text-[#F7F8FF]">
                  CONTEXT
                </h3>
              </div>
            </div>
            <p className="text-sm text-[#090D1F]/90 dark:text-[#F7F8FF]/90 leading-relaxed">
              {story.context}
            </p>
          </div>
          <div className="pt-3 border-t border-slate-200/80 dark:border-[#9B5CFF]/15 text-[11px] font-mono text-[#4B5578] dark:text-[#9EA8CC]">
            What is happening across the selected workforce
          </div>
        </article>

        <article className="glass-panel neon-border-card rounded-2xl p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#9B5CFF]/25 to-[#FF4FA3]/15 border border-[#9B5CFF]/35 flex items-center justify-center">
                <Lightbulb className="w-4 h-4 text-[#7C3AED] dark:text-[#9B5CFF]" />
              </div>
              <div>
                <div className="text-[11px] font-mono text-[#7C3AED] dark:text-[#9B5CFF] font-semibold">02</div>
                <h3 className="font-display font-bold text-base text-[#090D1F] dark:text-[#F7F8FF]">
                  INSIGHT
                </h3>
              </div>
            </div>
            <p className="text-sm text-[#090D1F]/90 dark:text-[#F7F8FF]/90 leading-relaxed">
              {story.insight}
            </p>
          </div>
          <div className="pt-3 border-t border-slate-200/80 dark:border-[#9B5CFF]/15 text-[11px] font-mono text-[#4B5578] dark:text-[#9EA8CC]">
            Patterns, associations & why they matter to HR
          </div>
        </article>

        <article className="glass-panel neon-border-card rounded-2xl p-6 space-y-4 flex flex-col justify-between">
          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#42E6A4]/20 to-[#21D4FD]/15 border border-[#42E6A4]/30 flex items-center justify-center">
                <Target className="w-4 h-4 text-[#059669] dark:text-[#42E6A4]" />
              </div>
              <div>
                <div className="text-[11px] font-mono text-[#059669] dark:text-[#42E6A4] font-semibold">03</div>
                <h3 className="font-display font-bold text-base text-[#090D1F] dark:text-[#F7F8FF]">
                  RECOMMENDED ACTION
                </h3>
              </div>
            </div>
            <p className="text-sm text-[#090D1F]/90 dark:text-[#F7F8FF]/90 leading-relaxed">
              {story.recommendedAction}
            </p>
          </div>
          <div className="pt-3 border-t border-slate-200/80 dark:border-[#9B5CFF]/15 text-[11px] font-mono text-[#4B5578] dark:text-[#9EA8CC]">
            Targeted next steps for HR leadership
          </div>
        </article>
      </div>

      {/* Three Key Insights */}
      <div className="space-y-3.5">
        <h3 className="font-display font-bold text-lg text-[#090D1F] dark:text-[#F7F8FF]">
          Three Key Insights
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {story.keyInsights.map((ins, i) => (
            <div
              key={ins.title}
              className={`rounded-2xl border p-6 space-y-2.5 backdrop-blur-md ${toneColors[ins.tone]}`}
            >
              <div className="text-xs font-bold">
                0{i + 1}. {ins.title}
              </div>
              <div className="text-2xl font-bold font-mono tabular-nums text-[#090D1F] dark:text-[#F7F8FF]">
                {ins.stat}
              </div>
              <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC] leading-relaxed">
                {ins.detail}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Three Practical Recommendations */}
      <div className="space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display font-bold text-lg text-[#090D1F] dark:text-[#F7F8FF]">
            Three Practical Recommendations
          </h3>
          <button
            type="button"
            onClick={() => onNavigate('action-centre')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B2ED6] dark:text-[#21D4FD] hover:underline cursor-pointer"
          >
            <span>Track in HR Action Centre</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {story.recommendations.map((rec) => (
            <div
              key={rec.title}
              className="glass-panel neon-border-card rounded-2xl p-6 space-y-4 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="text-[11px] font-mono font-bold text-[#DB2777] dark:text-[#FF4FA3]">
                  {rec.priority}
                </div>
                <h4 className="font-display font-bold text-base text-[#090D1F] dark:text-[#F7F8FF]">
                  {rec.title}
                </h4>
                <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC] leading-relaxed">
                  {rec.action}
                </p>
              </div>
              <div className="pt-3.5 border-t border-slate-200/80 dark:border-[#9B5CFF]/15 space-y-1.5 text-xs">
                <div className="text-[#4B5578] dark:text-[#9EA8CC]">
                  Target: <span className="font-semibold text-[#090D1F] dark:text-[#F7F8FF]">{rec.targetGroup}</span>
                </div>
                <div className="flex items-center gap-1.5 text-[#059669] dark:text-[#42E6A4] font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>{rec.successMetric}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Supporting Statistics & Success Metrics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="glass-panel neon-border-card rounded-2xl p-6 space-y-3.5">
          <h3 className="font-display font-bold text-base text-[#090D1F] dark:text-[#F7F8FF]">
            Supporting Statistics (Verified Denominators)
          </h3>
          <div className="divide-y divide-slate-200/70 dark:divide-[#9B5CFF]/15">
            {story.supportingStats.map((s) => (
              <div key={s.label} className="py-3 flex items-center justify-between gap-4 text-xs">
                <div>
                  <div className="font-semibold text-[#090D1F] dark:text-[#F7F8FF]">{s.label}</div>
                  <div className="text-[11px] text-[#4B5578] dark:text-[#9EA8CC] mt-0.5">{s.denominator}</div>
                </div>
                <div className="font-mono tabular-nums font-bold text-sm text-[#6B2ED6] dark:text-[#21D4FD] shrink-0">
                  {s.value}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-panel neon-border-card rounded-2xl p-6 space-y-3.5">
          <h3 className="font-display font-bold text-base text-[#090D1F] dark:text-[#F7F8FF]">
            Retention Success Metrics & Governance Cadence
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-[#9B5CFF]/20 text-[#4B5578] dark:text-[#9EA8CC]">
                  <th className="py-2.5 text-left font-semibold">Metric</th>
                  <th className="py-2.5 text-right font-semibold">Baseline</th>
                  <th className="py-2.5 text-right font-semibold">Target</th>
                  <th className="py-2.5 text-right font-semibold">Cadence</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200/60 dark:divide-[#9B5CFF]/12">
                {story.successMetrics.map((m) => (
                  <tr key={m.metric} className="hover:bg-slate-50/80 dark:hover:bg-white/5">
                    <td className="py-3 font-medium text-[#090D1F] dark:text-[#F7F8FF]">{m.metric}</td>
                    <td className="py-3 text-right font-mono tabular-nums text-[#4B5578] dark:text-[#9EA8CC]">
                      {m.baseline}
                    </td>
                    <td className="py-3 text-right font-mono tabular-nums font-bold text-[#059669] dark:text-[#42E6A4]">
                      {m.target}
                    </td>
                    <td className="py-3 text-right text-[#4B5578] dark:text-[#9EA8CC]">{m.cadence}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
