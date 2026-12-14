import { useState } from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmployeeRecord, KPIMetrics } from '../types/hr';
import {
  DeepDiveFactorAnalysis,
  formatNum,
  formatPct,
  getDeepDiveFactors,
} from '../utils/analytics';
import {
  ChartCard,
  EmptyState,
  FrostedChartTooltip,
  PALETTE,
} from '../components/ChartCard';

interface DeepDivePageProps {
  records: EmployeeRecord[];
  kpis: KPIMetrics;
  onResetFilters: () => void;
  theme: 'dark' | 'light';
}

type CategoryFilter =
  | 'All'
  | 'Workload & Mode'
  | 'Experience & Leadership'
  | 'Pay, Tenure & Growth';

export function DeepDivePage({
  records,
  kpis,
  onResetFilters,
  theme,
}: DeepDivePageProps) {
  const [category, setCategory] = useState<CategoryFilter>('All');
  const [selectedId, setSelectedId] = useState<string>('overtime');

  if (records.length === 0) {
    return <EmptyState onResetFilters={onResetFilters} />;
  }

  const factors = getDeepDiveFactors(records);
  const visibleFactors =
    category === 'All'
      ? factors
      : factors.filter((f) => f.category === category);

  const activeFactor: DeepDiveFactorAnalysis =
    visibleFactors.find((f) => f.id === selectedId) || visibleFactors[0];

  const axisTickColor = theme === 'dark' ? '#9EA8CC' : '#4B5578';
  const gridStroke = theme === 'dark' ? 'rgba(155,92,255,0.14)' : 'rgba(21,26,53,0.08)';

  return (
    <div className="space-y-7">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#090D1F] dark:text-[#F7F8FF]">
            Attrition Deep Dive
          </h2>
          <p className="text-sm text-[#4B5578] dark:text-[#9EA8CC]">
            Examine how 11 workforce factors correlate with employee departures across{' '}
            <span className="font-mono tabular-nums font-semibold text-[#090D1F] dark:text-[#F7F8FF]">
              {records.length.toLocaleString()}
            </span>{' '}
            selected employees.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 p-1 rounded-xl bg-white/80 dark:bg-[#121730] border border-slate-200 dark:border-[#9B5CFF]/25">
          {(
            [
              'All',
              'Workload & Mode',
              'Experience & Leadership',
              'Pay, Tenure & Growth',
            ] as CategoryFilter[]
          ).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                category === cat
                  ? 'bg-gradient-to-r from-[#9B5CFF] to-[#21D4FD] text-[#090D1F] shadow-xs'
                  : 'text-[#4B5578] dark:text-[#9EA8CC] hover:text-[#090D1F] dark:hover:text-[#F7F8FF]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Methodological Guardrail: Correlation != Causation */}
      <div className="glass-panel neon-border-card rounded-2xl p-4.5 flex items-start gap-3 border border-[#FFB84D]/40 bg-[#FFB84D]/6">
        <AlertTriangle className="w-5 h-5 text-[#D97706] dark:text-[#FFB84D] shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed text-[#090D1F] dark:text-[#F7F8FF]/90">
          <span className="font-bold">Methodological Note — Association Is Not Causation:</span>{' '}
          The comparisons below measure historical co-occurrence between workforce attributes and attrition. Higher attrition in an overtime or long-commute cohort signals an association worth investigating via stay interviews, not proof that the variable alone caused every departure.
        </div>
      </div>

      {/* Interactive Factor Selector + Spotlight Chart */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <div className="xl:col-span-4 space-y-2.5">
          <div className="text-xs font-semibold text-[#4B5578] dark:text-[#9EA8CC] px-1">
            Select Factor to Spotlight ({visibleFactors.length})
          </div>
          <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
            {visibleFactors.map((factor) => {
              const isSelected = activeFactor.id === factor.id;
              const topCohort = [...factor.groups].sort((a, b) =>
                kpis.isExitOnlyFilter
                  ? b.exits - a.exits
                  : b.attritionRate - a.attritionRate
              )[0];
              return (
                <button
                  key={factor.id}
                  type="button"
                  onClick={() => setSelectedId(factor.id)}
                  className={`w-full text-left rounded-xl p-4 transition-all border cursor-pointer ${
                    isSelected
                      ? 'bg-gradient-to-r from-[#9B5CFF]/18 to-[#21D4FD]/12 border-[#21D4FD]/70 shadow-[0_0_20px_-8px_rgba(33,212,253,0.45)]'
                      : 'glass-panel border-slate-200 dark:border-[#9B5CFF]/20 hover:border-[#9B5CFF]/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-[#090D1F] dark:text-[#F7F8FF]">
                      {factor.title}
                    </span>
                    <span className="text-xs font-mono tabular-nums font-bold text-[#6B2ED6] dark:text-[#21D4FD]">
                      {kpis.isExitOnlyFilter
                        ? `Top ${topCohort ? formatPct(topCohort.shareOfAllExits) : 'N/A'}`
                        : `Peak ${topCohort ? formatPct(topCohort.attritionRate) : 'N/A'}`}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-center justify-between text-[11px] text-[#4B5578] dark:text-[#9EA8CC]">
                    <span>{factor.category}</span>
                    <span className="font-mono tabular-nums">
                      Leaver vs Active: {formatNum(factor.leaverAvg, 1)} vs {formatNum(factor.activeAvg, 1)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="xl:col-span-8 space-y-6">
          <ChartCard
            accent="purple"
            title={`${activeFactor.title} — ${kpis.isExitOnlyFilter ? 'Exit Share Spotlight' : 'Attrition Spotlight'}`}
            subtitle={activeFactor.interpretation}
            denominatorNote={
              kpis.isExitOnlyFilter
                ? `Cohort exits / ${kpis.exits} selected exits`
                : 'Cohort exits / Total employees in each bracket'
            }
            action={
              <div className="text-right font-mono tabular-nums text-xs">
                <div className="text-[#4B5578] dark:text-[#9EA8CC]">Leaver vs Active ({activeFactor.unit})</div>
                <div className="font-bold text-sm text-[#090D1F] dark:text-[#F7F8FF] mt-0.5">
                  {formatNum(activeFactor.leaverAvg)} vs {formatNum(activeFactor.activeAvg)}
                </div>
              </div>
            }
          >
            <ResponsiveContainer width="100%" height={290}>
              <BarChart data={activeFactor.groups} margin={{ top: 18, right: 20, left: -8, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisTickColor, fontSize: 11 }} />
                <YAxis tick={{ fill: axisTickColor, fontSize: 11 }} unit="%" />
                <Tooltip
                  cursor={{ fill: 'rgba(155,92,255,0.08)' }}
                  content={
                    <FrostedChartTooltip
                      valueFormatter={(val, item) =>
                        kpis.isExitOnlyFilter
                          ? `${Number(val).toFixed(1)}% (${item.exits ?? 0}/${kpis.exits} exits)`
                          : `${Number(val).toFixed(1)}% (${item.exits ?? 0}/${item.total ?? 0})`
                      }
                    />
                  }
                />
                {!kpis.isExitOnlyFilter && kpis.exits > 0 && (
                  <ReferenceLine
                    y={kpis.attritionRate}
                    stroke={theme === 'dark' ? '#FFB84D' : '#D97706'}
                    strokeDasharray="4 4"
                    label={{
                      value: `Avg ${kpis.attritionRate.toFixed(1)}%`,
                      position: 'insideTopRight',
                      fill: theme === 'dark' ? '#FFB84D' : '#D97706',
                      fontSize: 10,
                      fontWeight: 600,
                    }}
                  />
                )}
                <Bar
                  dataKey={kpis.isExitOnlyFilter ? 'shareOfAllExits' : 'attritionRate'}
                  name={kpis.isExitOnlyFilter ? 'Share of Exits' : 'Attrition Rate'}
                  radius={[8, 8, 0, 0]}
                  maxBarSize={64}
                >
                  {activeFactor.groups.map((g, i) => (
                    <Cell key={g.label} fill={PALETTE.series[i % PALETTE.series.length]} />
                  ))}
                  <LabelList
                    dataKey={kpis.isExitOnlyFilter ? 'shareOfAllExits' : 'attritionRate'}
                    position="top"
                    fill={axisTickColor}
                    formatter={(v: unknown) => {
                      const n = Number(v);
                      return v !== null && v !== undefined && Number.isFinite(n) ? `${n.toFixed(1)}%` : '';
                    }}
                    style={{ fill: axisTickColor, fontSize: 10, fontFamily: 'var(--font-mono)', fontWeight: 600 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>

            {/* Cohort Table inside Spotlight */}
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-[#9B5CFF]/20 text-[#4B5578] dark:text-[#9EA8CC]">
                    <th className="py-2.5 text-left font-semibold">Cohort</th>
                    <th className="py-2.5 text-right font-semibold">Headcount</th>
                    <th className="py-2.5 text-right font-semibold">Exits</th>
                    <th className="py-2.5 text-right font-semibold">Attrition Rate</th>
                    <th className="py-2.5 text-right font-semibold">Share of Exits</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200/60 dark:divide-[#9B5CFF]/12">
                  {activeFactor.groups.map((g) => (
                    <tr key={g.label} className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors">
                      <td className="py-2.5 font-medium text-[#090D1F] dark:text-[#F7F8FF]">{g.label}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums">{g.total}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums">{g.exits}</td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-bold text-[#6B2ED6] dark:text-[#21D4FD]">
                        {formatPct(g.attritionRate)}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-[#4B5578] dark:text-[#9EA8CC]">
                        {formatPct(g.shareOfAllExits)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </ChartCard>
        </div>
      </div>

      {/* All 11 Factors Summary Grid */}
      <div className="space-y-3.5">
        <h3 className="font-display font-bold text-lg text-[#090D1F] dark:text-[#F7F8FF]">
          All 11 Factor Comparisons at a Glance
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {visibleFactors.map((factor) => {
            const isActive = activeFactor.id === factor.id;
            return (
              <button
                key={factor.id}
                type="button"
                onClick={() => setSelectedId(factor.id)}
                className={`w-full text-left glass-panel neon-border-card rounded-2xl p-5 cursor-pointer flex flex-col justify-between gap-3.5 transition-all ${
                  isActive
                    ? 'border-[#21D4FD]/75 ring-1 ring-[#21D4FD]/45 shadow-[0_0_22px_-10px_rgba(33,212,253,0.45)]'
                    : ''
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display font-bold text-sm text-[#090D1F] dark:text-[#F7F8FF]">
                      {factor.title}
                    </span>
                    <span className="text-[11px] font-mono text-[#6B2ED6] dark:text-[#21D4FD]">
                      {factor.category}
                    </span>
                  </div>
                  <p className="mt-2.5 text-xs text-[#4B5578] dark:text-[#9EA8CC] leading-relaxed">
                    {factor.interpretation}
                  </p>
                </div>
                <div className="w-full pt-3 border-t border-slate-200/70 dark:border-[#9B5CFF]/15 flex items-center justify-between text-xs font-mono tabular-nums">
                  <span className="text-[#4B5578] dark:text-[#9EA8CC]">Leaver avg: {formatNum(factor.leaverAvg, 1)}</span>
                  <span className="text-[#059669] dark:text-[#42E6A4] font-bold">Active avg: {formatNum(factor.activeAvg, 1)}</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
