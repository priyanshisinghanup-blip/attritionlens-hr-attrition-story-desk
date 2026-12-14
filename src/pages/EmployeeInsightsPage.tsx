import { useState } from 'react';
import { Award, ShieldCheck, Sparkles, TrendingUp } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Pie,
  PieChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { EmployeeRecord, FilterState, KPIMetrics } from '../types/hr';
import {
  formatNum,
  formatPct,
  formatStatValue,
  formatTiedLabels,
  getTiedLeaders,
  groupAttritionBy,
  mean,
} from '../utils/analytics';
import {
  ChartCard,
  ChartEmptyState,
  EmptyState,
  FrostedChartTooltip,
  PALETTE,
} from '../components/ChartCard';

interface EmployeeInsightsPageProps {
  records: EmployeeRecord[];
  kpis: KPIMetrics;
  filters?: FilterState;
  onToggleFilter?: (key: keyof FilterState, value: string) => void;
  onResetFilters: () => void;
  theme: 'dark' | 'light';
}

type ReasonScope = 'all' | 'hp';
type TenureMetricMode = 'count' | 'rate';

export function EmployeeInsightsPage({
  records,
  kpis,
  filters,
  onToggleFilter,
  onResetFilters,
  theme,
}: EmployeeInsightsPageProps) {
  const [reasonScope, setReasonScope] = useState<ReasonScope>('all');
  const [tenureMode, setTenureMode] = useState<TenureMetricMode>('count');

  if (records.length === 0) {
    return <EmptyState onResetFilters={onResetFilters} />;
  }

  const leavers = records.filter((r) => r.Attrition === 'Yes');
  const active = records.filter((r) => r.Attrition === 'No');

  const highPerformers = records.filter(
    (r) => r.Performance_Rating !== null && r.Performance_Rating >= 4
  );
  const highPerfLeavers = highPerformers.filter((r) => r.Attrition === 'Yes');
  const highPerfVoluntary = highPerfLeavers.filter(
    (r) => r.Exit_Type.toLowerCase() === 'voluntary'
  ).length;
  const highPerfReasons = groupAttritionBy(highPerfLeavers, (r) =>
    r.Exit_Reason ? r.Exit_Reason : 'Not Recorded (Missing)'
  ).sort((a, b) => b.exits - a.exits || a.label.localeCompare(b.label));

  const exitTypeData = [
    { name: 'Voluntary', value: kpis.voluntaryExits, color: '#9B5CFF' },
    { name: 'Involuntary', value: kpis.involuntaryExits, color: '#FF4FA3' },
    ...(kpis.unknownExitTypeCount > 0
      ? [{ name: 'Not Recorded', value: kpis.unknownExitTypeCount, color: '#FFB84D' }]
      : []),
  ].filter((d) => d.value > 0);

  const exitReasons = groupAttritionBy(leavers, (r) =>
    r.Exit_Reason ? r.Exit_Reason : 'Not Recorded (Missing)'
  ).sort((a, b) => b.exits - a.exits || a.label.localeCompare(b.label));
  const activeReasonData = reasonScope === 'hp' ? highPerfReasons : exitReasons;
  const activeReasonDenom = reasonScope === 'hp' ? highPerfLeavers.length : leavers.length;

  const recordedExitReasons = activeReasonData.filter(
    (r) => r.label !== 'Not Recorded (Missing)'
  );
  const topReasons = getTiedLeaders(
    recordedExitReasons.length > 0 ? recordedExitReasons : activeReasonData,
    (r) => r.exits
  );
  const topReason = topReasons[0];
  const topReasonLabel = formatTiedLabels(topReasons.map((r) => r.label));
  const isTopReasonTied = topReasons.length > 1;

  const levelStats = groupAttritionBy(records, (r) => r.Job_Level, [
    'L1 Entry',
    'L2 Executive',
    'L3 Manager',
    'L4 Senior Manager',
  ]);
  const deptStatsRaw = groupAttritionBy(records, (r) => r.Department);
  const deptStats = kpis.isExitOnlyFilter
    ? [...deptStatsRaw].sort((a, b) => b.exits - a.exits || a.label.localeCompare(b.label))
    : deptStatsRaw;

  const tenureOrder = ['< 1 yr', '1 – 2 yrs', '2 – 4 yrs', '4 – 6 yrs', '6+ yrs'];
  const getTenureBand = (r: EmployeeRecord) => {
    const t = r.Tenure_Years;
    if (t === null) return 'Not Recorded (Missing)';
    if (t < 1) return '< 1 yr';
    if (t < 2) return '1 – 2 yrs';
    if (t < 4) return '2 – 4 yrs';
    if (t < 6) return '4 – 6 yrs';
    return '6+ yrs';
  };
  const leaverTenureDist = groupAttritionBy(leavers, getTenureBand, tenureOrder);
  const allTenureStats = groupAttritionBy(records, getTenureBand, tenureOrder);
  const tenureChartData = tenureMode === 'rate' && !kpis.isExitOnlyFilter ? allTenureStats : leaverTenureDist;

  const ctcComparison = ['L1 Entry', 'L2 Executive', 'L3 Manager', 'L4 Senior Manager']
    .map((lvl) => {
      const lvlRows = records.filter((r) => r.Job_Level === lvl);
      if (lvlRows.length === 0) return null;
      const lvlLeavers = lvlRows.filter((r) => r.Attrition === 'Yes');
      const lvlActive = lvlRows.filter((r) => r.Attrition === 'No');
      const lAvg = mean(lvlLeavers.map((r) => r.Annual_CTC_Lakh));
      const aAvg = mean(lvlActive.map((r) => r.Annual_CTC_Lakh));
      return {
        level: lvl,
        leaverAvgCtc: lAvg !== null ? Number(lAvg.toFixed(2)) : null,
        activeAvgCtc: aAvg !== null ? Number(aAvg.toFixed(2)) : null,
      };
    })
    .filter((x): x is NonNullable<typeof x> => x !== null);

  const activeAvgCtcAll = mean(active.map((r) => r.Annual_CTC_Lakh));
  const hpAvgTenureLeavers = mean(highPerfLeavers.map((r) => r.Tenure_Years));
  const leaverAvgTenureAll = mean(leavers.map((r) => r.Tenure_Years));
  const activeAvgTenureAll = mean(active.map((r) => r.Tenure_Years));

  const axisTickColor = theme === 'dark' ? '#B4BEE0' : '#4B5578';
  const gridStroke = theme === 'dark' ? 'rgba(155,92,255,0.16)' : 'rgba(21,26,53,0.08)';
  const refStroke = theme === 'dark' ? 'rgba(255,184,77,0.72)' : 'rgba(217,119,6,0.7)';

  // HP Radial gauge math
  const hpRate = kpis.isExitOnlyFilter
    ? leavers.length > 0
      ? (highPerfLeavers.length / leavers.length) * 100
      : 0
    : kpis.highPerformerAttritionRate;
  const hpRadius = 24;
  const hpCirc = 2 * Math.PI * hpRadius;
  const hpOffset = hpCirc - (Math.min(100, Math.max(0, hpRate)) / 100) * hpCirc;

  const maxDeptMetric = Math.max(
    1,
    ...deptStats.map((d) => (kpis.isExitOnlyFilter ? d.shareOfAllExits : d.attritionRate))
  );
  const maxLevelMetric = Math.max(
    1,
    ...levelStats.map((l) => (kpis.isExitOnlyFilter ? l.shareOfAllExits : l.attritionRate))
  );

  return (
    <div className="space-y-7">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#090D1F] dark:text-[#F7F8FF]">
            Employee Insights
          </h2>
          <p className="text-sm text-[#4B5578] dark:text-[#9EA8CC]">
            Cohort-level analysis of high-performer departures, exit drivers, tenure distribution, and compensation benchmarks across{' '}
            <span className="font-mono tabular-nums font-semibold text-[#090D1F] dark:text-[#F7F8FF]">
              {records.length.toLocaleString()}
            </span>{' '}
            employees.
          </p>
        </div>

        <div className="inline-flex items-center gap-2 text-xs text-[#4B5578] dark:text-[#9EA8CC]">
          <ShieldCheck className="w-4 h-4 text-[#059669] dark:text-[#42E6A4] shrink-0" />
          <span>Aggregate cohort view · Individual Employee IDs, gender, and age are excluded from recommendations</span>
        </div>
      </div>

      {/* High-Performer (Rating 4 or 5) Spotlight + Voluntary vs Involuntary Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 glass-panel neon-border-card relative overflow-hidden rounded-2xl p-6 space-y-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#FFB84D] via-[#FF4FA3] to-[#9B5CFF]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 w-36 h-36 rounded-full bg-[#FFB84D]/12 blur-2xl"
          />

          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D97706] dark:text-[#FFB84D]">
                <Award className="w-3.5 h-3.5" />
                <span>Critical Talent Retention · Performance Rating 4 or 5</span>
              </div>
              <h3 className="font-display font-bold text-lg text-[#090D1F] dark:text-[#F7F8FF] mt-1">
                Are Strong Performers Leaving, and Why?
              </h3>
            </div>

            <div className="flex items-center gap-3.5">
              <div className="text-right font-mono tabular-nums">
                {kpis.isExitOnlyFilter ? (
                  <>
                    <div className="text-2xl font-bold text-[#090D1F] dark:text-[#F7F8FF]">
                      {highPerfLeavers.length}{' '}
                      <span className="text-xs font-normal text-[#4B5578] dark:text-[#9EA8CC]">
                        / {leavers.length} exits
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#DB2777] dark:text-[#FF4FA3]">
                      {formatPct(hpRate)} HP share
                    </div>
                  </>
                ) : (
                  <>
                    <div className="text-2xl font-bold text-[#090D1F] dark:text-[#F7F8FF]">
                      {highPerfLeavers.length}{' '}
                      <span className="text-xs font-normal text-[#4B5578] dark:text-[#9EA8CC]">
                        / {highPerformers.length} HP
                      </span>
                    </div>
                    <div className="text-xs font-bold text-[#DB2777] dark:text-[#FF4FA3]">
                      {formatPct(hpRate)} attrition
                    </div>
                  </>
                )}
              </div>

              <svg width="58" height="58" viewBox="0 0 58 58" className="shrink-0 -rotate-90" aria-hidden="true">
                <defs>
                  <linearGradient id="hpGaugeGrad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFB84D" />
                    <stop offset="50%" stopColor="#FF4FA3" />
                    <stop offset="100%" stopColor="#9B5CFF" />
                  </linearGradient>
                </defs>
                <circle
                  cx="29"
                  cy="29"
                  r={hpRadius}
                  fill="none"
                  stroke={theme === 'dark' ? 'rgba(255,184,77,0.16)' : 'rgba(21,26,53,0.1)'}
                  strokeWidth="5.5"
                />
                <circle
                  cx="29"
                  cy="29"
                  r={hpRadius}
                  fill="none"
                  stroke="url(#hpGaugeGrad)"
                  strokeWidth="5.5"
                  strokeLinecap="round"
                  strokeDasharray={hpCirc}
                  strokeDashoffset={hpOffset}
                  className="transition-all duration-500"
                />
              </svg>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
            <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#9B5CFF]/12 to-transparent border border-[#9B5CFF]/30 p-3.5">
              <div className="text-[11px] font-medium text-[#4B5578] dark:text-[#9EA8CC]">Voluntary HP Exits</div>
              <div className="text-xl font-bold font-mono tabular-nums text-[#7C3AED] dark:text-[#9B5CFF] mt-0.5">
                {highPerfVoluntary}
              </div>
            </div>
            <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#FF4FA3]/12 to-transparent border border-[#FF4FA3]/30 p-3.5">
              <div className="text-[11px] font-medium text-[#4B5578] dark:text-[#9EA8CC]">Share of All Exits</div>
              <div className="text-xl font-bold font-mono tabular-nums text-[#DB2777] dark:text-[#FF4FA3] mt-0.5">
                {leavers.length > 0 ? formatPct((highPerfLeavers.length / leavers.length) * 100) : '0.0%'}
              </div>
            </div>
            <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#21D4FD]/12 to-transparent border border-[#21D4FD]/30 p-3.5">
              <div className="text-[11px] font-medium text-[#4B5578] dark:text-[#9EA8CC]">HP Leaver Avg Tenure</div>
              <div className="text-xl font-bold font-mono tabular-nums text-[#0284C7] dark:text-[#21D4FD] mt-0.5">
                {formatStatValue(hpAvgTenureLeavers, { suffix: ' yrs' })}
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="font-semibold text-[#4B5578] dark:text-[#9EA8CC]">
                Recorded Exit Reasons Among High Performers (Denominator: {highPerfLeavers.length} HP exits)
              </span>
              {highPerfReasons.length > 0 && (
                <button
                  type="button"
                  onClick={() => setReasonScope(reasonScope === 'hp' ? 'all' : 'hp')}
                  className="inline-flex items-center gap-1 font-semibold text-[#D97706] dark:text-[#FFB84D] hover:underline cursor-pointer shrink-0"
                >
                  <Sparkles className="w-3 h-3" />
                  <span>{reasonScope === 'hp' ? 'Showing in Chart Below' : 'Spotlight Below'}</span>
                </button>
              )}
            </div>
            {highPerfReasons.length > 0 ? (
              <div className="space-y-2.5">
                {highPerfReasons.map((r, i) => {
                  const barColor = PALETTE.series[i % PALETTE.series.length];
                  return (
                    <div key={r.label} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-[#090D1F] dark:text-[#F7F8FF]">{r.label}</span>
                        <span className="font-mono tabular-nums font-semibold text-[#090D1F] dark:text-[#F7F8FF]">
                          {r.exits}{' '}
                          <span className="font-normal text-[#4B5578] dark:text-[#9EA8CC]">
                            ({formatPct(r.shareOfAllExits)})
                          </span>
                        </span>
                      </div>
                      <div className="h-2.5 rounded-full bg-slate-200 dark:bg-[#090D1F] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${Math.min(100, r.shareOfAllExits)}%`,
                            background: `linear-gradient(90deg, ${barColor}, ${PALETTE.series[(i + 1) % PALETTE.series.length]})`,
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <ChartEmptyState
                heightClass="h-[115px]"
                title="No High-Performer Exits"
                message="Zero employees rated 4 or 5 departed within the current filter selection."
              />
            )}
          </div>
        </div>

        {/* Voluntary vs Involuntary */}
        <ChartCard
          accent="pink"
          className="lg:col-span-5"
          title="Voluntary vs Involuntary Exits"
          subtitle="Click a slice or row to cross-filter by separation type"
          denominatorNote={`Shares computed out of ${leavers.length} total exits in selection`}
          takeaway={
            leavers.length > 0
              ? `Voluntary exits represent ${formatPct(kpis.voluntaryShareOfExits)} of all separations (${kpis.voluntaryExits} of ${leavers.length}).`
              : 'No exits in current selection.'
          }
          action={
            filters?.exitType && filters.exitType !== 'All' && onToggleFilter ? (
              <button
                type="button"
                onClick={() => onToggleFilter('exitType', filters.exitType)}
                className="text-[11px] font-semibold text-[#DB2777] dark:text-[#FF4FA3] hover:underline cursor-pointer"
              >
                Clear: {filters.exitType}
              </button>
            ) : undefined
          }
        >
          {exitTypeData.length > 0 ? (
            <div className="flex flex-col items-center">
              <div className="relative w-full h-[215px]">
                <ResponsiveContainer width="100%" height={215}>
                  <PieChart>
                    <Pie
                      data={exitTypeData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={88}
                      paddingAngle={4}
                      stroke="none"
                      cursor="pointer"
                      onClick={(_data, idx) => {
                        const item = typeof idx === 'number' ? exitTypeData[idx] : undefined;
                        if (item && onToggleFilter) {
                          onToggleFilter('exitType', item.name);
                        }
                      }}
                    >
                      {exitTypeData.map((entry) => {
                        const dimmed =
                          filters?.exitType &&
                          filters.exitType !== 'All' &&
                          filters.exitType !== entry.name;
                        return (
                          <Cell
                            key={entry.name}
                            fill={entry.color}
                            fillOpacity={dimmed ? 0.3 : 1}
                          />
                        );
                      })}
                    </Pie>
                    <Tooltip
                      content={
                        <FrostedChartTooltip
                          valueFormatter={(val) => {
                            const num = Number(val) || 0;
                            return `${num} (${leavers.length > 0 ? ((num / leavers.length) * 100).toFixed(1) : '0.0'}%)`;
                          }}
                        />
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono tabular-nums font-bold text-xl text-[#090D1F] dark:text-[#F7F8FF] leading-none">
                    {leavers.length}
                  </span>
                  <span className="text-[10px] font-medium text-[#4B5578] dark:text-[#9EA8CC] mt-1">
                    {formatPct(kpis.voluntaryShareOfExits)} Vol
                  </span>
                </div>
              </div>

              <div className="w-full space-y-2 mt-2">
                {exitTypeData.map((d) => {
                  const pct = leavers.length > 0 ? (d.value / leavers.length) * 100 : 0;
                  const activeRow = filters?.exitType === d.name;
                  return (
                    <button
                      key={d.name}
                      type="button"
                      onClick={() => onToggleFilter?.('exitType', d.name)}
                      className={`w-full text-left rounded-xl px-2.5 py-2 border transition-all cursor-pointer ${
                        activeRow
                          ? 'bg-[#9B5CFF]/15 border-[#21D4FD]/60'
                          : 'border-transparent hover:bg-slate-100/80 dark:hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <div className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-xs shrink-0" style={{ backgroundColor: d.color }} />
                          <span className="font-medium text-[#090D1F] dark:text-[#F7F8FF]">{d.name}</span>
                        </div>
                        <span className="font-mono tabular-nums font-bold text-[#090D1F] dark:text-[#F7F8FF]">
                          {d.value}{' '}
                          <span className="font-normal text-[#4B5578] dark:text-[#9EA8CC]">
                            ({formatPct(pct)})
                          </span>
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#090D1F] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${Math.min(100, pct)}%`, backgroundColor: d.color }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <ChartEmptyState
              heightClass="h-[240px]"
              message="No employee exits match the current filter selection."
              actionLabel="Reset Filters"
              onAction={onResetFilters}
            />
          )}
        </ChartCard>
      </div>

      {/* Exit Reasons & Tenure Distribution of Leavers */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          accent="purple"
          title={
            reasonScope === 'hp'
              ? 'High-Performer Exit Reasons (Rating 4–5)'
              : 'Recorded Exit Reasons'
          }
          subtitle={
            reasonScope === 'hp'
              ? 'Ranked exit drivers specifically among departing high performers'
              : 'Ranked frequency of exit drivers (missing values kept explicit)'
          }
          denominatorNote={`Share of ${activeReasonDenom} ${reasonScope === 'hp' ? 'high-performer' : 'exited'} employees`}
          takeaway={
            topReason
              ? isTopReasonTied
                ? `Most frequently recorded exit reasons (tied): ${topReasonLabel} (${topReason.exits} exits each, ${formatPct(topReason.shareOfAllExits)} of cohort exits).`
                : `Most frequently recorded exit reason: ${topReason.label} (${topReason.exits} exits, ${formatPct(topReason.shareOfAllExits)} of cohort exits).`
              : 'No recorded exit reasons in current selection.'
          }
          action={
            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-[#090D1F] border border-slate-200 dark:border-[#9B5CFF]/25">
              <button
                type="button"
                onClick={() => setReasonScope('all')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                  reasonScope === 'all'
                    ? 'bg-gradient-to-r from-[#9B5CFF] to-[#21D4FD] text-[#090D1F]'
                    : 'text-[#4B5578] dark:text-[#9EA8CC]'
                }`}
              >
                All Exits
              </button>
              <button
                type="button"
                onClick={() => setReasonScope('hp')}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                  reasonScope === 'hp'
                    ? 'bg-gradient-to-r from-[#FFB84D] to-[#FF4FA3] text-[#090D1F]'
                    : 'text-[#4B5578] dark:text-[#9EA8CC]'
                }`}
              >
                High Performers
              </button>
            </div>
          }
        >
          {activeReasonData.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={activeReasonData} layout="vertical" margin={{ top: 6, right: 62, left: 4, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                <XAxis type="number" tick={{ fill: axisTickColor, fontSize: 11 }} allowDecimals={false} />
                <YAxis type="category" dataKey="label" width={132} tick={{ fill: axisTickColor, fontSize: 11 }} />
                <Tooltip
                  cursor={{ fill: 'rgba(155,92,255,0.08)' }}
                  content={
                    <FrostedChartTooltip
                      valueFormatter={(val, item) =>
                        `${val} exits (${Number(item.shareOfAllExits ?? 0).toFixed(1)}%)`
                      }
                    />
                  }
                />
                <Bar dataKey="exits" name="Exits" radius={[0, 8, 8, 0]} maxBarSize={24}>
                  {activeReasonData.map((entry, idx) => (
                    <Cell
                      key={entry.label}
                      fill={
                        entry.label === 'Not Recorded (Missing)'
                          ? '#94A3B8'
                          : PALETTE.series[idx % PALETTE.series.length]
                      }
                    />
                  ))}
                  <LabelList
                    dataKey="exits"
                    position="right"
                    fill={axisTickColor}
                    formatter={(v: unknown) => {
                      const n = Number(v);
                      if (v === null || v === undefined || !Number.isFinite(n)) return '';
                      const pct = activeReasonDenom > 0 ? ((n / activeReasonDenom) * 100).toFixed(0) : '0';
                      return `${n} (${pct}%)`;
                    }}
                    style={{ fill: axisTickColor, fontSize: 10, fontFamily: 'var(--font-mono)', fontWeight: 600 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <ChartEmptyState
              heightClass="h-[265px]"
              message={
                reasonScope === 'hp'
                  ? 'No high-performer exits match the current filter selection.'
                  : 'No recorded exit reasons match the current filter selection.'
              }
              actionLabel="Reset Filters"
              onAction={onResetFilters}
            />
          )}
        </ChartCard>

        <ChartCard
          accent="cyan"
          title={
            tenureMode === 'rate' && !kpis.isExitOnlyFilter
              ? 'Attrition Rate by Employee Tenure Band'
              : 'Tenure Distribution of Leavers'
          }
          subtitle={
            tenureMode === 'rate' && !kpis.isExitOnlyFilter
              ? 'Percentage of employees in each tenure band who departed'
              : 'Length of service among employees who exited'
          }
          denominatorNote={
            tenureMode === 'rate' && !kpis.isExitOnlyFilter
              ? 'Band exits / Total employees in each tenure band'
              : `Exits in tenure band / ${leavers.length} total exits`
          }
          takeaway={
            leavers.length > 0
              ? `Departing employees averaged ${formatStatValue(leaverAvgTenureAll, { suffix: ' yrs' })} of tenure vs ${formatStatValue(activeAvgTenureAll, { suffix: ' yrs' })} for active employees.`
              : 'No leaver tenure distribution available.'
          }
          action={
            !kpis.isExitOnlyFilter && leavers.length > 0 ? (
              <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-[#090D1F] border border-slate-200 dark:border-[#9B5CFF]/25">
                <button
                  type="button"
                  onClick={() => setTenureMode('count')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                    tenureMode === 'count'
                      ? 'bg-gradient-to-r from-[#21D4FD] to-[#42E6A4] text-[#090D1F]'
                      : 'text-[#4B5578] dark:text-[#9EA8CC]'
                  }`}
                >
                  Exit Count
                </button>
                <button
                  type="button"
                  onClick={() => setTenureMode('rate')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                    tenureMode === 'rate'
                      ? 'bg-gradient-to-r from-[#9B5CFF] to-[#21D4FD] text-[#090D1F]'
                      : 'text-[#4B5578] dark:text-[#9EA8CC]'
                  }`}
                >
                  Attrition %
                </button>
              </div>
            ) : undefined
          }
        >
          {tenureChartData.length > 0 && leavers.length > 0 ? (
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={tenureChartData} margin={{ top: 20, right: 16, left: -10, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="label" tick={{ fill: axisTickColor, fontSize: 11 }} />
                <YAxis
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  allowDecimals={tenureMode === 'rate' && !kpis.isExitOnlyFilter}
                  unit={tenureMode === 'rate' && !kpis.isExitOnlyFilter ? '%' : ''}
                />
                {tenureMode === 'rate' && !kpis.isExitOnlyFilter && (
                  <ReferenceLine
                    y={kpis.attritionRate}
                    stroke={refStroke}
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
                <Tooltip
                  cursor={{ fill: 'rgba(33,212,253,0.08)' }}
                  content={
                    <FrostedChartTooltip
                      valueFormatter={(val, item) =>
                        tenureMode === 'rate' && !kpis.isExitOnlyFilter
                          ? `${Number(val).toFixed(1)}% (${item.exits ?? 0}/${item.total ?? 0})`
                          : `${val} exits (${leavers.length > 0 ? ((Number(val) / leavers.length) * 100).toFixed(1) : '0.0'}%)`
                      }
                    />
                  }
                />
                <Bar
                  dataKey={tenureMode === 'rate' && !kpis.isExitOnlyFilter ? 'attritionRate' : 'exits'}
                  name={tenureMode === 'rate' && !kpis.isExitOnlyFilter ? 'Attrition Rate' : 'Leavers'}
                  radius={[10, 10, 0, 0]}
                  maxBarSize={54}
                >
                  {tenureChartData.map((entry, idx) => (
                    <Cell key={entry.label} fill={PALETTE.series[(idx + 2) % PALETTE.series.length]} />
                  ))}
                  <LabelList
                    dataKey={tenureMode === 'rate' && !kpis.isExitOnlyFilter ? 'attritionRate' : 'exits'}
                    position="top"
                    fill={axisTickColor}
                    formatter={(v: unknown) => {
                      const n = Number(v);
                      if (v === null || v === undefined || !Number.isFinite(n)) return '';
                      return tenureMode === 'rate' && !kpis.isExitOnlyFilter
                        ? `${n.toFixed(1)}%`
                        : `${n}`;
                    }}
                    style={{ fill: axisTickColor, fontSize: 10, fontFamily: 'var(--font-mono)', fontWeight: 600 }}
                  />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <ChartEmptyState
              heightClass="h-[265px]"
              message="No leaver tenure records match the current filter selection."
              actionLabel="Reset Filters"
              onAction={onResetFilters}
            />
          )}
        </ChartCard>
      </div>

      {/* Compensation Comparison + Level/Department Visual Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          accent="mint"
          title="Compensation Comparison: Leavers vs Active Staff"
          subtitle="Mean Annual CTC (Lakh INR) grouped by job level"
          denominatorNote="Mean Annual_CTC_Lakh within each Job_Level by Attrition status"
          takeaway={`Overall mean CTC is ${formatStatValue(kpis.avgCtcLeavers, { prefix: '₹', suffix: 'L' })} for leavers vs ${formatStatValue(activeAvgCtcAll, { prefix: '₹', suffix: 'L' })} for retained employees.`}
        >
          <ResponsiveContainer width="100%" height={275}>
            <BarChart data={ctcComparison} margin={{ top: 22, right: 16, left: -6, bottom: 4 }}>
              <defs>
                <linearGradient id="ctcLeaverGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FF4FA3" />
                  <stop offset="100%" stopColor="#9B5CFF" />
                </linearGradient>
                <linearGradient id="ctcActiveGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#42E6A4" />
                  <stop offset="100%" stopColor="#21D4FD" />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis dataKey="level" tick={{ fill: axisTickColor, fontSize: 11 }} />
              <YAxis tick={{ fill: axisTickColor, fontSize: 11 }} unit="L" />
              <Tooltip
                cursor={{ fill: 'rgba(155,92,255,0.08)' }}
                content={
                  <FrostedChartTooltip
                    valueFormatter={(val) =>
                      val === null || val === undefined || val === ''
                        ? 'N/A'
                        : `₹${Number(val).toFixed(2)}L`
                    }
                  />
                }
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              {leavers.length > 0 && (
                <Bar
                  dataKey="leaverAvgCtc"
                  name="Leavers Avg CTC"
                  fill="url(#ctcLeaverGrad)"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={36}
                >
                  <LabelList
                    dataKey="leaverAvgCtc"
                    position="top"
                    fill="#FF4FA3"
                    formatter={(v: unknown) => {
                      const n = Number(v);
                      return v !== null && v !== undefined && Number.isFinite(n) ? `${n.toFixed(1)}L` : '';
                    }}
                    style={{ fill: '#FF4FA3', fontSize: 10, fontFamily: 'var(--font-mono)', fontWeight: 600 }}
                  />
                </Bar>
              )}
              {active.length > 0 && (
                <Bar
                  dataKey="activeAvgCtc"
                  name="Active Avg CTC"
                  fill="url(#ctcActiveGrad)"
                  radius={[8, 8, 0, 0]}
                  maxBarSize={36}
                >
                  <LabelList
                    dataKey="activeAvgCtc"
                    position="top"
                    fill="#21D4FD"
                    formatter={(v: unknown) => {
                      const n = Number(v);
                      return v !== null && v !== undefined && Number.isFinite(n) ? `${n.toFixed(1)}L` : '';
                    }}
                    style={{ fill: '#21D4FD', fontSize: 10, fontFamily: 'var(--font-mono)', fontWeight: 600 }}
                  />
                </Bar>
              )}
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {/* Visual Department & Job Level Cross-Filter Matrix */}
        <div className="glass-panel neon-border-card relative overflow-hidden rounded-2xl p-6 space-y-5">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#21D4FD] via-[#9B5CFF] to-[#FF4FA3]"
          />
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0284C7] dark:text-[#21D4FD]">
                <TrendingUp className="w-3.5 h-3.5" />
                <span>Interactive Cohort Matrix</span>
              </div>
              <h3 className="font-display font-bold text-base text-[#090D1F] dark:text-[#F7F8FF] mt-0.5">
                Attrition by Department & Job Level
              </h3>
              <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC] mt-0.5">
                {kpis.isExitOnlyFilter
                  ? 'Exits-only filter active — click any bar row to cross-filter'
                  : 'Group attrition rate (exits / headcount) — click any bar row to cross-filter'}
              </p>
            </div>
            {(filters?.department && filters.department !== 'All') ||
            (filters?.jobLevel && filters.jobLevel !== 'All') ? (
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {filters?.department && filters.department !== 'All' && (
                  <button
                    type="button"
                    onClick={() => onToggleFilter?.('department', filters.department)}
                    className="font-semibold text-[#DB2777] dark:text-[#FF4FA3] hover:underline cursor-pointer"
                  >
                    Clear: {filters.department}
                  </button>
                )}
                {filters?.jobLevel && filters.jobLevel !== 'All' && (
                  <button
                    type="button"
                    onClick={() => onToggleFilter?.('jobLevel', filters.jobLevel)}
                    className="font-semibold text-[#DB2777] dark:text-[#FF4FA3] hover:underline cursor-pointer"
                  >
                    Clear: {filters.jobLevel}
                  </button>
                )}
              </div>
            ) : null}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div className="space-y-2">
              <div className="text-xs font-bold text-[#0284C7] dark:text-[#21D4FD]">By Department</div>
              <div className="space-y-1.5">
                {deptStats.map((d, idx) => {
                  const isActive = filters?.department === d.label;
                  const metricVal = kpis.isExitOnlyFilter ? d.shareOfAllExits : d.attritionRate;
                  const widthPct = Math.min(100, (metricVal / maxDeptMetric) * 100);
                  const color = PALETTE.series[idx % PALETTE.series.length];
                  return (
                    <button
                      key={d.label}
                      type="button"
                      onClick={() => onToggleFilter?.('department', d.label)}
                      className={`w-full text-left rounded-xl px-2.5 py-2 border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#9B5CFF]/15 border-[#21D4FD]/60'
                          : 'border-transparent hover:bg-slate-100/80 dark:hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-medium text-[#090D1F] dark:text-[#F7F8FF] truncate">
                          {d.label}
                        </span>
                        <span className="font-mono tabular-nums shrink-0">
                          <span className="font-bold text-[#090D1F] dark:text-[#F7F8FF]">
                            {formatPct(metricVal)}
                          </span>
                          <span className="text-[#4B5578] dark:text-[#9EA8CC] ml-1">
                            ({d.exits}/{d.total})
                          </span>
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#090D1F] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${widthPct}%`, backgroundColor: color }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-xs font-bold text-[#7C3AED] dark:text-[#9B5CFF]">By Job Level</div>
              <div className="space-y-1.5">
                {levelStats.map((l, idx) => {
                  const isActive = filters?.jobLevel === l.label;
                  const metricVal = kpis.isExitOnlyFilter ? l.shareOfAllExits : l.attritionRate;
                  const widthPct = Math.min(100, (metricVal / maxLevelMetric) * 100);
                  const color = PALETTE.series[(idx + 2) % PALETTE.series.length];
                  return (
                    <button
                      key={l.label}
                      type="button"
                      onClick={() => onToggleFilter?.('jobLevel', l.label)}
                      className={`w-full text-left rounded-xl px-2.5 py-2 border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#21D4FD]/15 border-[#21D4FD]/60'
                          : 'border-transparent hover:bg-slate-100/80 dark:hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-medium text-[#090D1F] dark:text-[#F7F8FF] truncate">
                          {l.label}
                        </span>
                        <span className="font-mono tabular-nums shrink-0">
                          <span className="font-bold text-[#090D1F] dark:text-[#F7F8FF]">
                            {formatPct(metricVal)}
                          </span>
                          <span className="text-[#4B5578] dark:text-[#9EA8CC] ml-1">
                            ({l.exits}/{l.total})
                          </span>
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#090D1F] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{ width: `${widthPct}%`, backgroundColor: color }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
