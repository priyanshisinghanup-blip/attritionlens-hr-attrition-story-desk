import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  Legend,
  Line,
  LineChart,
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
  formatPct,
  formatTiedLabels,
  getMonthlyExitTrends,
  getTiedLeaders,
  groupAttritionBy,
} from '../utils/analytics';
import {
  ChartCard,
  ChartEmptyState,
  EmptyState,
  FrostedChartTooltip,
  PALETTE,
} from '../components/ChartCard';

interface WorkforceAnalyticsPageProps {
  records: EmployeeRecord[];
  kpis: KPIMetrics;
  filters?: FilterState;
  onToggleFilter?: (key: keyof FilterState, value: string) => void;
  onResetFilters: () => void;
  theme: 'dark' | 'light';
}

export function WorkforceAnalyticsPage({
  records,
  kpis,
  filters,
  onToggleFilter,
  onResetFilters,
  theme,
}: WorkforceAnalyticsPageProps) {
  if (records.length === 0) {
    return <EmptyState onResetFilters={onResetFilters} />;
  }

  const sortIfExitOnly = <T extends { exits: number; label: string }>(arr: T[]) =>
    kpis.isExitOnlyFilter
      ? [...arr].sort((a, b) => b.exits - a.exits || a.label.localeCompare(b.label))
      : arr;

  const deptStats = sortIfExitOnly(groupAttritionBy(records, (r) => r.Department));
  const locationStats = sortIfExitOnly(groupAttritionBy(records, (r) => r.Location));
  const levelStats = groupAttritionBy(records, (r) => r.Job_Level, [
    'L1 Entry',
    'L2 Executive',
    'L3 Manager',
    'L4 Senior Manager',
  ]);
  const monthlyTrends = getMonthlyExitTrends(records);
  const overtimeStats = groupAttritionBy(
    records,
    (r) => (r.Overtime === 'Yes' ? 'Overtime (Yes)' : r.Overtime === 'No' ? 'No Overtime (No)' : 'Not Recorded'),
    ['Overtime (Yes)', 'No Overtime (No)']
  );
  const satisfactionStats = groupAttritionBy(
    records,
    (r) => (r.Job_Satisfaction !== null ? `Score ${r.Job_Satisfaction}` : 'Not Recorded'),
    ['Score 1', 'Score 2', 'Score 3', 'Score 4', 'Score 5']
  );

  const totalHeadcount = records.length;
  const totalExits = kpis.exits;
  const metricKey = kpis.isExitOnlyFilter ? 'shareOfAllExits' : 'attritionRate';
  const metricLabel = kpis.isExitOnlyFilter ? 'Share of Exits' : 'Attrition Rate';

  const axisTickColor = theme === 'dark' ? '#9EA8CC' : '#4B5578';
  const gridStroke = theme === 'dark' ? 'rgba(155,92,255,0.14)' : 'rgba(21,26,53,0.08)';

  const topDepts = getTiedLeaders(deptStats, (d) =>
    kpis.isExitOnlyFilter ? d.exits : d.attritionRate
  );
  const topDept = topDepts[0];
  const topDeptLabel = formatTiedLabels(topDepts.map((d) => d.label));

  const topLocs = getTiedLeaders(locationStats, (l) =>
    kpis.isExitOnlyFilter ? l.exits : l.attritionRate
  );
  const topLoc = topLocs[0];
  const topLocLabel = formatTiedLabels(topLocs.map((l) => l.label));

  const topLevels = getTiedLeaders(levelStats, (l) =>
    kpis.isExitOnlyFilter ? l.exits : l.attritionRate
  );
  const topLevel = topLevels[0];
  const topLevelLabel = formatTiedLabels(topLevels.map((l) => l.label));

  const largestDepts = getTiedLeaders(deptStats, (d) => d.total);
  const largestDept = largestDepts[0];
  const largestDeptLabel = formatTiedLabels(largestDepts.map((d) => d.label));

  const peakMonths = getTiedLeaders(monthlyTrends, (m) => m.exits);
  const peakMonth = peakMonths[0];
  const peakMonthLabel = formatTiedLabels(peakMonths.map((m) => m.monthLabel));

  const otYes = overtimeStats.find((s) => s.label === 'Overtime (Yes)');
  const otNo = overtimeStats.find((s) => s.label === 'No Overtime (No)');

  // Job satisfaction peak, lowest, and Low (1-2) vs Moderate-High (3-5)
  const validSat = satisfactionStats.filter((s) => s.label !== 'Not Recorded');
  const peakSatLeaders = getTiedLeaders(validSat, (s) =>
    kpis.isExitOnlyFilter ? s.exits : s.attritionRate
  );
  const peakSat = peakSatLeaders[0];
  const peakSatLabel = formatTiedLabels(peakSatLeaders.map((s) => s.label));

  const lowSatLeaders = getTiedLeaders(validSat, (s) =>
    kpis.isExitOnlyFilter ? -s.exits : -s.attritionRate
  );
  const lowestSat = lowSatLeaders[0];

  const satLowRows = records.filter(
    (r) => r.Job_Satisfaction !== null && r.Job_Satisfaction <= 2
  );
  const satLowExits = satLowRows.filter((r) => r.Attrition === 'Yes').length;
  const satLowRate = satLowRows.length > 0 ? (satLowExits / satLowRows.length) * 100 : 0;

  const satModHighRows = records.filter(
    (r) => r.Job_Satisfaction !== null && r.Job_Satisfaction >= 3
  );
  const satModHighExits = satModHighRows.filter((r) => r.Attrition === 'Yes').length;
  const satModHighRate =
    satModHighRows.length > 0 ? (satModHighExits / satModHighRows.length) * 100 : 0;

  const refStroke = theme === 'dark' ? 'rgba(247,248,255,0.45)' : 'rgba(21,26,53,0.4)';
  const avgMonthlyExits =
    monthlyTrends.length > 0
      ? monthlyTrends.reduce((sum, m) => sum + m.exits, 0) / monthlyTrends.length
      : 0;

  return (
    <div className="space-y-7">
      <div className="space-y-1.5">
        <h2 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#090D1F] dark:text-[#F7F8FF]">
          Workforce Analytics
        </h2>
        <p className="text-sm text-[#4B5578] dark:text-[#9EA8CC]">
          Multi-dimensional breakdown of {kpis.isExitOnlyFilter ? 'exit shares' : 'attrition rates'}, headcount distribution, monthly exit velocity, overtime, and satisfaction across{' '}
          <span className="font-mono tabular-nums font-semibold text-[#090D1F] dark:text-[#F7F8FF]">
            {totalHeadcount.toLocaleString()}
          </span>{' '}
          selected employees{kpis.isExitOnlyFilter ? ' (exits-only filter active)' : ''}.
        </p>
      </div>

      {/* Row 1: Department Horizontal Bar & Location Column Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          accent="purple"
          title={
            kpis.isExitOnlyFilter
              ? '1. Department Share of Exits'
              : '1. Department-Wise Attrition Rate'
          }
          subtitle={
            kpis.isExitOnlyFilter
              ? 'Distribution of selected exits across business functions'
              : 'Horizontal bar comparison of exit intensity across departments'
          }
          denominatorNote={
            kpis.isExitOnlyFilter
              ? `Department exits / ${totalExits} selected exits`
              : 'Department exits / Total headcount in each department'
          }
          takeaway={
            topDept
              ? kpis.isExitOnlyFilter
                ? `${topDeptLabel} accounts for the largest exit share at ${formatPct(topDept.shareOfAllExits)} (${topDept.exits} of ${totalExits} exits).`
                : `${topDeptLabel} records the highest attrition rate at ${formatPct(topDept.attritionRate)} (${topDept.exits} of ${topDept.total} staff) vs ${formatPct(kpis.attritionRate)} selection avg.`
              : undefined
          }
          action={
            filters?.department && filters.department !== 'All' && onToggleFilter ? (
              <button
                type="button"
                onClick={() => onToggleFilter('department', filters.department)}
                className="text-[11px] font-semibold text-[#6B2ED6] dark:text-[#21D4FD] hover:underline cursor-pointer whitespace-nowrap"
              >
                Clear: {filters.department}
              </button>
            ) : undefined
          }
        >
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={deptStats} layout="vertical" margin={{ top: 14, right: 44, left: 4, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
              <XAxis type="number" tick={{ fill: axisTickColor, fontSize: 11 }} unit="%" />
              <YAxis type="category" dataKey="label" width={108} tick={{ fill: axisTickColor, fontSize: 11 }} />
              {!kpis.isExitOnlyFilter && kpis.exits > 0 && (
                <ReferenceLine
                  x={kpis.attritionRate}
                  stroke={refStroke}
                  strokeDasharray="4 4"
                  label={{
                    value: `Avg ${kpis.attritionRate.toFixed(1)}%`,
                    position: 'top',
                    fill: axisTickColor,
                    fontSize: 10,
                  }}
                />
              )}
              <Tooltip
                cursor={{ fill: 'rgba(155,92,255,0.08)' }}
                content={
                  <FrostedChartTooltip
                    valueFormatter={(val, item) =>
                      kpis.isExitOnlyFilter
                        ? `${Number(val).toFixed(1)}% (${item.exits ?? 0}/${totalExits} exits)`
                        : `${Number(val).toFixed(1)}% (${item.exits ?? 0}/${item.total ?? 0})`
                    }
                  />
                }
              />
              <Bar
                dataKey={metricKey}
                name={metricLabel}
                radius={[0, 8, 8, 0]}
                maxBarSize={24}
                cursor="pointer"
                onClick={(_data, idx) => {
                  const lbl = typeof idx === 'number' ? deptStats[idx]?.label : undefined;
                  if (lbl && onToggleFilter) onToggleFilter('department', lbl);
                }}
              >
                {deptStats.map((d, i) => {
                  const dimmed =
                    filters?.department &&
                    filters.department !== 'All' &&
                    filters.department !== d.label;
                  return (
                    <Cell
                      key={d.label}
                      fill={PALETTE.series[i % PALETTE.series.length]}
                      fillOpacity={dimmed ? 0.35 : 1}
                    />
                  );
                })}
                <LabelList
                  dataKey={metricKey}
                  position="right"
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
        </ChartCard>

        <ChartCard
          accent="cyan"
          title={
            kpis.isExitOnlyFilter
              ? '2. Location Share of Exits'
              : '2. Location-Wise Attrition Rate'
          }
          subtitle={
            kpis.isExitOnlyFilter
              ? 'Column distribution of selected exits across office hubs (click bar to filter)'
              : 'Column comparison of attrition across office hubs (click bar to filter)'
          }
          denominatorNote={
            kpis.isExitOnlyFilter
              ? `Location exits / ${totalExits} selected exits`
              : 'Location exits / Total headcount in each location'
          }
          takeaway={
            topLoc
              ? kpis.isExitOnlyFilter
                ? `${topLocLabel} holds the largest share of selected exits at ${formatPct(topLoc.shareOfAllExits)} (${topLoc.exits}/${totalExits}).`
                : `${topLocLabel} shows the highest regional attrition at ${formatPct(topLoc.attritionRate)} (${topLoc.exits}/${topLoc.total}) vs ${formatPct(kpis.attritionRate)} selection avg.`
              : undefined
          }
          action={
            filters?.location && filters.location !== 'All' && onToggleFilter ? (
              <button
                type="button"
                onClick={() => onToggleFilter('location', filters.location)}
                className="text-[11px] font-semibold text-[#6B2ED6] dark:text-[#21D4FD] hover:underline cursor-pointer whitespace-nowrap"
              >
                Clear: {filters.location}
              </button>
            ) : undefined
          }
        >
          <ResponsiveContainer width="100%" height={280}>
            <BarChart data={locationStats} margin={{ top: 20, right: 16, left: -10, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis dataKey="label" tick={{ fill: axisTickColor, fontSize: 11 }} />
              <YAxis tick={{ fill: axisTickColor, fontSize: 11 }} unit="%" />
              {!kpis.isExitOnlyFilter && kpis.exits > 0 && (
                <ReferenceLine
                  y={kpis.attritionRate}
                  stroke={refStroke}
                  strokeDasharray="4 4"
                  label={{
                    value: `Avg ${kpis.attritionRate.toFixed(1)}%`,
                    position: 'insideTopRight',
                    fill: axisTickColor,
                    fontSize: 10,
                  }}
                />
              )}
              <Tooltip
                cursor={{ fill: 'rgba(33,212,253,0.08)' }}
                content={
                  <FrostedChartTooltip
                    valueFormatter={(val, item) =>
                      kpis.isExitOnlyFilter
                        ? `${Number(val).toFixed(1)}% (${item.exits ?? 0}/${totalExits} exits)`
                        : `${Number(val).toFixed(1)}% (${item.exits ?? 0}/${item.total ?? 0})`
                    }
                  />
                }
              />
              <Bar
                dataKey={metricKey}
                name={metricLabel}
                radius={[8, 8, 0, 0]}
                maxBarSize={46}
                cursor="pointer"
                onClick={(_data, idx) => {
                  const lbl = typeof idx === 'number' ? locationStats[idx]?.label : undefined;
                  if (lbl && onToggleFilter) onToggleFilter('location', lbl);
                }}
              >
                {locationStats.map((d, i) => {
                  const dimmed =
                    filters?.location &&
                    filters.location !== 'All' &&
                    filters.location !== d.label;
                  return (
                    <Cell
                      key={d.label}
                      fill={PALETTE.series[(i + 1) % PALETTE.series.length]}
                      fillOpacity={dimmed ? 0.35 : 1}
                    />
                  );
                })}
                <LabelList
                  dataKey={metricKey}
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
        </ChartCard>
      </div>

      {/* Row 2: Job-Level Donut & Department Workforce Distribution Donut */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          accent="pink"
          title="3. Job-Level Attrition Breakdown"
          subtitle="Exit distribution by seniority band alongside group attrition rate"
          denominatorNote={
            kpis.isExitOnlyFilter
              ? `Share of ${totalExits} selected exits across seniority bands`
              : `Donut slices = share of ${totalExits} exits; table shows level attrition rate (exits / level headcount)`
          }
          takeaway={
            topLevel
              ? kpis.isExitOnlyFilter
                ? `${topLevelLabel} accounts for the largest share at ${formatPct(topLevel.shareOfAllExits)} (${topLevel.exits} of ${totalExits} exits).`
                : `${topLevelLabel} exhibits the highest attrition rate at ${formatPct(topLevel.attritionRate)} (${topLevel.exits}/${topLevel.total}; ${formatPct(topLevel.shareOfAllExits)} of all exits).`
              : undefined
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
            {totalExits > 0 ? (
              <div className="relative h-[230px]">
                <ResponsiveContainer width="100%" height={230}>
                  <PieChart>
                    <Pie
                      data={levelStats}
                      dataKey="exits"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={58}
                      outerRadius={88}
                      paddingAngle={3}
                      stroke="none"
                      cursor="pointer"
                      onClick={(_data, idx) => {
                        const lbl = typeof idx === 'number' ? levelStats[idx]?.label : undefined;
                        if (lbl && onToggleFilter) onToggleFilter('jobLevel', lbl);
                      }}
                    >
                      {levelStats.map((entry, idx) => {
                        const dimmed =
                          filters?.jobLevel &&
                          filters.jobLevel !== 'All' &&
                          filters.jobLevel !== entry.label;
                        return (
                          <Cell
                            key={entry.label}
                            fill={PALETTE.series[idx % PALETTE.series.length]}
                            fillOpacity={dimmed ? 0.35 : 1}
                          />
                        );
                      })}
                    </Pie>
                    <Tooltip
                      content={
                        <FrostedChartTooltip
                          valueFormatter={(val, item) =>
                            kpis.isExitOnlyFilter
                              ? `${val} exits (${Number(item.shareOfAllExits ?? 0).toFixed(1)}% of exits)`
                              : `${val} exits (${Number(item.shareOfAllExits ?? 0).toFixed(1)}% share · ${Number(item.attritionRate ?? 0).toFixed(1)}% rate)`
                          }
                        />
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono tabular-nums font-bold text-lg text-[#090D1F] dark:text-[#F7F8FF] leading-none">
                    {totalExits}
                  </span>
                  <span className="text-[10px] text-[#4B5578] dark:text-[#9EA8CC] mt-1">
                    Exits
                  </span>
                </div>
              </div>
            ) : (
              <ChartEmptyState
                message="Zero exits in the current selection."
                actionLabel="Reset Filters"
                onAction={onResetFilters}
                heightClass="h-[230px]"
              />
            )}

            <div className="space-y-2">
              {levelStats.map((lvl, idx) => {
                const active = filters?.jobLevel === lvl.label;
                return (
                  <button
                    key={lvl.label}
                    type="button"
                    onClick={() => onToggleFilter?.('jobLevel', lvl.label)}
                    className={`w-full flex items-center justify-between text-xs rounded-lg px-2.5 py-2 border transition-colors cursor-pointer text-left ${
                      active
                        ? 'bg-[#9B5CFF]/15 border-[#21D4FD]/60'
                        : 'border-transparent border-b-slate-200/70 dark:border-b-[#9B5CFF]/12 hover:bg-slate-100/80 dark:hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: PALETTE.series[idx % PALETTE.series.length] }}
                      />
                      <span className="font-medium text-[#090D1F] dark:text-[#F7F8FF] truncate">
                        {lvl.label}
                      </span>
                    </div>
                    <div className="font-mono tabular-nums text-right shrink-0 ml-2">
                      <span className="font-bold text-[#090D1F] dark:text-[#F7F8FF]">
                        {formatPct(kpis.isExitOnlyFilter ? lvl.shareOfAllExits : lvl.attritionRate)}
                      </span>
                      <span className="text-[#4B5578] dark:text-[#9EA8CC] ml-1.5">
                        ({lvl.exits}/{kpis.isExitOnlyFilter ? totalExits : lvl.total})
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </ChartCard>

        <ChartCard
          accent="mint"
          title="4. Department Workforce Distribution"
          subtitle="Share of selected headcount across business functions (click slice to filter)"
          denominatorNote={`Department headcount / ${totalHeadcount.toLocaleString()} total selected employees`}
          takeaway={
            largestDept
              ? `${largestDeptLabel} represents the largest share at ${formatPct((largestDept.total / totalHeadcount) * 100)} (${largestDept.total} of ${totalHeadcount} selected).`
              : undefined
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-center">
            <div className="relative h-[230px]">
              <ResponsiveContainer width="100%" height={230}>
                <PieChart>
                  <Pie
                    data={deptStats}
                    dataKey="total"
                    nameKey="label"
                    cx="50%"
                    cy="50%"
                    innerRadius={58}
                    outerRadius={88}
                    paddingAngle={2.5}
                    stroke="none"
                    cursor="pointer"
                    onClick={(_data, idx) => {
                      const lbl = typeof idx === 'number' ? deptStats[idx]?.label : undefined;
                      if (lbl && onToggleFilter) onToggleFilter('department', lbl);
                    }}
                  >
                    {deptStats.map((entry, idx) => {
                      const dimmed =
                        filters?.department &&
                        filters.department !== 'All' &&
                        filters.department !== entry.label;
                      return (
                        <Cell
                          key={entry.label}
                          fill={PALETTE.series[idx % PALETTE.series.length]}
                          fillOpacity={dimmed ? 0.35 : 1}
                        />
                      );
                    })}
                  </Pie>
                  <Tooltip
                    content={
                      <FrostedChartTooltip
                        valueFormatter={(val) => {
                          const num = Number(val) || 0;
                          return `${num} (${((num / totalHeadcount) * 100).toFixed(1)}%)`;
                        }}
                      />
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono tabular-nums font-bold text-lg text-[#090D1F] dark:text-[#F7F8FF] leading-none">
                  {totalHeadcount.toLocaleString()}
                </span>
                <span className="text-[10px] text-[#4B5578] dark:text-[#9EA8CC] mt-1">
                  Staff
                </span>
              </div>
            </div>

            <div className="space-y-1.5">
              {deptStats.map((d, idx) => {
                const active = filters?.department === d.label;
                return (
                  <button
                    key={d.label}
                    type="button"
                    onClick={() => onToggleFilter?.('department', d.label)}
                    className={`w-full flex items-center justify-between text-xs rounded-lg px-2.5 py-1.5 border transition-colors cursor-pointer text-left ${
                      active
                        ? 'bg-[#9B5CFF]/15 border-[#21D4FD]/60'
                        : 'border-transparent border-b-slate-200/70 dark:border-b-[#9B5CFF]/12 hover:bg-slate-100/80 dark:hover:bg-white/5'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="w-2.5 h-2.5 rounded-xs shrink-0"
                        style={{ backgroundColor: PALETTE.series[idx % PALETTE.series.length] }}
                      />
                      <span className="font-medium text-[#090D1F] dark:text-[#F7F8FF] truncate">
                        {d.label}
                      </span>
                    </div>
                    <div className="font-mono tabular-nums text-right shrink-0 ml-2">
                      <span className="font-bold text-[#090D1F] dark:text-[#F7F8FF]">
                        {d.total}
                      </span>
                      <span className="text-[#4B5578] dark:text-[#9EA8CC] ml-1.5">
                        ({formatPct((d.total / totalHeadcount) * 100)})
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </ChartCard>
      </div>

      {/* Row 3: Monthly Exit Trends Line Chart */}
      <ChartCard
        accent="spectrum"
        title="5. Monthly Exit Trends (Voluntary vs Involuntary)"
        subtitle="Chronological tracking of employee departures by Exit_Date"
        denominatorNote="Monthly departure count across exited records with recorded Exit_Date"
        takeaway={
          peakMonth
            ? `Total ${totalExits} exits spanned ${monthlyTrends.length} month(s), peaking in ${peakMonthLabel} (${peakMonth.exits} exits${peakMonths.length > 1 ? ' each' : ''}).`
            : 'No dated exit events in the current selection.'
        }
      >
        {monthlyTrends.length > 0 ? (
          <ResponsiveContainer width="100%" height={290}>
            <LineChart data={monthlyTrends} margin={{ top: 14, right: 20, left: -8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} />
              <XAxis dataKey="monthLabel" tick={{ fill: axisTickColor, fontSize: 11 }} />
              <YAxis tick={{ fill: axisTickColor, fontSize: 11 }} allowDecimals={false} />
              <ReferenceLine
                y={avgMonthlyExits}
                stroke={refStroke}
                strokeDasharray="4 4"
                label={{
                  value: `Avg ${avgMonthlyExits.toFixed(1)}/mo`,
                  position: 'insideTopRight',
                  fill: axisTickColor,
                  fontSize: 10,
                }}
              />
              <Tooltip
                content={
                  <FrostedChartTooltip
                    valueFormatter={(val) => `${val} exits`}
                  />
                }
              />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Line
                type="monotone"
                dataKey="exits"
                name="Total Exits"
                stroke="#21D4FD"
                strokeWidth={3}
                dot={{ r: 3.5, fill: '#21D4FD', strokeWidth: 0 }}
                activeDot={{ r: 5.5, fill: '#21D4FD', stroke: '#090D1F', strokeWidth: 2 }}
              />
              <Line
                type="monotone"
                dataKey="voluntary"
                name="Voluntary Exits"
                stroke="#9B5CFF"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#9B5CFF', strokeWidth: 0 }}
              />
              <Line
                type="monotone"
                dataKey="involuntary"
                name="Involuntary Exits"
                stroke="#FF4FA3"
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={{ r: 3, fill: '#FF4FA3', strokeWidth: 0 }}
              />
            </LineChart>
          </ResponsiveContainer>
        ) : (
          <ChartEmptyState
            message="No dated exits available for the selected filters."
            actionLabel="Reset Filters"
            onAction={onResetFilters}
            heightClass="h-[270px]"
          />
        )}
      </ChartCard>

      {/* Row 4: Overtime vs Non-Overtime & Job Satisfaction vs Attrition */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard
          accent="amber"
          title={
            kpis.isExitOnlyFilter
              ? '6. Overtime vs Non-Overtime Exit Share'
              : '6. Overtime vs Non-Overtime Attrition'
          }
          subtitle={
            kpis.isExitOnlyFilter
              ? 'Distribution of selected exits between overtime and standard-hour cohorts (click bar to filter)'
              : 'Attrition rate comparison between overtime and standard-hour cohorts (click bar to filter)'
          }
          denominatorNote={
            kpis.isExitOnlyFilter
              ? `Cohort exits / ${totalExits} selected exits`
              : 'Cohort exits / Total employees in each overtime group'
          }
          takeaway={
            otYes && otNo
              ? kpis.isExitOnlyFilter
                ? `Overtime staff represent ${formatPct(otYes.shareOfAllExits)} of exits (${otYes.exits}/${totalExits}) vs ${formatPct(otNo.shareOfAllExits)} without overtime (${otNo.exits}/${totalExits}).`
                : `Overtime staff show ${formatPct(otYes.attritionRate)} attrition (${otYes.exits}/${otYes.total}) vs ${formatPct(otNo.attritionRate)} without overtime (${otNo.exits}/${otNo.total}).`
              : undefined
          }
          action={
            filters?.overtime && filters.overtime !== 'All' && onToggleFilter ? (
              <button
                type="button"
                onClick={() => onToggleFilter('overtime', filters.overtime)}
                className="text-[11px] font-semibold text-[#6B2ED6] dark:text-[#21D4FD] hover:underline cursor-pointer whitespace-nowrap"
              >
                Clear: Overtime {filters.overtime}
              </button>
            ) : undefined
          }
        >
          <ResponsiveContainer width="100%" height={270}>
            <BarChart data={overtimeStats} margin={{ top: 20, right: 20, left: -8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis dataKey="label" tick={{ fill: axisTickColor, fontSize: 11 }} />
              <YAxis tick={{ fill: axisTickColor, fontSize: 11 }} unit="%" />
              {!kpis.isExitOnlyFilter && kpis.exits > 0 && (
                <ReferenceLine
                  y={kpis.attritionRate}
                  stroke={refStroke}
                  strokeDasharray="4 4"
                  label={{
                    value: `Avg ${kpis.attritionRate.toFixed(1)}%`,
                    position: 'insideTopRight',
                    fill: axisTickColor,
                    fontSize: 10,
                  }}
                />
              )}
              <Tooltip
                cursor={{ fill: 'rgba(255,79,163,0.08)' }}
                content={
                  <FrostedChartTooltip
                    valueFormatter={(val, item) =>
                      kpis.isExitOnlyFilter
                        ? `${Number(val).toFixed(1)}% (${item.exits ?? 0}/${totalExits} exits)`
                        : `${Number(val).toFixed(1)}% (${item.exits ?? 0}/${item.total ?? 0})`
                    }
                  />
                }
              />
              <Bar
                dataKey={metricKey}
                name={metricLabel}
                radius={[10, 10, 0, 0]}
                maxBarSize={96}
                cursor="pointer"
                onClick={(_data, idx) => {
                  const lbl = typeof idx === 'number' ? overtimeStats[idx]?.label : undefined;
                  const val =
                    lbl === 'Overtime (Yes)'
                      ? 'Yes'
                      : lbl === 'No Overtime (No)'
                      ? 'No'
                      : '';
                  if (val && onToggleFilter) onToggleFilter('overtime', val);
                }}
              >
                {overtimeStats.map((entry, idx) => {
                  const val =
                    entry.label === 'Overtime (Yes)'
                      ? 'Yes'
                      : entry.label === 'No Overtime (No)'
                      ? 'No'
                      : '';
                  const dimmed =
                    filters?.overtime &&
                    filters.overtime !== 'All' &&
                    filters.overtime !== val;
                  return (
                    <Cell
                      key={entry.label}
                      fill={idx === 0 ? '#FF4FA3' : '#42E6A4'}
                      fillOpacity={dimmed ? 0.35 : 1}
                    />
                  );
                })}
                <LabelList
                  dataKey={metricKey}
                  position="top"
                  fill={axisTickColor}
                  formatter={(v: unknown) => {
                    const n = Number(v);
                    return v !== null && v !== undefined && Number.isFinite(n) ? `${n.toFixed(1)}%` : '';
                  }}
                  style={{ fill: axisTickColor, fontSize: 11, fontFamily: 'var(--font-mono)', fontWeight: 700 }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        <ChartCard
          accent="cyan"
          title={
            kpis.isExitOnlyFilter
              ? '7. Job Satisfaction Score vs Exit Share'
              : '7. Job Satisfaction Score vs Attrition'
          }
          subtitle={
            kpis.isExitOnlyFilter
              ? 'Share of selected exits across satisfaction ratings (1 = Lowest, 5 = Highest)'
              : 'Attrition rate across employee satisfaction ratings (1 = Lowest, 5 = Highest)'
          }
          denominatorNote={
            kpis.isExitOnlyFilter
              ? `Exits in rating band / ${totalExits} selected exits`
              : 'Exits in rating band / Total employees in rating band'
          }
          takeaway={
            peakSat && lowestSat
              ? kpis.isExitOnlyFilter
                ? `${peakSatLabel} represents the largest exit share at ${formatPct(peakSat.shareOfAllExits)} (${peakSat.exits}/${totalExits} exits).`
                : `Attrition peaks at ${peakSatLabel} (${formatPct(peakSat.attritionRate)}, ${peakSat.exits}/${peakSat.total}) and is lowest at ${lowestSat.label} (${formatPct(lowestSat.attritionRate)}). Low satisfaction (1–2) averages ${formatPct(satLowRate)} vs ${formatPct(satModHighRate)} for scores 3–5.`
              : undefined
          }
        >
          <ResponsiveContainer width="100%" height={270}>
            <BarChart data={satisfactionStats} margin={{ top: 20, right: 20, left: -8, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
              <XAxis dataKey="label" tick={{ fill: axisTickColor, fontSize: 11 }} />
              <YAxis tick={{ fill: axisTickColor, fontSize: 11 }} unit="%" />
              {!kpis.isExitOnlyFilter && kpis.exits > 0 && (
                <ReferenceLine
                  y={kpis.attritionRate}
                  stroke={refStroke}
                  strokeDasharray="4 4"
                  label={{
                    value: `Avg ${kpis.attritionRate.toFixed(1)}%`,
                    position: 'insideTopRight',
                    fill: axisTickColor,
                    fontSize: 10,
                  }}
                />
              )}
              <Tooltip
                cursor={{ fill: 'rgba(33,212,253,0.08)' }}
                content={
                  <FrostedChartTooltip
                    valueFormatter={(val, item) =>
                      kpis.isExitOnlyFilter
                        ? `${Number(val).toFixed(1)}% (${item.exits ?? 0}/${totalExits} exits)`
                        : `${Number(val).toFixed(1)}% (${item.exits ?? 0}/${item.total ?? 0})`
                    }
                  />
                }
              />
              <Bar dataKey={metricKey} name={metricLabel} radius={[10, 10, 0, 0]} maxBarSize={56}>
                {satisfactionStats.map((entry, idx) => (
                  <Cell
                    key={entry.label}
                    fill={
                      idx === 0
                        ? '#FF4FA3'
                        : idx === 1
                        ? '#FFB84D'
                        : idx === 2
                        ? '#9B5CFF'
                        : idx === 3
                        ? '#21D4FD'
                        : '#42E6A4'
                    }
                  />
                ))}
                <LabelList
                  dataKey={metricKey}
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
        </ChartCard>
      </div>
    </div>
  );
}
