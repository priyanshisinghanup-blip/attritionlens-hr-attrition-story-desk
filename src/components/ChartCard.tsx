import { ReactNode } from 'react';
import { BarChart2, RotateCcw } from 'lucide-react';

export const PALETTE = {
  navy: '#090D1F',
  indigo: '#151A35',
  purple: '#9B5CFF',
  cyan: '#21D4FD',
  pink: '#FF4FA3',
  mint: '#42E6A4',
  amber: '#FFB84D',
  series: ['#21D4FD', '#9B5CFF', '#FF4FA3', '#42E6A4', '#FFB84D', '#5B8DEF', '#F472B6'],
};

interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{
    name?: string;
    value?: number | string;
    color?: string;
    payload?: Record<string, unknown>;
  }>;
  label?: string;
  valueFormatter?: (value: number | string, item: Record<string, unknown>) => string;
}

export function FrostedChartTooltip({
  active,
  payload,
  label,
  valueFormatter,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-xl border border-slate-200/90 dark:border-[#21D4FD]/35 bg-white/95 dark:bg-[#0D1229]/95 backdrop-blur-xl px-3.5 py-2.5 shadow-xl text-xs space-y-1.5 min-w-[165px] max-w-[260px]">
      {label && (
        <div className="font-display font-bold text-[#090D1F] dark:text-[#F7F8FF] border-b border-slate-200/80 dark:border-[#9B5CFF]/20 pb-1">
          {label}
        </div>
      )}
      <div className="space-y-1">
        {payload.map((entry, idx) => {
          const rawVal = entry.value ?? 0;
          const formatted = valueFormatter
            ? valueFormatter(rawVal, entry.payload || {})
            : String(rawVal);

          return (
            <div key={`${entry.name}-${idx}`} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-[#4B5578] dark:text-[#9EA8CC]">
                <span
                  className="w-2 h-2 rounded-xs shrink-0"
                  style={{ backgroundColor: entry.color || '#21D4FD' }}
                />
                <span>{entry.name}</span>
              </span>
              <span className="font-mono tabular-nums font-bold text-[#090D1F] dark:text-[#F7F8FF] text-right">
                {formatted}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export type ChartAccent = 'spectrum' | 'cyan' | 'purple' | 'pink' | 'mint' | 'amber';

const ACCENT_LINES: Record<ChartAccent, string> = {
  spectrum: 'from-[#9B5CFF] via-[#21D4FD] to-[#42E6A4]',
  cyan: 'from-[#21D4FD] via-[#38BDF8] to-[#9B5CFF]',
  purple: 'from-[#9B5CFF] via-[#D946EF] to-[#FF4FA3]',
  pink: 'from-[#FF4FA3] via-[#FB7185] to-[#FFB84D]',
  mint: 'from-[#42E6A4] via-[#21D4FD] to-[#38BDF8]',
  amber: 'from-[#FFB84D] via-[#FF4FA3] to-[#9B5CFF]',
};

interface ChartCardProps {
  title: string;
  subtitle: string;
  denominatorNote?: string;
  takeaway?: string;
  children: ReactNode;
  className?: string;
  action?: ReactNode;
  accent?: ChartAccent;
}

export function ChartCard({
  title,
  subtitle,
  denominatorNote,
  takeaway,
  children,
  className = '',
  action,
  accent = 'spectrum',
}: ChartCardProps) {
  return (
    <div
      className={`glass-panel neon-border-card relative overflow-hidden rounded-2xl p-6 flex flex-col justify-between ${className}`}
    >
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r opacity-85 ${ACCENT_LINES[accent]}`}
      />

      <div className="flex flex-wrap items-start justify-between gap-3 mb-5">
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="font-display font-bold text-[15px] sm:text-base tracking-tight text-[#090D1F] dark:text-[#F7F8FF] leading-snug">
            {title}
          </h3>
          <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC] leading-relaxed">
            {subtitle}
          </p>
        </div>
        {action && <div className="shrink-0">{action}</div>}
      </div>

      <div className="w-full min-h-[250px] flex-1">{children}</div>

      {(takeaway || denominatorNote) && (
        <div className="mt-5 pt-3.5 border-t border-slate-200/80 dark:border-[#9B5CFF]/15 space-y-1.5">
          {takeaway && (
            <p className="text-xs font-medium text-[#090D1F] dark:text-[#F7F8FF]/95 leading-relaxed">
              {takeaway}
            </p>
          )}
          {denominatorNote && (
            <p className="text-[11px] font-mono text-[#4B5578] dark:text-[#9EA8CC]">
              Denominator: {denominatorNote}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

interface ChartEmptyStateProps {
  title?: string;
  message: string;
  actionLabel?: string;
  onAction?: () => void;
  heightClass?: string;
}

export function ChartEmptyState({
  title = 'No Exit Events in Selection',
  message,
  actionLabel,
  onAction,
  heightClass = 'h-[260px]',
}: ChartEmptyStateProps) {
  return (
    <div
      className={`${heightClass} rounded-xl border border-dashed border-slate-200 dark:border-[#9B5CFF]/25 bg-slate-50/60 dark:bg-[#090D1F]/45 flex flex-col items-center justify-center text-center px-5 gap-2.5`}
    >
      <BarChart2 className="w-6 h-6 text-[#4B5578]/70 dark:text-[#9EA8CC]/70" />
      <div className="space-y-1 max-w-xs">
        <div className="font-display font-semibold text-xs text-[#090D1F] dark:text-[#F7F8FF]">
          {title}
        </div>
        <p className="text-[11px] text-[#4B5578] dark:text-[#9EA8CC] leading-relaxed">
          {message}
        </p>
      </div>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-1 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold border border-[#9B5CFF]/35 bg-[#9B5CFF]/10 text-[#6B2ED6] dark:text-[#21D4FD] hover:border-[#21D4FD] transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>{actionLabel}</span>
        </button>
      )}
    </div>
  );
}

interface EmptyStateProps {
  title?: string;
  description?: string;
  onResetFilters?: () => void;
}

export function EmptyState({
  title = 'No matching employee records',
  description = 'Your current combination of filters returned zero records. Reset one or more filters to restore analytics.',
  onResetFilters,
}: EmptyStateProps) {
  return (
    <div className="glass-panel neon-border-card rounded-2xl p-10 text-center max-w-xl mx-auto my-10 space-y-4">
      <h3 className="font-display font-bold text-lg text-[#090D1F] dark:text-[#F7F8FF]">
        {title}
      </h3>
      <p className="text-sm text-[#4B5578] dark:text-[#9EA8CC] leading-relaxed">
        {description}
      </p>
      {onResetFilters && (
        <button
          type="button"
          onClick={onResetFilters}
          className="neon-cta-btn inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold text-[#090D1F] cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset All Filters</span>
        </button>
      )}
    </div>
  );
}
