import { useState } from 'react';
import {
  ArrowRight,
  Award,
  Clock,
  Download,
  FileSpreadsheet,
  FileText,
  Filter,
  RotateCcw,
  Scale,
  Smile,
  Sparkles,
  TrendingUp,
  UserMinus,
  Users,
  X,
} from 'lucide-react';
import {
  Area,
  AreaChart,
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
import {
  EmployeeRecord,
  FilterState,
  KPIMetrics,
  PageId,
  StoryAnalysis,
} from '../types/hr';
import {
  formatNum,
  formatPct,
  formatTiedLabels,
  getMonthlyExitTrends,
  getTiedLeaders,
  groupAttritionBy,
} from '../utils/analytics';
import { AnimatedCounter } from '../components/AnimatedCounter';
import {
  ChartCard,
  ChartEmptyState,
  EmptyState,
  FrostedChartTooltip,
  PALETTE,
} from '../components/ChartCard';

interface OverviewPageProps {
  records: EmployeeRecord[];
  kpis: KPIMetrics;
  story: StoryAnalysis;
  filters?: FilterState;
  workModes?: string[];
  activeFilterCount?: number;
  showWelcomeBanner: boolean;
  onDismissWelcome: () => void;
  onNavigate: (page: PageId) => void;
  onToggleFilter?: (key: keyof FilterState, value: string) => void;
  onResetFilters: () => void;
  onExportCSV: () => void;
  onExportExcel: () => void;
  onDownloadStory: () => void;
  onExportPDF: () => void;
  theme: 'dark' | 'light';
}

type DeptChartMode = 'rate' | 'volume';
type TrendMode = 'multi' | 'total';
type RingDimension = 'level' | 'location' | 'mode' | 'overtime';
type DriverMode = 'reasons' | 'satisfaction' | 'overtime';

const VIBRANT_GRADIENTS = [
  { id: 'ovGrad0', start: '#21D4FD', end: '#5B8DEF' },
  { id: 'ovGrad1', start: '#9B5CFF', end: '#D946EF' },
  { id: 'ovGrad2', start: '#FF4FA3', end: '#FFB84D' },
  { id: 'ovGrad3', start: '#42E6A4', end: '#21D4FD' },
  { id: 'ovGrad4', start: '#FFB84D', end: '#FF4FA3' },
  { id: 'ovGrad5', start: '#38BDF8', end: '#9B5CFF' },
  { id: 'ovGrad6', start: '#F472B6', end: '#9B5CFF' },
];

export function OverviewPage({
  records,
  kpis,
  story,
  filters,
  workModes = ['Remote', 'Hybrid', 'On-site'],
  activeFilterCount = 0,
  showWelcomeBanner,
  onDismissWelcome,
  onNavigate,
  onToggleFilter,
  onResetFilters,
  onExportCSV,
  onExportExcel,
  onDownloadStory,
  onExportPDF,
  theme,
}: OverviewPageProps) {
  const [deptMode, setDeptMode] = useState<DeptChartMode>('rate');
  const [trendMode, setTrendMode] = useState<TrendMode>('multi');
  const [ringDim, setRingDim] = useState<RingDimension>('level');
  const [driverMode, setDriverMode] = useState<DriverMode>('reasons');

  if (records.length === 0) {
    return <EmptyState onResetFilters={onResetFilters} />;
  }

  const deptStatsRaw = groupAttritionBy(records, (r) => r.Department).map((d) => ({
    ...d,
    active: Math.max(0, d.total - d.exits),
  }));
  const deptStats = kpis.isExitOnlyFilter
    ? [...deptStatsRaw].sort((a, b) => b.exits - a.exits || a.label.localeCompare(b.label))
    : deptStatsRaw;

  const monthlyTrends = getMonthlyExitTrends(records);

  const topDeptLeaders = getTiedLeaders(deptStats, (d) =>
    kpis.isExitOnlyFilter ? d.exits : d.attritionRate
  );
  const topDept = topDeptLeaders[0];
  const topDeptLabel = formatTiedLabels(topDeptLeaders.map((d) => d.label));

  const peakMonths = getTiedLeaders(monthlyTrends, (m) => m.exits);
  const peakMonth = peakMonths[0];
  const peakMonthLabel = formatTiedLabels(peakMonths.map((m) => m.monthLabel));

  const levelStats = groupAttritionBy(records, (r) => r.Job_Level, [
    'L1 Entry',
    'L2 Executive',
    'L3 Manager',
    'L4 Senior Manager',
  ]);
  const locationStats = groupAttritionBy(records, (r) => r.Location);
  const modeStats = groupAttritionBy(records, (r) => r.Work_Mode);
  const overtimeStats = groupAttritionBy(
    records,
    (r) =>
      r.Overtime === 'Yes'
        ? 'Overtime (Yes)'
        : r.Overtime === 'No'
        ? 'No Overtime (No)'
        : 'Not Recorded',
    ['Overtime (Yes)', 'No Overtime (No)']
  );

  const leavers = records.filter((r) => r.Attrition === 'Yes');
  const exitReasons = groupAttritionBy(leavers, (r) =>
    r.Exit_Reason ? r.Exit_Reason : 'Not Recorded (Missing)'
  )
    .sort((a, b) => b.exits - a.exits || a.label.localeCompare(b.label))
    .slice(0, 7);
  const recordedExitReasons = exitReasons.filter(
    (r) => r.label !== 'Not Recorded (Missing)'
  );
  const topReasons = getTiedLeaders(
    recordedExitReasons.length > 0 ? recordedExitReasons : exitReasons,
    (r) => r.exits
  );
  const topReason = topReasons[0];
  const topReasonLabel = formatTiedLabels(topReasons.map((r) => r.label));

  const satisfactionStats = groupAttritionBy(
    records,
    (r) => (r.Job_Satisfaction !== null ? `Score ${r.Job_Satisfaction}` : 'Not Recorded'),
    ['Score 1', 'Score 2', 'Score 3', 'Score 4', 'Score 5']
  );
  const validSat = satisfactionStats.filter((s) => s.label !== 'Not Recorded');
  const peakSatLeaders = getTiedLeaders(validSat, (s) =>
    kpis.isExitOnlyFilter ? s.exits : s.attritionRate
  );
  const peakSat = peakSatLeaders[0];
  const peakSatLabel = formatTiedLabels(peakSatLeaders.map((s) => s.label));

  const otYes = overtimeStats.find((s) => s.label === 'Overtime (Yes)');
  const otNo = overtimeStats.find((s) => s.label === 'No Overtime (No)');

  // Ring Chart config by active dimension tab
  const ringConfig: {
    data: typeof levelStats;
    filterKey: keyof FilterState;
    label: string;
    mapFilterValue: (lbl: string) => string;
  } =
    ringDim === 'level'
      ? {
          data: levelStats,
          filterKey: 'jobLevel',
          label: 'Job Level',
          mapFilterValue: (lbl) => lbl,
        }
      : ringDim === 'location'
      ? {
          data: locationStats,
          filterKey: 'location',
          label: 'Location',
          mapFilterValue: (lbl) => lbl,
        }
      : ringDim === 'mode'
      ? {
          data: modeStats,
          filterKey: 'workMode',
          label: 'Work Mode',
          mapFilterValue: (lbl) => lbl,
        }
      : {
          data: overtimeStats,
          filterKey: 'overtime',
          label: 'Overtime',
          mapFilterValue: (lbl) =>
            lbl === 'Overtime (Yes)' ? 'Yes' : lbl === 'No Overtime (No)' ? 'No' : lbl,
        };

  const ringLeaders = getTiedLeaders(ringConfig.data, (d) =>
    kpis.isExitOnlyFilter ? d.exits : d.attritionRate
  );
  const topRing = ringLeaders[0];
  const topRingLabel = formatTiedLabels(ringLeaders.map((d) => d.label));
  const activeRingFilterVal = filters?.[ringConfig.filterKey] ?? 'All';
  const maxRingMetric = Math.max(
    1,
    ...ringConfig.data.map((d) => (kpis.isExitOnlyFilter ? d.shareOfAllExits : d.attritionRate))
  );

  const dimensionalRate =
    kpis.dimensionalHeadcount > 0
      ? (kpis.exits / kpis.dimensionalHeadcount) * 100
      : 0;

  const axisTickColor = theme === 'dark' ? '#B4BEE0' : '#4B5578';
  const gridStroke = theme === 'dark' ? 'rgba(155,92,255,0.16)' : 'rgba(21,26,53,0.08)';
  const refStroke = theme === 'dark' ? 'rgba(255,184,77,0.75)' : 'rgba(217,119,6,0.72)';

  const activeShare = kpis.headcount > 0 ? (kpis.activeCount / kpis.headcount) * 100 : 0;
  const exitedShare = kpis.headcount > 0 ? (kpis.exits / kpis.headcount) * 100 : 0;
  const volShare = kpis.voluntaryShareOfExits;
  const involShare = kpis.exits > 0 ? (kpis.involuntaryExits / kpis.exits) * 100 : 0;
  const avgMonthlyExits =
    monthlyTrends.length > 0
      ? monthlyTrends.reduce((sum, p) => sum + p.exits, 0) / monthlyTrends.length
      : 0;

  // Radial ring math for Attrition Rate KPI Gauge
  const gaugeRadius = 22;
  const gaugeCirc = 2 * Math.PI * gaugeRadius;
  const gaugeFillPct = Math.min(100, Math.max(0, kpis.attritionRate));
  const gaugeOffset = gaugeCirc - (gaugeFillPct / 100) * gaugeCirc;

  // Tenure comparison widths
  const maxTenure = Math.max(
    kpis.avgTenureLeavers ?? 0,
    kpis.avgTenureActive ?? 0,
    1
  );
  const leaverTenurePct =
    kpis.avgTenureLeavers !== null
      ? Math.min(100, (kpis.avgTenureLeavers / maxTenure) * 100)
      : 0;
  const activeTenurePct =
    kpis.avgTenureActive !== null
      ? Math.min(100, (kpis.avgTenureActive / maxTenure) * 100)
      : 0;

  return (
    <div className="space-y-7">
      {/* Dismissible Executive Welcome Banner */}
      {showWelcomeBanner && (
        <div className="glass-panel neon-border-card relative overflow-hidden rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 bg-gradient-to-r from-[#9B5CFF]/22 via-[#21D4FD]/16 to-[#FF4FA3]/14">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#9B5CFF] via-[#21D4FD] via-[#FF4FA3] to-[#42E6A4]"
          />
          <div className="space-y-1 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#6B2ED6] dark:text-[#21D4FD]">
              <Sparkles className="w-3.5 h-3.5 text-[#FF4FA3]" />
              <span>AttritionLens Executive Workspace</span>
            </div>
            <p className="text-sm text-[#090D1F] dark:text-[#F7F8FF]/95 leading-relaxed">
              Click any chart bar, donut slice, or quick cohort slice below to filter the entire workspace live. Open{' '}
              <strong>AI Story Desk</strong> for the full Context–Insight–Action narrative.
            </p>
          </div>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => onNavigate('story-desk')}
              className="neon-cta-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#090D1F] cursor-pointer whitespace-nowrap"
            >
              <span>Open Story Desk</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={onDismissWelcome}
              aria-label="Dismiss welcome banner"
              className="p-2 rounded-xl text-[#4B5578] dark:text-[#9EA8CC] hover:bg-black/5 dark:hover:bg-white/10 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Hero Headline & Quick Export Strip */}
      <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-5">
        <div className="space-y-2 max-w-2xl">
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight text-[#090D1F] dark:text-[#F7F8FF] text-balance leading-[1.12]">
            Your Workforce.{' '}
            <span className="bg-gradient-to-r from-[#9B5CFF] via-[#21D4FD] via-[#FF4FA3] to-[#42E6A4] bg-clip-text text-transparent">
              Your Insights.
            </span>{' '}
            Your Next Move.
          </h2>
          <p className="text-sm sm:text-[15px] text-[#4B5578] dark:text-[#9EA8CC]">
            Decode workforce trends, discover why talent leaves, and drive smarter retention decisions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onExportCSV}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-[#21D4FD]/40 bg-white/95 dark:bg-[#151A35]/90 text-[#090D1F] dark:text-[#F7F8FF] hover:border-[#21D4FD] transition-colors cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#21D4FD]" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={onExportExcel}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-[#42E6A4]/40 bg-white/95 dark:bg-[#151A35]/90 text-[#090D1F] dark:text-[#F7F8FF] hover:border-[#42E6A4] transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5 text-[#059669] dark:text-[#42E6A4]" />
            <span>Export Summary</span>
          </button>
          <button
            type="button"
            onClick={onDownloadStory}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-[#9B5CFF]/45 bg-white/95 dark:bg-[#151A35]/90 text-[#090D1F] dark:text-[#F7F8FF] hover:border-[#9B5CFF] transition-colors cursor-pointer whitespace-nowrap"
          >
            <FileText className="w-3.5 h-3.5 text-[#7C3AED] dark:text-[#9B5CFF]" />
            <span>Download Story</span>
          </button>
          <button
            type="button"
            onClick={onExportPDF}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-[#9B5CFF] via-[#FF4FA3] to-[#FFB84D] text-white shadow-[0_8px_22px_-6px_rgba(255,79,163,0.5)] hover:brightness-105 transition-all cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>PDF Report</span>
          </button>
        </div>
      </div>

      {/* Interactive Quick Cohort Slice Bar */}
      {onToggleFilter && (
        <div className="glass-panel neon-border-card relative overflow-hidden rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-[#21D4FD] via-[#9B5CFF] to-[#FF4FA3]"
          />
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#4B5578] dark:text-[#9EA8CC] mr-1.5">
              <Filter className="w-3.5 h-3.5 text-[#6B2ED6] dark:text-[#21D4FD]" />
              <span>Quick Slice:</span>
            </span>

            <button
              type="button"
              onClick={onResetFilters}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                activeFilterCount === 0
                  ? 'bg-gradient-to-r from-[#9B5CFF] to-[#21D4FD] text-[#090D1F] shadow-xs'
                  : 'text-[#4B5578] dark:text-[#9EA8CC] hover:text-[#090D1F] dark:hover:text-[#F7F8FF] hover:bg-slate-100 dark:hover:bg-white/5'
              }`}
            >
              All Workforce
            </button>

            <button
              type="button"
              onClick={() => onToggleFilter('overtime', 'Yes')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                filters?.overtime === 'Yes'
                  ? 'bg-gradient-to-r from-[#FF4FA3] to-[#FFB84D] text-[#090D1F] shadow-xs'
                  : 'text-[#4B5578] dark:text-[#9EA8CC] hover:text-[#090D1F] dark:hover:text-[#F7F8FF] hover:bg-slate-100 dark:hover:bg-white/5'
              }`}
            >
              Overtime: Yes
            </button>

            <button
              type="button"
              onClick={() => onToggleFilter('overtime', 'No')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                filters?.overtime === 'No'
                  ? 'bg-gradient-to-r from-[#42E6A4] to-[#21D4FD] text-[#090D1F] shadow-xs'
                  : 'text-[#4B5578] dark:text-[#9EA8CC] hover:text-[#090D1F] dark:hover:text-[#F7F8FF] hover:bg-slate-100 dark:hover:bg-white/5'
              }`}
            >
              Overtime: No
            </button>

            <button
              type="button"
              onClick={() => onToggleFilter('exitType', 'Voluntary')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                filters?.exitType === 'Voluntary'
                  ? 'bg-gradient-to-r from-[#9B5CFF] to-[#FF4FA3] text-white shadow-xs'
                  : 'text-[#4B5578] dark:text-[#9EA8CC] hover:text-[#090D1F] dark:hover:text-[#F7F8FF] hover:bg-slate-100 dark:hover:bg-white/5'
              }`}
            >
              Voluntary Exits
            </button>

            {workModes.map((mode, idx) => (
              <button
                key={mode}
                type="button"
                onClick={() => onToggleFilter('workMode', mode)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer whitespace-nowrap ${
                  filters?.workMode === mode
                    ? idx === 0
                      ? 'bg-gradient-to-r from-[#21D4FD] to-[#42E6A4] text-[#090D1F] shadow-xs'
                      : idx === 1
                      ? 'bg-gradient-to-r from-[#FFB84D] to-[#FF4FA3] text-[#090D1F] shadow-xs'
                      : 'bg-gradient-to-r from-[#9B5CFF] to-[#21D4FD] text-[#090D1F] shadow-xs'
                    : 'text-[#4B5578] dark:text-[#9EA8CC] hover:text-[#090D1F] dark:hover:text-[#F7F8FF] hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>

          {activeFilterCount > 0 && (
            <button
              type="button"
              onClick={onResetFilters}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#DB2777] dark:text-[#FF4FA3] hover:underline cursor-pointer shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset ({activeFilterCount})</span>
            </button>
          )}
        </div>
      )}

      {/* 4 Primary KPI Cards with Vibrant Gradient Washes & Embedded Visuals */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {/* Card 1: Total Headcount */}
        <div className="glass-panel neon-border-card kpi-card-lift relative overflow-hidden rounded-2xl p-6 space-y-4 bg-gradient-to-br from-[#21D4FD]/10 via-transparent to-[#42E6A4]/10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#21D4FD] via-[#38BDF8] to-[#42E6A4]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-8 w-32 h-32 rounded-full bg-[#21D4FD]/22 blur-2xl"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4B5578] dark:text-[#9EA8CC]">
              Total Headcount
            </span>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#21D4FD]/30 to-[#42E6A4]/25 border border-[#21D4FD]/45 flex items-center justify-center shadow-[0_0_16px_-4px_rgba(33,212,253,0.4)]">
              <Users className="w-4 h-4 text-[#0284C7] dark:text-[#21D4FD]" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[#0284C7] dark:text-[#21D4FD]">
            <AnimatedCounter value={kpis.headcount} />
          </div>
          <div className="space-y-2">
            <div className="h-2.5 w-full rounded-full bg-slate-200 dark:bg-[#090D1F] overflow-hidden flex">
              <div
                className="h-full bg-gradient-to-r from-[#21D4FD] to-[#42E6A4] transition-all duration-500"
                style={{ width: `${activeShare}%` }}
                title={`Active: ${kpis.activeCount}`}
              />
              <div
                className="h-full bg-gradient-to-r from-[#FF4FA3] to-[#FFB84D] transition-all duration-500"
                style={{ width: `${exitedShare}%` }}
                title={`Exited: ${kpis.exits}`}
              />
            </div>
            <div className="flex items-center justify-between text-[11px] font-mono tabular-nums">
              <span className="text-[#059669] dark:text-[#42E6A4] font-semibold">
                Active {kpis.activeCount.toLocaleString()} ({formatPct(activeShare)})
              </span>
              <span className="text-[#DB2777] dark:text-[#FF4FA3] font-semibold">
                Exited {kpis.exits}
              </span>
            </div>
          </div>
        </div>

        {/* Card 2: Total Employee Exits + Live Sparkline */}
        <div className="glass-panel neon-border-card kpi-card-lift relative overflow-hidden rounded-2xl p-6 space-y-3 bg-gradient-to-br from-[#FF4FA3]/10 via-transparent to-[#FFB84D]/10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#FF4FA3] via-[#FB7185] to-[#FFB84D]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-8 w-32 h-32 rounded-full bg-[#FF4FA3]/22 blur-2xl"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4B5578] dark:text-[#9EA8CC]">
              Total Employee Exits
            </span>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#FF4FA3]/30 to-[#FFB84D]/25 border border-[#FF4FA3]/45 flex items-center justify-center shadow-[0_0_16px_-4px_rgba(255,79,163,0.4)]">
              <UserMinus className="w-4 h-4 text-[#DB2777] dark:text-[#FF4FA3]" />
            </div>
          </div>

          <div className="flex items-end justify-between gap-3">
            <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[#DB2777] dark:text-[#FF4FA3]">
              <AnimatedCounter value={kpis.exits} />
            </div>
            {monthlyTrends.length > 1 && (
              <div className="w-[112px] h-[44px] shrink-0" aria-hidden="true">
                <AreaChart width={112} height={44} data={monthlyTrends} margin={{ top: 2, right: 2, left: 2, bottom: 2 }}>
                  <defs>
                    <linearGradient id="kpiSparkPink" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#FF4FA3" stopOpacity={0.62} />
                      <stop offset="100%" stopColor="#FFB84D" stopOpacity={0.04} />
                    </linearGradient>
                  </defs>
                  <Area
                    type="monotone"
                    dataKey="exits"
                    stroke="#FF4FA3"
                    strokeWidth={2.2}
                    fill="url(#kpiSparkPink)"
                    isAnimationActive={false}
                  />
                </AreaChart>
              </div>
            )}
          </div>

          <div className="space-y-1.5">
            <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-[#090D1F] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FF4FA3] via-[#9B5CFF] to-[#FFB84D] transition-all duration-500"
                style={{ width: `${volShare}%` }}
              />
            </div>
            <p className="text-[11px] text-[#4B5578] dark:text-[#9EA8CC] font-mono tabular-nums">
              Voluntary: <span className="font-bold text-[#090D1F] dark:text-[#F7F8FF]">{kpis.voluntaryExits}</span> · Involuntary: <span className="font-bold text-[#090D1F] dark:text-[#F7F8FF]">{kpis.involuntaryExits}</span>
            </p>
          </div>
        </div>

        {/* Card 3: Overall Attrition Rate + Radial Ring Gauge */}
        <div className="glass-panel neon-border-card kpi-card-lift relative overflow-hidden rounded-2xl p-6 space-y-3 bg-gradient-to-br from-[#9B5CFF]/12 via-transparent to-[#21D4FD]/10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#9B5CFF] via-[#21D4FD] to-[#FF4FA3]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-8 w-32 h-32 rounded-full bg-[#9B5CFF]/24 blur-2xl"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4B5578] dark:text-[#9EA8CC]">
              {kpis.isExitOnlyFilter ? 'Selection Exit Share' : 'Overall Attrition Rate'}
            </span>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#9B5CFF]/30 to-[#21D4FD]/25 border border-[#9B5CFF]/45 flex items-center justify-center shadow-[0_0_16px_-4px_rgba(155,92,255,0.4)]">
              <TrendingUp className="w-4 h-4 text-[#7C3AED] dark:text-[#9B5CFF]" />
            </div>
          </div>

          <div className="flex items-center justify-between gap-3">
            <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[#7C3AED] dark:text-[#9B5CFF]">
              <AnimatedCounter value={kpis.attritionRate} decimals={1} suffix="%" />
            </div>
            <svg width="54" height="54" viewBox="0 0 54 54" className="shrink-0 -rotate-90" aria-hidden="true">
              <defs>
                <linearGradient id="kpiGaugeGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#9B5CFF" />
                  <stop offset="50%" stopColor="#21D4FD" />
                  <stop offset="100%" stopColor="#FF4FA3" />
                </linearGradient>
              </defs>
              <circle
                cx="27"
                cy="27"
                r={gaugeRadius}
                fill="none"
                stroke={theme === 'dark' ? 'rgba(155,92,255,0.18)' : 'rgba(21,26,53,0.1)'}
                strokeWidth="5"
              />
              <circle
                cx="27"
                cy="27"
                r={gaugeRadius}
                fill="none"
                stroke="url(#kpiGaugeGrad)"
                strokeWidth="5"
                strokeLinecap="round"
                strokeDasharray={gaugeCirc}
                strokeDashoffset={gaugeOffset}
                className="transition-all duration-500"
              />
            </svg>
          </div>

          <p className="text-[11px] font-mono tabular-nums text-[#4B5578] dark:text-[#9EA8CC]">
            {kpis.exits} exits / {kpis.headcount} selected
            {kpis.isExitOnlyFilter
              ? ` (${formatPct(dimensionalRate)} of ${kpis.dimensionalHeadcount})`
              : ''}
          </p>
        </div>

        {/* Card 4: Avg Tenure of Leavers + Comparative Bars */}
        <div className="glass-panel neon-border-card kpi-card-lift relative overflow-hidden rounded-2xl p-6 space-y-3.5 bg-gradient-to-br from-[#42E6A4]/10 via-transparent to-[#FFB84D]/10">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 right-0 h-[3px] bg-gradient-to-r from-[#42E6A4] via-[#21D4FD] to-[#FFB84D]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-8 -top-8 w-32 h-32 rounded-full bg-[#42E6A4]/22 blur-2xl"
          />
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-[#4B5578] dark:text-[#9EA8CC]">
              Avg Tenure of Leavers
            </span>
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#42E6A4]/30 to-[#21D4FD]/25 border border-[#42E6A4]/45 flex items-center justify-center shadow-[0_0_16px_-4px_rgba(66,230,164,0.4)]">
              <Clock className="w-4 h-4 text-[#059669] dark:text-[#42E6A4]" />
            </div>
          </div>
          <div className="text-3xl sm:text-4xl font-bold tracking-tight text-[#059669] dark:text-[#42E6A4]">
            {kpis.avgTenureLeavers !== null ? (
              <AnimatedCounter value={kpis.avgTenureLeavers} decimals={2} suffix=" yrs" />
            ) : (
              <span className="font-mono">N/A</span>
            )}
          </div>
          <div className="space-y-1.5 text-[11px] font-mono tabular-nums">
            <div className="flex items-center gap-2">
              <span className="w-12 text-[#DB2777] dark:text-[#FF4FA3] shrink-0">Leaver</span>
              <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-[#090D1F] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#FF4FA3] to-[#FFB84D] transition-all duration-500"
                  style={{ width: `${leaverTenurePct}%` }}
                />
              </div>
              <span className="text-[#090D1F] dark:text-[#F7F8FF]">{formatNum(kpis.avgTenureLeavers)}y</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-12 text-[#059669] dark:text-[#42E6A4] shrink-0">Active</span>
              <div className="flex-1 h-1.5 rounded-full bg-slate-200 dark:bg-[#090D1F] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#42E6A4] to-[#21D4FD] transition-all duration-500"
                  style={{ width: `${activeTenurePct}%` }}
                />
              </div>
              <span className="text-[#090D1F] dark:text-[#F7F8FF]">{formatNum(kpis.avgTenureActive)}y</span>
            </div>
          </div>
        </div>
      </div>

      {/* 5 Vibrant Secondary Executive Indicators */}
      <div className="glass-panel neon-border-card relative overflow-hidden rounded-2xl p-6">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#9B5CFF] via-[#FF4FA3] via-[#FFB84D] to-[#42E6A4]"
        />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5 sm:divide-x divide-slate-200/80 dark:divide-[#9B5CFF]/15">
          <div className="sm:pr-4 space-y-1.5">
            <div className="text-xs font-medium text-[#4B5578] dark:text-[#9EA8CC]">Voluntary Exits</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-[#7C3AED] dark:text-[#9B5CFF]">
              {kpis.voluntaryExits.toLocaleString()}
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#090D1F] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#9B5CFF] to-[#21D4FD]"
                style={{ width: `${Math.min(100, volShare)}%` }}
              />
            </div>
            <div className="text-[11px] font-mono text-[#6B2ED6] dark:text-[#21D4FD]">
              {formatPct(volShare)} of {kpis.exits} exits
            </div>
          </div>

          <div className="pt-2 sm:pt-0 sm:px-4 space-y-1.5">
            <div className="text-xs font-medium text-[#4B5578] dark:text-[#9EA8CC]">Involuntary Exits</div>
            <div className="text-2xl font-bold font-mono tabular-nums text-[#DB2777] dark:text-[#FF4FA3]">
              {kpis.involuntaryExits.toLocaleString()}
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#090D1F] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FF4FA3] to-[#FFB84D]"
                style={{ width: `${Math.min(100, involShare)}%` }}
              />
            </div>
            <div className="text-[11px] font-mono text-[#4B5578] dark:text-[#9EA8CC]">
              {formatPct(involShare)} of {kpis.exits} exits
            </div>
          </div>

          <div className="pt-2 sm:pt-0 sm:px-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#4B5578] dark:text-[#9EA8CC]">
              <Award className="w-3.5 h-3.5 text-[#D97706] dark:text-[#FFB84D]" />
              <span>High-Performer Exits</span>
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-[#D97706] dark:text-[#FFB84D]">
              {kpis.highPerformerExits.toLocaleString()}
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#090D1F] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#FFB84D] to-[#FF4FA3]"
                style={{ width: `${Math.min(100, kpis.highPerformerAttritionRate)}%` }}
              />
            </div>
            <div className="text-[11px] font-mono text-[#DB2777] dark:text-[#FF4FA3]">
              {formatPct(kpis.highPerformerAttritionRate)} of {kpis.highPerformerTotal} rated 4–5
            </div>
          </div>

          <div className="pt-2 sm:pt-0 sm:px-4 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#4B5578] dark:text-[#9EA8CC]">
              <Smile className="w-3.5 h-3.5 text-[#0284C7] dark:text-[#21D4FD]" />
              <span>Avg Job Satisfaction</span>
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-[#0284C7] dark:text-[#21D4FD]">
              {formatNum(kpis.avgJobSatisfactionAll)} <span className="text-xs font-normal text-[#4B5578] dark:text-[#9EA8CC]">/ 5</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#090D1F] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#21D4FD] to-[#9B5CFF]"
                style={{ width: `${Math.min(100, ((kpis.avgJobSatisfactionAll ?? 0) / 5) * 100)}%` }}
              />
            </div>
            <div className="text-[11px] font-mono text-[#4B5578] dark:text-[#9EA8CC]">
              Leavers avg: {formatNum(kpis.avgJobSatisfactionLeavers)} / 5
            </div>
          </div>

          <div className="pt-2 sm:pt-0 sm:pl-4 col-span-2 sm:col-span-1 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-medium text-[#4B5578] dark:text-[#9EA8CC]">
              <Scale className="w-3.5 h-3.5 text-[#059669] dark:text-[#42E6A4]" />
              <span>Avg Work-Life Balance</span>
            </div>
            <div className="text-2xl font-bold font-mono tabular-nums text-[#059669] dark:text-[#42E6A4]">
              {formatNum(kpis.avgWorkLifeBalanceAll)} <span className="text-xs font-normal text-[#4B5578] dark:text-[#9EA8CC]">/ 5</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#090D1F] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#42E6A4] to-[#21D4FD]"
                style={{ width: `${Math.min(100, ((kpis.avgWorkLifeBalanceAll ?? 0) / 5) * 100)}%` }}
              />
            </div>
            <div className="text-[11px] font-mono text-[#4B5578] dark:text-[#9EA8CC]">
              Leavers avg: {formatNum(kpis.avgWorkLifeBalanceLeavers)} / 5
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Overview Charts Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div>
          <h3 className="font-display font-bold text-lg sm:text-xl text-[#090D1F] dark:text-[#F7F8FF]">
            Interactive Workforce Pulse
          </h3>
          <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC]">
            Switch views inside any chart or click bars and donut slices to cross-filter every metric live.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('analytics')}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6B2ED6] dark:text-[#21D4FD] hover:underline cursor-pointer"
        >
          <span>Open Full 7-Chart Analytics</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Row 1 of Showcase Charts: Department Pulse (vivid gradient bars) + Monthly Exit Trajectory (retained as-is) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <ChartCard
          className="lg:col-span-6"
          accent="cyan"
          title={
            deptMode === 'volume'
              ? 'Department Headcount: Active vs Exits'
              : kpis.isExitOnlyFilter
              ? 'Share of Exits by Department'
              : 'Attrition Rate by Department'
          }
          subtitle={
            deptMode === 'volume'
              ? 'Stacked active vs exited employee headcount (click any bar to filter)'
              : kpis.isExitOnlyFilter
              ? 'Share of selected exits across departments (click any bar to filter)'
              : 'Exit rate per department with selection benchmark (click any bar to filter)'
          }
          denominatorNote={
            deptMode === 'volume'
              ? 'Active + Exited = Total selected headcount per department'
              : kpis.isExitOnlyFilter
              ? `Department exits / ${kpis.exits} selected exits`
              : 'Exits in department / Total headcount in department'
          }
          takeaway={
            topDept
              ? kpis.isExitOnlyFilter
                ? `${topDeptLabel} leads exit volume with ${topDept.exits} exits (${formatPct(topDept.shareOfAllExits)} of selection).`
                : `${topDeptLabel} leads attrition at ${formatPct(topDept.attritionRate)} (${topDept.exits}/${topDept.total}) vs ${formatPct(kpis.attritionRate)} selection avg.`
              : undefined
          }
          action={
            <div className="flex flex-wrap items-center gap-2">
              {filters?.department && filters.department !== 'All' && onToggleFilter && (
                <button
                  type="button"
                  onClick={() => onToggleFilter('department', filters.department)}
                  className="text-[11px] font-semibold text-[#DB2777] dark:text-[#FF4FA3] hover:underline cursor-pointer whitespace-nowrap"
                >
                  Clear: {filters.department}
                </button>
              )}
              <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-[#090D1F] border border-slate-200 dark:border-[#9B5CFF]/25">
                <button
                  type="button"
                  onClick={() => setDeptMode('rate')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                    deptMode === 'rate'
                      ? 'bg-gradient-to-r from-[#21D4FD] to-[#9B5CFF] text-[#090D1F]'
                      : 'text-[#4B5578] dark:text-[#9EA8CC]'
                  }`}
                >
                  {kpis.isExitOnlyFilter ? 'Share %' : 'Rate %'}
                </button>
                <button
                  type="button"
                  onClick={() => setDeptMode('volume')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                    deptMode === 'volume'
                      ? 'bg-gradient-to-r from-[#FF4FA3] to-[#9B5CFF] text-white'
                      : 'text-[#4B5578] dark:text-[#9EA8CC]'
                  }`}
                >
                  Exits vs Active
                </button>
              </div>
            </div>
          }
        >
          {deptMode === 'rate' ? (
            <ResponsiveContainer width="100%" height={285}>
              <BarChart data={deptStats} layout="vertical" margin={{ top: 16, right: 46, left: 4, bottom: 4 }}>
                <defs>
                  {VIBRANT_GRADIENTS.map((g) => (
                    <linearGradient key={g.id} id={g.id} x1="0" y1="0" x2="1" y2="0">
                      <stop offset="0%" stopColor={g.start} />
                      <stop offset="100%" stopColor={g.end} />
                    </linearGradient>
                  ))}
                </defs>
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
                      fill: theme === 'dark' ? '#FFB84D' : '#D97706',
                      fontSize: 10,
                      fontWeight: 600,
                    }}
                  />
                )}
                <Tooltip
                  cursor={{ fill: 'rgba(33,212,253,0.09)' }}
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
                <Bar
                  dataKey={kpis.isExitOnlyFilter ? 'shareOfAllExits' : 'attritionRate'}
                  name={kpis.isExitOnlyFilter ? 'Share of Exits' : 'Attrition Rate'}
                  radius={[0, 8, 8, 0]}
                  maxBarSize={24}
                  cursor="pointer"
                  onClick={(_data, idx) => {
                    const deptLabel = typeof idx === 'number' ? deptStats[idx]?.label : undefined;
                    if (deptLabel && onToggleFilter) onToggleFilter('department', deptLabel);
                  }}
                >
                  {deptStats.map((entry, idx) => {
                    const dimmed =
                      filters?.department &&
                      filters.department !== 'All' &&
                      filters.department !== entry.label;
                    const g = VIBRANT_GRADIENTS[idx % VIBRANT_GRADIENTS.length];
                    return (
                      <Cell
                        key={entry.label}
                        fill={`url(#${g.id})`}
                        fillOpacity={dimmed ? 0.3 : 1}
                      />
                    );
                  })}
                  <LabelList
                    dataKey={kpis.isExitOnlyFilter ? 'shareOfAllExits' : 'attritionRate'}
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
          ) : (
            <ResponsiveContainer width="100%" height={285}>
              <BarChart data={deptStats} layout="vertical" margin={{ top: 10, right: 20, left: 4, bottom: 4 }}>
                <defs>
                  <linearGradient id="deptVolExitGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#FF4FA3" />
                    <stop offset="100%" stopColor="#FFB84D" />
                  </linearGradient>
                  <linearGradient id="deptVolActiveGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="#21D4FD" />
                    <stop offset="100%" stopColor="#42E6A4" />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                <XAxis type="number" tick={{ fill: axisTickColor, fontSize: 11 }} allowDecimals={false} />
                <YAxis type="category" dataKey="label" width={108} tick={{ fill: axisTickColor, fontSize: 11 }} />
                <Tooltip cursor={{ fill: 'rgba(155,92,255,0.08)' }} content={<FrostedChartTooltip />} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar
                  dataKey="exits"
                  name="Exited"
                  stackId="dept"
                  fill="url(#deptVolExitGrad)"
                  maxBarSize={24}
                  cursor="pointer"
                  onClick={(_data, idx) => {
                    const deptLabel = typeof idx === 'number' ? deptStats[idx]?.label : undefined;
                    if (deptLabel && onToggleFilter) onToggleFilter('department', deptLabel);
                  }}
                />
                <Bar
                  dataKey="active"
                  name="Active"
                  stackId="dept"
                  fill="url(#deptVolActiveGrad)"
                  radius={[0, 8, 8, 0]}
                  maxBarSize={24}
                  cursor="pointer"
                  onClick={(_data, idx) => {
                    const deptLabel = typeof idx === 'number' ? deptStats[idx]?.label : undefined;
                    if (deptLabel && onToggleFilter) onToggleFilter('department', deptLabel);
                  }}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Chart 2: Monthly Exit Trajectory — Retained Exactly as the New Multi-Curve View */}
        <ChartCard
          className="lg:col-span-6"
          accent="purple"
          title="Monthly Exit Trajectory"
          subtitle={
            trendMode === 'multi'
              ? 'Total, voluntary, and involuntary departure waves across the reporting calendar'
              : `Combined monthly exits compared against the ${avgMonthlyExits.toFixed(1)}/mo average`
          }
          denominatorNote={`Exit_Date counts (${kpis.exits} exits across ${monthlyTrends.length} months)`}
          takeaway={
            peakMonth
              ? `Peak exit month${peakMonths.length > 1 ? 's (tied)' : ''}: ${peakMonthLabel} (${peakMonth.exits} exits${peakMonths.length > 1 ? ' each' : ''}); monthly mean is ${avgMonthlyExits.toFixed(1)} exits.`
              : 'No dated exit records in current selection.'
          }
          action={
            <div className="flex items-center gap-3 flex-wrap">
              {trendMode === 'multi' && (
                <div className="hidden sm:flex items-center gap-2.5 text-[11px] text-[#4B5578] dark:text-[#9EA8CC]">
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#21D4FD]" />
                    <span>Total</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#9B5CFF]" />
                    <span>Vol</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-[#2DD4BF]" />
                    <span>Invol</span>
                  </span>
                </div>
              )}
              <div className="inline-flex items-center gap-1 p-0.5 rounded-lg bg-slate-100 dark:bg-[#090D1F] border border-slate-200 dark:border-[#9B5CFF]/25">
                <button
                  type="button"
                  onClick={() => setTrendMode('multi')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                    trendMode === 'multi'
                      ? 'bg-gradient-to-r from-[#21D4FD] to-[#9B5CFF] text-[#090D1F]'
                      : 'text-[#4B5578] dark:text-[#9EA8CC]'
                  }`}
                >
                  3-Curve
                </button>
                <button
                  type="button"
                  onClick={() => setTrendMode('total')}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                    trendMode === 'total'
                      ? 'bg-gradient-to-r from-[#9B5CFF] to-[#FF4FA3] text-white'
                      : 'text-[#4B5578] dark:text-[#9EA8CC]'
                  }`}
                >
                  Total + Avg
                </button>
              </div>
            </div>
          }
        >
          {monthlyTrends.length > 0 ? (
            <ResponsiveContainer width="100%" height={285}>
              <AreaChart data={monthlyTrends} margin={{ top: 14, right: 14, left: -14, bottom: 2 }}>
                <defs>
                  <linearGradient id="ovAreaCyan" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#21D4FD" stopOpacity={0.36} />
                    <stop offset="85%" stopColor="#21D4FD" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="ovAreaIndigo" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#9B5CFF" stopOpacity={0.3} />
                    <stop offset="90%" stopColor="#9B5CFF" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="ovAreaTeal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#2DD4BF" stopOpacity={0.25} />
                    <stop offset="90%" stopColor="#2DD4BF" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis
                  dataKey="monthLabel"
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: axisTickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                  allowDecimals={false}
                />
                <Tooltip content={<FrostedChartTooltip valueFormatter={(val) => `${val} exits`} />} />
                {trendMode === 'total' && (
                  <ReferenceLine
                    y={avgMonthlyExits}
                    stroke={refStroke}
                    strokeDasharray="4 4"
                    label={{
                      value: `Avg ${avgMonthlyExits.toFixed(1)}/mo`,
                      position: 'insideTopRight',
                      fill: theme === 'dark' ? '#FFB84D' : '#D97706',
                      fontSize: 10,
                      fontWeight: 600,
                    }}
                  />
                )}
                <Area
                  type="monotone"
                  dataKey="exits"
                  name="Total Exits"
                  stroke="#21D4FD"
                  strokeWidth={2.8}
                  fill="url(#ovAreaCyan)"
                  dot={{ r: 3.4, fill: '#21D4FD', stroke: theme === 'dark' ? '#090D1F' : '#FFFFFF', strokeWidth: 1.5 }}
                  activeDot={{ r: 6, fill: '#21D4FD', stroke: '#FFFFFF', strokeWidth: 2 }}
                />
                {trendMode === 'multi' && (
                  <Area
                    type="monotone"
                    dataKey="voluntary"
                    name="Voluntary"
                    stroke="#9B5CFF"
                    strokeWidth={2.4}
                    fill="url(#ovAreaIndigo)"
                    dot={{ r: 2.8, fill: '#9B5CFF', strokeWidth: 0 }}
                    activeDot={{ r: 5, fill: '#9B5CFF', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                  />
                )}
                {trendMode === 'multi' && (
                  <Area
                    type="monotone"
                    dataKey="involuntary"
                    name="Involuntary"
                    stroke="#2DD4BF"
                    strokeWidth={2.2}
                    fill="url(#ovAreaTeal)"
                    dot={{ r: 2.6, fill: '#2DD4BF', strokeWidth: 0 }}
                    activeDot={{ r: 4.5, fill: '#2DD4BF', stroke: '#FFFFFF', strokeWidth: 1.5 }}
                  />
                )}
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <ChartEmptyState
              message="No dated exits exist in the current filter selection."
              actionLabel="Reset Filters"
              onAction={onResetFilters}
              heightClass="h-[285px]"
            />
          )}
        </ChartCard>
      </div>

      {/* Row 2 of Showcase Charts: Interactive Cohort Ring + Vivid Exit Drivers / Risk Matrix */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chart 3: Interactive Cohort Ring */}
        <ChartCard
          className="lg:col-span-5"
          accent="pink"
          title={`Cohort Breakdown by ${ringConfig.label}`}
          subtitle="Click any donut slice or cohort row to cross-filter the dashboard"
          denominatorNote={
            kpis.isExitOnlyFilter
              ? `Slice share out of ${kpis.exits} selected exits`
              : `Slices = share of ${kpis.exits} exits; bars show group attrition rate`
          }
          takeaway={
            topRing
              ? kpis.isExitOnlyFilter
                ? `${topRingLabel} represents ${formatPct(topRing.shareOfAllExits)} of exits (${topRing.exits}/${kpis.exits}).`
                : `${topRingLabel} shows the highest ${ringConfig.label.toLowerCase()} attrition at ${formatPct(topRing.attritionRate)} (${topRing.exits}/${topRing.total}).`
              : undefined
          }
          action={
            <div className="flex flex-wrap items-center gap-1.5">
              {activeRingFilterVal !== 'All' && onToggleFilter && (
                <button
                  type="button"
                  onClick={() => onToggleFilter(ringConfig.filterKey, activeRingFilterVal)}
                  className="text-[11px] font-semibold text-[#DB2777] dark:text-[#FF4FA3] hover:underline cursor-pointer mr-1"
                >
                  Clear
                </button>
              )}
              <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-[#090D1F] border border-slate-200 dark:border-[#9B5CFF]/25">
                {(
                  [
                    { id: 'level', label: 'Level' },
                    { id: 'location', label: 'City' },
                    { id: 'mode', label: 'Mode' },
                    { id: 'overtime', label: 'OT' },
                  ] as { id: RingDimension; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setRingDim(tab.id)}
                    className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                      ringDim === tab.id
                        ? 'bg-gradient-to-r from-[#FF4FA3] to-[#9B5CFF] text-white'
                        : 'text-[#4B5578] dark:text-[#9EA8CC]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          }
        >
          {kpis.exits > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-5 relative h-[220px]">
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie
                      data={ringConfig.data}
                      dataKey="exits"
                      nameKey="label"
                      cx="50%"
                      cy="50%"
                      innerRadius={56}
                      outerRadius={84}
                      paddingAngle={4}
                      stroke="none"
                      cursor="pointer"
                      onClick={(_data, idx) => {
                        const item = typeof idx === 'number' ? ringConfig.data[idx] : undefined;
                        if (item && onToggleFilter) {
                          onToggleFilter(ringConfig.filterKey, ringConfig.mapFilterValue(item.label));
                        }
                      }}
                    >
                      {ringConfig.data.map((entry, idx) => {
                        const mappedVal = ringConfig.mapFilterValue(entry.label);
                        const dimmed =
                          activeRingFilterVal !== 'All' && activeRingFilterVal !== mappedVal;
                        return (
                          <Cell
                            key={entry.label}
                            fill={PALETTE.series[idx % PALETTE.series.length]}
                            fillOpacity={dimmed ? 0.3 : 1}
                          />
                        );
                      })}
                    </Pie>
                    <Tooltip
                      content={
                        <FrostedChartTooltip
                          valueFormatter={(val, item) =>
                            `${val} exits (${Number(item.shareOfAllExits ?? 0).toFixed(1)}% share · ${Number(item.attritionRate ?? 0).toFixed(1)}% rate)`
                          }
                        />
                      }
                    />
                  </PieChart>
                </ResponsiveContainer>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
                  <span className="font-mono tabular-nums font-bold text-lg text-[#090D1F] dark:text-[#F7F8FF] leading-none">
                    {kpis.exits}
                  </span>
                  <span className="text-[10px] font-medium text-[#21D4FD] mt-1">
                    {formatPct(kpis.attritionRate)}
                  </span>
                </div>
              </div>

              <div className="sm:col-span-7 space-y-2">
                {ringConfig.data.map((item, idx) => {
                  const mappedVal = ringConfig.mapFilterValue(item.label);
                  const isActive = activeRingFilterVal === mappedVal;
                  const val = kpis.isExitOnlyFilter ? item.shareOfAllExits : item.attritionRate;
                  const barWidth = Math.min(100, (val / maxRingMetric) * 100);
                  const color = PALETTE.series[idx % PALETTE.series.length];
                  const nextColor = PALETTE.series[(idx + 1) % PALETTE.series.length];
                  return (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => onToggleFilter?.(ringConfig.filterKey, mappedVal)}
                      className={`w-full text-left rounded-xl px-2.5 py-2 border transition-all cursor-pointer ${
                        isActive
                          ? 'bg-[#9B5CFF]/18 border-[#21D4FD]/60'
                          : 'border-transparent hover:bg-slate-100/80 dark:hover:bg-white/5'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="w-2.5 h-2.5 rounded-xs shrink-0"
                            style={{ backgroundColor: color }}
                          />
                          <span className="font-medium text-[#090D1F] dark:text-[#F7F8FF] truncate">
                            {item.label}
                          </span>
                        </span>
                        <span className="font-mono tabular-nums font-bold text-[#090D1F] dark:text-[#F7F8FF] shrink-0">
                          {formatPct(val)}{' '}
                          <span className="font-normal text-[#4B5578] dark:text-[#9EA8CC]">
                            ({item.exits}/{kpis.isExitOnlyFilter ? kpis.exits : item.total})
                          </span>
                        </span>
                      </div>
                      <div className="mt-1.5 h-2 w-full rounded-full bg-slate-200 dark:bg-[#090D1F] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${barWidth}%`,
                            background: `linear-gradient(90deg, ${color}, ${nextColor})`,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : (
            <ChartEmptyState
              message="No employee exits in the current filter selection."
              actionLabel="Reset Filters"
              onAction={onResetFilters}
              heightClass="h-[225px]"
            />
          )}
        </ChartCard>

        {/* Chart 4: Interactive Exit Drivers & Risk Matrix */}
        <ChartCard
          className="lg:col-span-7"
          accent="mint"
          title={
            driverMode === 'reasons'
              ? 'Top Recorded Exit Reasons'
              : driverMode === 'satisfaction'
              ? 'Job Satisfaction Risk Curve (1 = Low, 5 = High)'
              : 'Overtime vs Standard Hours Impact'
          }
          subtitle={
            driverMode === 'reasons'
              ? 'Ranked separation drivers across exited employees in current selection'
              : driverMode === 'satisfaction'
              ? 'Color-coded attrition spectrum across employee satisfaction scores'
              : 'Direct comparison of overtime workload vs attrition (click bar to filter)'
          }
          denominatorNote={
            driverMode === 'reasons'
              ? `Share of ${kpis.exits} exited employees`
              : driverMode === 'satisfaction'
              ? kpis.isExitOnlyFilter
                ? `Exits in score band / ${kpis.exits} selected exits`
                : 'Exits in score band / Total employees in score band'
              : kpis.isExitOnlyFilter
              ? `Cohort exits / ${kpis.exits} selected exits`
              : 'Cohort exits / Total employees in each overtime group'
          }
          takeaway={
            driverMode === 'reasons'
              ? topReason
                ? `Leading exit driver: ${topReasonLabel} (${topReason.exits} exits, ${formatPct(topReason.shareOfAllExits)} of departures).`
                : 'No recorded exit reasons in current selection.'
              : driverMode === 'satisfaction'
              ? peakSat
                ? `Highest attrition occurs at ${peakSatLabel} (${formatPct(kpis.isExitOnlyFilter ? peakSat.shareOfAllExits : peakSat.attritionRate)}, ${peakSat.exits}/${kpis.isExitOnlyFilter ? kpis.exits : peakSat.total}).`
                : undefined
              : otYes && otNo
              ? kpis.isExitOnlyFilter
                ? `Overtime employees represent ${formatPct(otYes.shareOfAllExits)} of exits vs ${formatPct(otNo.shareOfAllExits)} without overtime.`
                : `Overtime employees show ${formatPct(otYes.attritionRate)} attrition (${otYes.exits}/${otYes.total}) vs ${formatPct(otNo.attritionRate)} without overtime (${otNo.exits}/${otNo.total}).`
              : undefined
          }
          action={
            <div className="inline-flex items-center gap-0.5 p-0.5 rounded-lg bg-slate-100 dark:bg-[#090D1F] border border-slate-200 dark:border-[#9B5CFF]/25">
              {(
                [
                  { id: 'reasons', label: 'Exit Reasons' },
                  { id: 'satisfaction', label: 'Satisfaction' },
                  { id: 'overtime', label: 'Overtime' },
                ] as { id: DriverMode; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setDriverMode(tab.id)}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                    driverMode === tab.id
                      ? 'bg-gradient-to-r from-[#42E6A4] to-[#21D4FD] text-[#090D1F]'
                      : 'text-[#4B5578] dark:text-[#9EA8CC]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          }
        >
          {driverMode === 'reasons' ? (
            exitReasons.length > 0 ? (
              <ResponsiveContainer width="100%" height={265}>
                <BarChart data={exitReasons} layout="vertical" margin={{ top: 8, right: 56, left: 4, bottom: 4 }}>
                  <defs>
                    {VIBRANT_GRADIENTS.map((g) => (
                      <linearGradient key={`drv-${g.id}`} id={`drv-${g.id}`} x1="0" y1="0" x2="1" y2="0">
                        <stop offset="0%" stopColor={g.start} />
                        <stop offset="100%" stopColor={g.end} />
                      </linearGradient>
                    ))}
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} horizontal={false} />
                  <XAxis type="number" tick={{ fill: axisTickColor, fontSize: 11 }} allowDecimals={false} />
                  <YAxis type="category" dataKey="label" width={130} tick={{ fill: axisTickColor, fontSize: 11 }} />
                  <Tooltip
                    cursor={{ fill: 'rgba(66,230,164,0.08)' }}
                    content={
                      <FrostedChartTooltip
                        valueFormatter={(val, item) =>
                          `${val} exits (${Number(item.shareOfAllExits ?? 0).toFixed(1)}%)`
                        }
                      />
                    }
                  />
                  <Bar dataKey="exits" name="Exits" radius={[0, 8, 8, 0]} maxBarSize={22}>
                    {exitReasons.map((entry, idx) => {
                      const g = VIBRANT_GRADIENTS[idx % VIBRANT_GRADIENTS.length];
                      return (
                        <Cell
                          key={entry.label}
                          fill={
                            entry.label === 'Not Recorded (Missing)'
                              ? '#94A3B8'
                              : `url(#drv-${g.id})`
                          }
                        />
                      );
                    })}
                    <LabelList
                      dataKey="exits"
                      position="right"
                      fill={axisTickColor}
                      formatter={(v: unknown) => {
                        const num = Number(v);
                        if (v === null || v === undefined || !Number.isFinite(num)) return '';
                        const pct = kpis.exits > 0 ? ((num / kpis.exits) * 100).toFixed(0) : '0';
                        return `${num} (${pct}%)`;
                      }}
                      style={{ fill: axisTickColor, fontSize: 10, fontFamily: 'var(--font-mono)', fontWeight: 600 }}
                    />
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <ChartEmptyState
                message="Zero exit records in current filter selection."
                actionLabel="Reset Filters"
                onAction={onResetFilters}
                heightClass="h-[265px]"
              />
            )
          ) : driverMode === 'satisfaction' ? (
            <ResponsiveContainer width="100%" height={265}>
              <BarChart data={satisfactionStats} margin={{ top: 20, right: 16, left: -10, bottom: 4 }}>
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
                        kpis.isExitOnlyFilter
                          ? `${Number(val).toFixed(1)}% (${item.exits ?? 0}/${kpis.exits} exits)`
                          : `${Number(val).toFixed(1)}% (${item.exits ?? 0}/${item.total ?? 0})`
                      }
                    />
                  }
                />
                <Bar
                  dataKey={kpis.isExitOnlyFilter ? 'shareOfAllExits' : 'attritionRate'}
                  name={kpis.isExitOnlyFilter ? 'Share of Exits' : 'Attrition Rate'}
                  radius={[10, 10, 0, 0]}
                  maxBarSize={54}
                >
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
          ) : (
            <ResponsiveContainer width="100%" height={265}>
              <BarChart data={overtimeStats} margin={{ top: 20, right: 16, left: -10, bottom: 4 }}>
                <defs>
                  <linearGradient id="otYesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#FF4FA3" />
                    <stop offset="100%" stopColor="#FFB84D" />
                  </linearGradient>
                  <linearGradient id="otNoGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#42E6A4" />
                    <stop offset="100%" stopColor="#21D4FD" />
                  </linearGradient>
                </defs>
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
                      fill: theme === 'dark' ? '#FFB84D' : '#D97706',
                      fontSize: 10,
                      fontWeight: 600,
                    }}
                  />
                )}
                <Tooltip
                  cursor={{ fill: 'rgba(255,79,163,0.08)' }}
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
                <Bar
                  dataKey={kpis.isExitOnlyFilter ? 'shareOfAllExits' : 'attritionRate'}
                  name={kpis.isExitOnlyFilter ? 'Share of Exits' : 'Attrition Rate'}
                  radius={[10, 10, 0, 0]}
                  maxBarSize={84}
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
                        fill={idx === 0 ? 'url(#otYesGrad)' : 'url(#otNoGrad)'}
                        fillOpacity={dimmed ? 0.35 : 1}
                      />
                    );
                  })}
                  <LabelList
                    dataKey={kpis.isExitOnlyFilter ? 'shareOfAllExits' : 'attritionRate'}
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
          )}
        </ChartCard>
      </div>

      {/* Headline Story Snapshot */}
      <div className="glass-panel neon-border-card relative overflow-hidden rounded-2xl p-6 space-y-5 bg-gradient-to-br from-[#9B5CFF]/10 via-transparent to-[#21D4FD]/10">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-0 right-0 h-[2.5px] bg-gradient-to-r from-[#9B5CFF] via-[#FF4FA3] to-[#21D4FD]"
        />
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="text-xs font-bold text-[#6B2ED6] dark:text-[#21D4FD]">
              Executive Brief · Headline Finding
            </div>
            <h3 className="font-display font-bold text-lg sm:text-xl text-[#090D1F] dark:text-[#F7F8FF] leading-snug">
              {story.headlineFinding}
            </h3>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('story-desk')}
            className="neon-cta-btn inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl text-xs font-bold text-[#090D1F] cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Open Story Desk</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 pt-4 border-t border-slate-200/80 dark:border-[#9B5CFF]/15">
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-[#0284C7] dark:text-[#21D4FD]">01. Context</div>
            <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC] leading-relaxed">
              {story.context}
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-[#7C3AED] dark:text-[#9B5CFF]">02. Insight</div>
            <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC] leading-relaxed">
              {story.insight}
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="text-xs font-bold text-[#059669] dark:text-[#42E6A4]">03. Recommended Action</div>
            <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC] leading-relaxed">
              {story.recommendedAction}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
