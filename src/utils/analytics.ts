import {
  ActionItem,
  EmployeeRecord,
  FilterState,
  GroupStat,
  KPIMetrics,
  MonthlyTrendPoint,
  StoryAnalysis,
  StoryInsightCard,
  StoryRecommendation,
} from '../types/hr';

export const DEFAULT_FILTERS: FilterState = {
  department: 'All',
  jobLevel: 'All',
  location: 'All',
  workMode: 'All',
  overtime: 'All',
  attrition: 'All',
  exitType: 'All',
  reportingPeriod: 'All',
};

export interface ReportingPeriodOption {
  value: string;
  label: string;
  start?: string;
  end?: string;
}

export const REPORTING_PERIOD_OPTIONS: ReportingPeriodOption[] = [
  { value: 'All', label: 'Full Year (1 Apr 2025 – 31 Mar 2026)' },
  { value: 'Q1', label: 'Q1 (Apr – Jun 2025)', start: '2025-04-01', end: '2025-06-30' },
  { value: 'Q2', label: 'Q2 (Jul – Sep 2025)', start: '2025-07-01', end: '2025-09-30' },
  { value: 'Q3', label: 'Q3 (Oct – Dec 2025)', start: '2025-10-01', end: '2025-12-31' },
  { value: 'Q4', label: 'Q4 (Jan – Mar 2026)', start: '2026-01-01', end: '2026-03-31' },
];

export function getReportingPeriodOptions(
  records: EmployeeRecord[]
): ReportingPeriodOption[] {
  const datedExits = records
    .map((r) => r.Exit_Date)
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();

  if (datedExits.length === 0) {
    return REPORTING_PERIOD_OPTIONS;
  }

  const minDate = datedExits[0];
  const maxDate = datedExits[datedExits.length - 1];

  // Preserve the FY25-26 quarter structure for the primary 1 Apr 2025 - 31 Mar 2026 window
  if (minDate >= '2025-04-01' && maxDate <= '2026-03-31') {
    return REPORTING_PERIOD_OPTIONS;
  }

  const quarters = new Map<string, ReportingPeriodOption>();
  const qMeta = [
    { q: 1, startSuffix: '01-01', endSuffix: '03-31', months: 'Jan – Mar' },
    { q: 2, startSuffix: '04-01', endSuffix: '06-30', months: 'Apr – Jun' },
    { q: 3, startSuffix: '07-01', endSuffix: '09-30', months: 'Jul – Sep' },
    { q: 4, startSuffix: '10-01', endSuffix: '12-31', months: 'Oct – Dec' },
  ];

  for (const d of datedExits) {
    const year = d.slice(0, 4);
    const month = Number(d.slice(5, 7));
    const qIdx = Math.floor((month - 1) / 3);
    const cfg = qMeta[qIdx];
    const key = `${year}-Q${cfg.q}`;
    if (!quarters.has(key)) {
      quarters.set(key, {
        value: key,
        label: `Q${cfg.q} ${year} (${cfg.months})`,
        start: `${year}-${cfg.startSuffix}`,
        end: `${year}-${cfg.endSuffix}`,
      });
    }
  }

  const sortedQuarters = Array.from(quarters.values()).sort((a, b) =>
    (a.start || '').localeCompare(b.start || '')
  );

  return [
    { value: 'All', label: `Full Period (${minDate} – ${maxDate})` },
    ...sortedQuarters,
  ];
}

export function mean(values: (number | null)[]): number | null {
  const valid = values.filter((v): v is number => v !== null && Number.isFinite(v));
  if (valid.length === 0) return null;
  return valid.reduce((a, b) => a + b, 0) / valid.length;
}

export function formatPct(val: number, decimals = 1): string {
  return `${val.toFixed(decimals)}%`;
}

export function formatNum(val: number | null, decimals = 2): string {
  if (val === null || !Number.isFinite(val)) return 'N/A';
  return val.toFixed(decimals);
}

export function formatStatValue(
  val: number | null,
  options: { prefix?: string; suffix?: string; decimals?: number } = {}
): string {
  const { prefix = '', suffix = '', decimals = 2 } = options;
  if (val === null || !Number.isFinite(val)) return 'N/A';
  return `${prefix}${val.toFixed(decimals)}${suffix}`;
}

export function getTiedLeaders<T>(
  items: T[],
  selector: (item: T) => number
): T[] {
  if (items.length === 0) return [];
  let maxVal = -Infinity;
  for (const item of items) {
    const v = selector(item);
    if (v > maxVal) maxVal = v;
  }
  return items.filter((item) => Math.abs(selector(item) - maxVal) < 1e-6);
}

export function formatTiedLabels(labels: string[]): string {
  if (labels.length === 0) return 'N/A';
  if (labels.length === 1) return labels[0];
  if (labels.length === 2) return `${labels[0]} & ${labels[1]}`;
  return `${labels.slice(0, -1).join(', ')} & ${labels[labels.length - 1]}`;
}

export function getFilterOptions(records: EmployeeRecord[]) {
  const uniq = (arr: string[]) =>
    Array.from(new Set(arr.filter((v) => v && v.trim() !== ''))).sort();

  const levelOrder = ['L1 Entry', 'L2 Executive', 'L3 Manager', 'L4 Senior Manager'];
  const rawLevels = uniq(records.map((r) => r.Job_Level));
  const sortedLevels = rawLevels.sort((a, b) => {
    const ia = levelOrder.indexOf(a);
    const ib = levelOrder.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });

  const exitTypes = uniq(records.map((r) => r.Exit_Type));
  const hasMissingExitType = records.some(
    (r) => r.Attrition === 'Yes' && (!r.Exit_Type || r.Exit_Type.trim() === '')
  );
  if (hasMissingExitType && !exitTypes.includes('Not Recorded')) {
    exitTypes.push('Not Recorded');
  }

  return {
    departments: uniq(records.map((r) => r.Department)),
    jobLevels: sortedLevels,
    locations: uniq(records.map((r) => r.Location)),
    workModes: uniq(records.map((r) => r.Work_Mode)),
    overtimes: uniq(records.map((r) => r.Overtime)),
    exitTypes,
  };
}

export function matchesDimensionalFilters(
  r: EmployeeRecord,
  filters: FilterState
): boolean {
  if (filters.department !== 'All' && r.Department !== filters.department) return false;
  if (filters.jobLevel !== 'All' && r.Job_Level !== filters.jobLevel) return false;
  if (filters.location !== 'All' && r.Location !== filters.location) return false;
  if (filters.workMode !== 'All' && r.Work_Mode !== filters.workMode) return false;
  if (filters.overtime !== 'All' && r.Overtime !== filters.overtime) return false;
  return true;
}

export function applyFilters(
  records: EmployeeRecord[],
  filters: FilterState,
  periodOptions: ReportingPeriodOption[] = REPORTING_PERIOD_OPTIONS
): { filtered: EmployeeRecord[]; dimensionalPopulation: EmployeeRecord[] } {
  const dimensionalPopulation = records.filter((r) =>
    matchesDimensionalFilters(r, filters)
  );

  const periodCfg =
    periodOptions.find((p) => p.value === filters.reportingPeriod) ||
    REPORTING_PERIOD_OPTIONS.find((p) => p.value === filters.reportingPeriod);

  const filtered = dimensionalPopulation.filter((r) => {
    if (filters.attrition !== 'All' && r.Attrition !== filters.attrition) {
      return false;
    }

    if (filters.exitType !== 'All') {
      if (filters.exitType === 'Not Recorded') {
        if (!(r.Attrition === 'Yes' && !r.Exit_Type)) return false;
      } else if (r.Exit_Type !== filters.exitType) {
        return false;
      }
    }

    if (periodCfg && periodCfg.start && periodCfg.end) {
      // Keep active employees in the workforce denominator unless Attrition=Yes is set,
      // and filter exited records to the selected exit date window.
      if (r.Attrition === 'Yes') {
        if (!r.Exit_Date || r.Exit_Date < periodCfg.start || r.Exit_Date > periodCfg.end) {
          return false;
        }
      }
    }

    return true;
  });

  return { filtered, dimensionalPopulation };
}

export function computeKPIs(
  filtered: EmployeeRecord[],
  dimensionalPopulation: EmployeeRecord[],
  filters: FilterState
): KPIMetrics {
  const headcount = filtered.length;
  const leavers = filtered.filter((r) => r.Attrition === 'Yes');
  const active = filtered.filter((r) => r.Attrition === 'No');
  const exits = leavers.length;

  const attritionRate = headcount > 0 ? (exits / headcount) * 100 : 0;

  const voluntaryExits = leavers.filter(
    (r) => r.Exit_Type.toLowerCase() === 'voluntary'
  ).length;
  const involuntaryExits = leavers.filter(
    (r) => r.Exit_Type.toLowerCase() === 'involuntary'
  ).length;
  const unknownExitTypeCount = exits - voluntaryExits - involuntaryExits;

  const voluntaryRateOfHeadcount =
    headcount > 0 ? (voluntaryExits / headcount) * 100 : 0;
  const voluntaryShareOfExits = exits > 0 ? (voluntaryExits / exits) * 100 : 0;

  const highPerformers = filtered.filter(
    (r) => r.Performance_Rating !== null && r.Performance_Rating >= 4
  );
  const highPerformerExits = highPerformers.filter(
    (r) => r.Attrition === 'Yes'
  ).length;
  const highPerformerAttritionRate =
    highPerformers.length > 0
      ? (highPerformerExits / highPerformers.length) * 100
      : 0;

  const isExitOnlyFilter =
    filters.attrition === 'Yes' || filters.exitType !== 'All';

  return {
    headcount,
    exits,
    activeCount: active.length,
    attritionRate,
    voluntaryExits,
    involuntaryExits,
    unknownExitTypeCount,
    voluntaryRateOfHeadcount,
    voluntaryShareOfExits,
    highPerformerExits,
    highPerformerTotal: highPerformers.length,
    highPerformerAttritionRate,
    avgTenureLeavers: mean(leavers.map((r) => r.Tenure_Years)),
    avgTenureActive: mean(active.map((r) => r.Tenure_Years)),
    avgJobSatisfactionAll: mean(filtered.map((r) => r.Job_Satisfaction)),
    avgJobSatisfactionLeavers: mean(leavers.map((r) => r.Job_Satisfaction)),
    avgWorkLifeBalanceAll: mean(filtered.map((r) => r.Work_Life_Balance)),
    avgWorkLifeBalanceLeavers: mean(leavers.map((r) => r.Work_Life_Balance)),
    avgCtcAll: mean(filtered.map((r) => r.Annual_CTC_Lakh)),
    avgCtcLeavers: mean(leavers.map((r) => r.Annual_CTC_Lakh)),
    dimensionalHeadcount: dimensionalPopulation.length,
    isExitOnlyFilter,
  };
}

export function groupAttritionBy(
  records: EmployeeRecord[],
  keyExtractor: (r: EmployeeRecord) => string,
  customOrder?: string[]
): GroupStat[] {
  const totalExitsAll = records.filter((r) => r.Attrition === 'Yes').length;
  const groups = new Map<string, EmployeeRecord[]>();

  for (const r of records) {
    const k = keyExtractor(r) || 'Not Recorded (Missing)';
    const bucket = groups.get(k);
    if (bucket) bucket.push(r);
    else groups.set(k, [r]);
  }

  const stats: GroupStat[] = Array.from(groups.entries()).map(([label, rows]) => {
    const leavers = rows.filter((r) => r.Attrition === 'Yes');
    const exits = leavers.length;
    const total = rows.length;
    const voluntaryExits = leavers.filter(
      (r) => r.Exit_Type.toLowerCase() === 'voluntary'
    ).length;
    const involuntaryExits = leavers.filter(
      (r) => r.Exit_Type.toLowerCase() === 'involuntary'
    ).length;

    return {
      label,
      total,
      exits,
      active: total - exits,
      voluntaryExits,
      involuntaryExits,
      attritionRate: total > 0 ? (exits / total) * 100 : 0,
      shareOfAllExits: totalExitsAll > 0 ? (exits / totalExitsAll) * 100 : 0,
      avgTenureLeavers: mean(leavers.map((r) => r.Tenure_Years)),
      avgCtc: mean(rows.map((r) => r.Annual_CTC_Lakh)),
    };
  });

  if (customOrder && customOrder.length > 0) {
    return stats.sort((a, b) => {
      const ia = customOrder.indexOf(a.label);
      const ib = customOrder.indexOf(b.label);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return a.label.localeCompare(b.label);
    });
  }

  return stats.sort(
    (a, b) =>
      b.attritionRate - a.attritionRate ||
      b.exits - a.exits ||
      a.label.localeCompare(b.label)
  );
}

const MONTH_NAMES = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

export function getMonthlyExitTrends(records: EmployeeRecord[]): MonthlyTrendPoint[] {
  const leavers = records.filter(
    (r) => r.Attrition === 'Yes' && /^\d{4}-\d{2}/.test(r.Exit_Date)
  );
  if (leavers.length === 0) return [];

  const monthMap = new Map<
    string,
    { exits: number; voluntary: number; involuntary: number }
  >();

  for (const r of leavers) {
    const key = r.Exit_Date.slice(0, 7);
    const current = monthMap.get(key) || { exits: 0, voluntary: 0, involuntary: 0 };
    current.exits += 1;
    if (r.Exit_Type.toLowerCase() === 'voluntary') current.voluntary += 1;
    else if (r.Exit_Type.toLowerCase() === 'involuntary') current.involuntary += 1;
    monthMap.set(key, current);
  }

  const keys = Array.from(monthMap.keys()).sort();
  // Fill continuous months between first and last observed month
  const [startY, startM] = keys[0].split('-').map(Number);
  const [endY, endM] = keys[keys.length - 1].split('-').map(Number);

  const points: MonthlyTrendPoint[] = [];
  let y = startY;
  let m = startM;
  let cumulative = 0;

  while (y < endY || (y === endY && m <= endM)) {
    const key = `${y}-${String(m).padStart(2, '0')}`;
    const entry = monthMap.get(key) || { exits: 0, voluntary: 0, involuntary: 0 };
    cumulative += entry.exits;
    points.push({
      monthKey: key,
      monthLabel: `${MONTH_NAMES[m - 1]} ${String(y).slice(2)}`,
      exits: entry.exits,
      voluntary: entry.voluntary,
      involuntary: entry.involuntary,
      cumulativeExits: cumulative,
    });
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }

  return points;
}

export interface DeepDiveFactorAnalysis {
  id: string;
  title: string;
  category: 'Workload & Mode' | 'Experience & Leadership' | 'Pay, Tenure & Growth';
  groups: GroupStat[];
  leaverAvg: number | null;
  activeAvg: number | null;
  unit: string;
  interpretation: string;
}

export function getDeepDiveFactors(records: EmployeeRecord[]): DeepDiveFactorAnalysis[] {
  const leavers = records.filter((r) => r.Attrition === 'Yes');
  const active = records.filter((r) => r.Attrition === 'No');

  // 1. Overtime
  const overtimeGroups = groupAttritionBy(
    records,
    (r) => (r.Overtime === 'Yes' ? 'Overtime: Yes' : r.Overtime === 'No' ? 'Overtime: No' : 'Not Recorded'),
    ['Overtime: Yes', 'Overtime: No']
  );
  const otYes = overtimeGroups.find((g) => g.label === 'Overtime: Yes');
  const otNo = overtimeGroups.find((g) => g.label === 'Overtime: No');
  const otDiff = otYes && otNo ? otYes.attritionRate - otNo.attritionRate : 0;

  // 2. Job Satisfaction
  const satGroups = groupAttritionBy(
    records,
    (r) => (r.Job_Satisfaction !== null ? `Rating ${r.Job_Satisfaction}` : 'Not Recorded'),
    ['Rating 1', 'Rating 2', 'Rating 3', 'Rating 4', 'Rating 5']
  );
  const satLow = groupAttritionBy(records, (r) =>
    r.Job_Satisfaction === null ? 'Not Recorded' : r.Job_Satisfaction <= 2 ? 'Low (1–2)' : r.Job_Satisfaction === 3 ? 'Moderate (3)' : 'High (4–5)'
  );
  const satLowRate = satLow.find((g) => g.label === 'Low (1–2)')?.attritionRate ?? 0;
  const satHighRate = satLow.find((g) => g.label === 'High (4–5)')?.attritionRate ?? 0;

  // 3. Work-Life Balance
  const wlbGroups = groupAttritionBy(
    records,
    (r) => (r.Work_Life_Balance !== null ? `Rating ${r.Work_Life_Balance}` : 'Not Recorded'),
    ['Rating 1', 'Rating 2', 'Rating 3', 'Rating 4', 'Rating 5']
  );

  // 4. Manager Rating
  const mgrGroups = groupAttritionBy(
    records,
    (r) => (r.Manager_Rating !== null ? `Rating ${r.Manager_Rating}` : 'Not Recorded'),
    ['Rating 1', 'Rating 2', 'Rating 3', 'Rating 4', 'Rating 5']
  );

  // 5. Performance Rating
  const perfGroups = groupAttritionBy(
    records,
    (r) => (r.Performance_Rating !== null ? `Rating ${r.Performance_Rating}` : 'Not Recorded'),
    ['Rating 1', 'Rating 2', 'Rating 3', 'Rating 4', 'Rating 5']
  );

  // 6. Annual Compensation (CTC Lakh)
  const ctcOrder = ['< 5L', '5L – 10L', '10L – 18L', '18L+'];
  const ctcGroups = groupAttritionBy(
    records,
    (r) => {
      const c = r.Annual_CTC_Lakh;
      if (c === null) return 'Not Recorded';
      if (c < 5) return '< 5L';
      if (c < 10) return '5L – 10L';
      if (c < 18) return '10L – 18L';
      return '18L+';
    },
    ctcOrder
  );

  // 7. Tenure
  const tenureOrder = ['< 1 yr', '1 – 2 yrs', '2 – 4 yrs', '4 – 6 yrs', '6+ yrs'];
  const tenureGroups = groupAttritionBy(
    records,
    (r) => {
      const t = r.Tenure_Years;
      if (t === null) return 'Not Recorded';
      if (t < 1) return '< 1 yr';
      if (t < 2) return '1 – 2 yrs';
      if (t < 4) return '2 – 4 yrs';
      if (t < 6) return '4 – 6 yrs';
      return '6+ yrs';
    },
    tenureOrder
  );

  // 8. Years Since Promotion
  const promoOrder = ['< 1 yr', '1 – 2 yrs', '2 – 4 yrs', '4+ yrs'];
  const promoGroups = groupAttritionBy(
    records,
    (r) => {
      const p = r.Years_Since_Promotion;
      if (p === null) return 'Not Recorded';
      if (p < 1) return '< 1 yr';
      if (p < 2) return '1 – 2 yrs';
      if (p < 4) return '2 – 4 yrs';
      return '4+ yrs';
    },
    promoOrder
  );

  // 9. Training Hours
  const trainingOrder = ['0 – 15 hrs', '16 – 30 hrs', '31 – 45 hrs', '46+ hrs'];
  const trainingGroups = groupAttritionBy(
    records,
    (r) => {
      const h = r.Training_Hours;
      if (h === null) return 'Not Recorded';
      if (h <= 15) return '0 – 15 hrs';
      if (h <= 30) return '16 – 30 hrs';
      if (h <= 45) return '31 – 45 hrs';
      return '46+ hrs';
    },
    trainingOrder
  );

  // 10. Work Mode
  const modeGroups = groupAttritionBy(records, (r) => r.Work_Mode || 'Not Recorded', [
    'Office',
    'Hybrid',
    'Remote',
  ]);

  // 11. Commute Duration
  const commuteOrder = ['0 min (Remote)', '1 – 25 min', '26 – 45 min', '46+ min'];
  const commuteGroups = groupAttritionBy(
    records,
    (r) => {
      const cm = r.Commute_Minutes;
      if (cm === null) return 'Not Recorded';
      if (cm === 0) return '0 min (Remote)';
      if (cm <= 25) return '1 – 25 min';
      if (cm <= 45) return '26 – 45 min';
      return '46+ min';
    },
    commuteOrder
  );

  const isExitOnly = active.length === 0 && leavers.length > 0;
  const noExits = leavers.length === 0;

  const peakLabel = (gs: GroupStat[]): { text: string; rate: number; exits: number; total: number } | null => {
    if (gs.length === 0) return null;
    if (isExitOnly) {
      const topExits = getTiedLeaders(gs, (g) => g.exits);
      return {
        text: formatTiedLabels(topExits.map((g) => g.label)),
        rate: topExits[0].shareOfAllExits,
        exits: topExits[0].exits,
        total: topExits[0].total,
      };
    }
    const topRate = getTiedLeaders(gs, (g) => g.attritionRate);
    return {
      text: formatTiedLabels(topRate.map((g) => g.label)),
      rate: topRate[0].attritionRate,
      exits: topRate[0].exits,
      total: topRate[0].total,
    };
  };

  const satMeanL = mean(leavers.map((r) => r.Job_Satisfaction));
  const satMeanA = mean(active.map((r) => r.Job_Satisfaction));
  const wlbMeanL = mean(leavers.map((r) => r.Work_Life_Balance));
  const wlbMeanA = mean(active.map((r) => r.Work_Life_Balance));
  const mgrMeanL = mean(leavers.map((r) => r.Manager_Rating));
  const mgrMeanA = mean(active.map((r) => r.Manager_Rating));
  const perfMeanL = mean(leavers.map((r) => r.Performance_Rating));
  const perfMeanA = mean(active.map((r) => r.Performance_Rating));
  const ctcMeanL = mean(leavers.map((r) => r.Annual_CTC_Lakh));
  const ctcMeanA = mean(active.map((r) => r.Annual_CTC_Lakh));
  const tenureMeanL = mean(leavers.map((r) => r.Tenure_Years));
  const tenureMeanA = mean(active.map((r) => r.Tenure_Years));
  const promoMeanL = mean(leavers.map((r) => r.Years_Since_Promotion));
  const promoMeanA = mean(active.map((r) => r.Years_Since_Promotion));
  const trainMeanL = mean(leavers.map((r) => r.Training_Hours));
  const trainMeanA = mean(active.map((r) => r.Training_Hours));
  const commuteMeanL = mean(leavers.map((r) => r.Commute_Minutes));
  const commuteMeanA = mean(active.map((r) => r.Commute_Minutes));

  const satTop = peakLabel(satGroups);
  const satLowGroup =
    satGroups.length > 0
      ? getTiedLeaders(satGroups, (g) => -g.attritionRate)[0]
      : null;
  const wlbTop = peakLabel(wlbGroups);
  const mgrTop = peakLabel(mgrGroups);
  const perfTop = peakLabel(perfGroups);
  const ctcTop = peakLabel(ctcGroups);
  const tenureTop = peakLabel(tenureGroups);
  const promoTop = peakLabel(promoGroups);
  const trainTop = peakLabel(trainingGroups);
  const modeTop = peakLabel(modeGroups);
  const commuteTop = peakLabel(commuteGroups);

  const otPctLeavers =
    leavers.length > 0
      ? (leavers.filter((r) => r.Overtime === 'Yes').length / leavers.length) * 100
      : null;
  const otPctActive =
    active.length > 0
      ? (active.filter((r) => r.Overtime === 'Yes').length / active.length) * 100
      : null;

  const officePctLeavers =
    leavers.length > 0
      ? (leavers.filter((r) => r.Work_Mode === 'Office').length / leavers.length) * 100
      : null;
  const officePctActive =
    active.length > 0
      ? (active.filter((r) => r.Work_Mode === 'Office').length / active.length) * 100
      : null;

  return [
    {
      id: 'overtime',
      title: 'Overtime Workload',
      category: 'Workload & Mode',
      groups: overtimeGroups,
      leaverAvg: otPctLeavers,
      activeAvg: otPctActive,
      unit: '% on Overtime',
      interpretation: noExits
        ? `0 exits in current selection (${otYes?.total ?? 0} on overtime, ${otNo?.total ?? 0} standard hours).`
        : isExitOnly
        ? `Exits-only filter: ${otYes?.exits ?? 0} exits (${formatPct(otYes?.shareOfAllExits ?? 0)} of exits) worked overtime vs ${otNo?.exits ?? 0} (${formatPct(otNo?.shareOfAllExits ?? 0)}) without overtime.`
        : otYes && otNo
        ? `Employees working overtime show a ${formatPct(otYes.attritionRate)} attrition rate (${otYes.exits}/${otYes.total}) compared to ${formatPct(otNo.attritionRate)} among non-overtime peers (${otNo.exits}/${otNo.total}), a ${otDiff >= 0 ? '+' : ''}${otDiff.toFixed(1)} pp association.`
        : 'Insufficient records in one overtime group to compare cohorts.',
    },
    {
      id: 'job_satisfaction',
      title: 'Job Satisfaction (1–5)',
      category: 'Experience & Leadership',
      groups: satGroups,
      leaverAvg: satMeanL,
      activeAvg: satMeanA,
      unit: 'avg score / 5',
      interpretation: noExits
        ? `0 exits in current selection; active workforce averages ${formatStatValue(satMeanA, { suffix: '/5' })} job satisfaction.`
        : isExitOnly && satTop
        ? `Exits-only filter: ${satTop.text} holds the largest exit count (${satTop.exits} of ${leavers.length}, ${formatPct(satTop.rate)}). Mean leaver satisfaction is ${formatStatValue(satMeanL, { suffix: '/5' })}.`
        : satTop && satLowGroup
        ? `Attrition peaks at ${satTop.text} (${formatPct(satTop.rate)}, ${satTop.exits}/${satTop.total}) and is lowest at ${satLowGroup.label} (${formatPct(satLowGroup.attritionRate)}). Overall low satisfaction (1–2) shows ${formatPct(satLowRate)} attrition vs ${formatPct(satHighRate)} for ratings 4–5.`
        : 'No job satisfaction records in current filter.',
    },
    {
      id: 'work_life_balance',
      title: 'Work-Life Balance (1–5)',
      category: 'Experience & Leadership',
      groups: wlbGroups,
      leaverAvg: wlbMeanL,
      activeAvg: wlbMeanA,
      unit: 'avg score / 5',
      interpretation: noExits
        ? `0 exits in current selection; active workforce averages ${formatStatValue(wlbMeanA, { suffix: '/5' })} work-life balance.`
        : wlbTop
        ? isExitOnly
          ? `Exits-only filter: ${wlbTop.text} accounts for the highest exit count (${wlbTop.exits} exits, ${formatPct(wlbTop.rate)} of exits). Mean leaver WLB is ${formatStatValue(wlbMeanL, { suffix: '/5' })}.`
          : `The highest attrition rate is observed in ${wlbTop.text} at ${formatPct(wlbTop.rate)} (${wlbTop.exits}/${wlbTop.total}). Leavers average ${formatStatValue(wlbMeanL, { suffix: '/5' })} compared to ${formatStatValue(wlbMeanA, { suffix: '/5' })} for retained staff.`
        : 'No work-life balance records in current filter.',
    },
    {
      id: 'manager_rating',
      title: 'Manager Rating (1–5)',
      category: 'Experience & Leadership',
      groups: mgrGroups,
      leaverAvg: mgrMeanL,
      activeAvg: mgrMeanA,
      unit: 'avg score / 5',
      interpretation: noExits
        ? `0 exits in current selection; active workforce averages ${formatStatValue(mgrMeanA, { suffix: '/5' })} manager rating.`
        : mgrTop
        ? isExitOnly
          ? `Exits-only filter: ${mgrTop.text} accounts for ${mgrTop.exits} exits (${formatPct(mgrTop.rate)} of exits). Mean leaver manager score is ${formatStatValue(mgrMeanL, { suffix: '/5' })}.`
          : `Manager rating ${mgrTop.text} carries the steepest exit rate at ${formatPct(mgrTop.rate)} (${mgrTop.exits}/${mgrTop.total}). Mean manager score is ${formatStatValue(mgrMeanL, { suffix: '/5' })} for leavers vs ${formatStatValue(mgrMeanA, { suffix: '/5' })} for active peers.`
        : 'No manager rating records in current filter.',
    },
    {
      id: 'performance_rating',
      title: 'Performance Rating (1–5)',
      category: 'Experience & Leadership',
      groups: perfGroups,
      leaverAvg: perfMeanL,
      activeAvg: perfMeanA,
      unit: 'avg score / 5',
      interpretation: noExits
        ? `0 exits in current selection; active workforce averages ${formatStatValue(perfMeanA, { suffix: '/5' })} performance rating.`
        : perfTop
        ? isExitOnly
          ? `Exits-only filter: ${perfTop.text} represents ${perfTop.exits} exits (${formatPct(perfTop.rate)} of exits). Mean leaver rating is ${formatStatValue(perfMeanL, { suffix: '/5' })}.`
          : `Highest exit rate appears in ${perfTop.text} at ${formatPct(perfTop.rate)} (${perfTop.exits}/${perfTop.total}). Mean rating is nearly identical (${formatStatValue(perfMeanL)} leavers vs ${formatStatValue(perfMeanA)} active), indicating high performers leave at substantial rates too.`
        : 'No performance rating records in current filter.',
    },
    {
      id: 'annual_ctc',
      title: 'Annual Compensation (CTC)',
      category: 'Pay, Tenure & Growth',
      groups: ctcGroups,
      leaverAvg: ctcMeanL,
      activeAvg: ctcMeanA,
      unit: 'Lakh INR avg',
      interpretation: noExits
        ? `0 exits in current selection; active workforce averages ${formatStatValue(ctcMeanA, { prefix: '₹', suffix: 'L' })} CTC.`
        : ctcTop
        ? isExitOnly
          ? `Exits-only filter: ${ctcTop.text} holds the largest exit share (${ctcTop.exits} exits, ${formatPct(ctcTop.rate)}). Mean leaver CTC is ${formatStatValue(ctcMeanL, { prefix: '₹', suffix: 'L' })}.`
          : `The ${ctcTop.text} pay band shows the highest attrition at ${formatPct(ctcTop.rate)} (${ctcTop.exits}/${ctcTop.total}). Leaver mean CTC is ${formatStatValue(ctcMeanL, { prefix: '₹', suffix: 'L' })} vs ${formatStatValue(ctcMeanA, { prefix: '₹', suffix: 'L' })} for active employees.`
        : 'No compensation records in current filter.',
    },
    {
      id: 'tenure',
      title: 'Tenure Years',
      category: 'Pay, Tenure & Growth',
      groups: tenureGroups,
      leaverAvg: tenureMeanL,
      activeAvg: tenureMeanA,
      unit: 'avg years',
      interpretation: noExits
        ? `0 exits in current selection; active workforce averages ${formatStatValue(tenureMeanA, { suffix: ' yrs' })} tenure.`
        : tenureTop
        ? isExitOnly
          ? `Exits-only filter: ${tenureTop.text} represents the largest exit cohort (${tenureTop.exits} exits, ${formatPct(tenureTop.rate)}). Mean leaver tenure is ${formatStatValue(tenureMeanL, { suffix: ' yrs' })}.`
          : `Attrition peaks in the ${tenureTop.text} tenure cohort at ${formatPct(tenureTop.rate)} (${tenureTop.exits}/${tenureTop.total}). Mean tenure of leavers is ${formatStatValue(tenureMeanL, { suffix: ' yrs' })} vs ${formatStatValue(tenureMeanA, { suffix: ' yrs' })} for active staff.`
        : 'No tenure records in current filter.',
    },
    {
      id: 'promotion_gap',
      title: 'Years Since Promotion',
      category: 'Pay, Tenure & Growth',
      groups: promoGroups,
      leaverAvg: promoMeanL,
      activeAvg: promoMeanA,
      unit: 'avg years',
      interpretation: noExits
        ? `0 exits in current selection; active workforce averages ${formatStatValue(promoMeanA, { suffix: ' yrs' })} since promotion.`
        : promoTop
        ? isExitOnly
          ? `Exits-only filter: ${promoTop.text} holds ${promoTop.exits} exits (${formatPct(promoTop.rate)} of exits). Mean gap is ${formatStatValue(promoMeanL, { suffix: ' yrs' })}.`
          : `Employees in the ${promoTop.text} since promotion band record the highest attrition rate at ${formatPct(promoTop.rate)} (${promoTop.exits}/${promoTop.total}); note that < 1 yr also reflects early-tenure turnover before a first cycle.`
        : 'No promotion-gap records in current filter.',
    },
    {
      id: 'training_hours',
      title: 'Training Hours',
      category: 'Pay, Tenure & Growth',
      groups: trainingGroups,
      leaverAvg: trainMeanL,
      activeAvg: trainMeanA,
      unit: 'avg hours',
      interpretation: noExits
        ? `0 exits in current selection; active workforce averages ${formatStatValue(trainMeanA, { decimals: 1, suffix: ' hrs' })} training.`
        : trainTop
        ? isExitOnly
          ? `Exits-only filter: ${trainTop.text} holds ${trainTop.exits} exits (${formatPct(trainTop.rate)} of exits). Mean leaver training is ${formatStatValue(trainMeanL, { decimals: 1, suffix: ' hrs' })}.`
          : `The ${trainTop.text} learning tier exhibits ${formatPct(trainTop.rate)} attrition (${trainTop.exits}/${trainTop.total}). Mean training stands at ${formatStatValue(trainMeanL, { decimals: 1, suffix: ' hrs' })} (leavers) vs ${formatStatValue(trainMeanA, { decimals: 1, suffix: ' hrs' })} (active).`
        : 'No training hour records in current filter.',
    },
    {
      id: 'work_mode',
      title: 'Work Mode',
      category: 'Workload & Mode',
      groups: modeGroups,
      leaverAvg: officePctLeavers,
      activeAvg: officePctActive,
      unit: '% In-Office',
      interpretation: noExits
        ? `0 exits in current selection; ${formatStatValue(officePctActive, { decimals: 1, suffix: '%' })} of active staff work in-office.`
        : modeTop
        ? isExitOnly
          ? `Exits-only filter: ${modeTop.text} accounts for ${modeTop.exits} of ${leavers.length} exits (${formatPct(modeTop.rate)}).`
          : `${modeTop.text} employees show the highest attrition rate at ${formatPct(modeTop.rate)} (${modeTop.exits} exits of ${modeTop.total} employees).`
        : 'No work mode records in current filter.',
    },
    {
      id: 'commute_minutes',
      title: 'Commute Duration',
      category: 'Workload & Mode',
      groups: commuteGroups,
      leaverAvg: commuteMeanL,
      activeAvg: commuteMeanA,
      unit: 'avg minutes',
      interpretation: noExits
        ? `0 exits in current selection; active workforce averages ${formatStatValue(commuteMeanA, { decimals: 1, suffix: ' min' })} commute.`
        : commuteTop
        ? isExitOnly
          ? `Exits-only filter: ${commuteTop.text} accounts for ${commuteTop.exits} exits (${formatPct(commuteTop.rate)} of exits). Mean leaver commute is ${formatStatValue(commuteMeanL, { decimals: 1, suffix: ' min' })}.`
          : `Commute band ${commuteTop.text} sees ${formatPct(commuteTop.rate)} attrition (${commuteTop.exits}/${commuteTop.total}). Mean commute is ${formatStatValue(commuteMeanL, { decimals: 1, suffix: ' min' })} for leavers vs ${formatStatValue(commuteMeanA, { decimals: 1, suffix: ' min' })} for active staff.`
        : 'No commute records in current filter.',
    },
  ];
}

export function generateStoryAnalysis(
  filtered: EmployeeRecord[],
  kpis: KPIMetrics,
  filters: FilterState,
  dimensionalPopulation: EmployeeRecord[] = filtered
): StoryAnalysis {
  if (filtered.length === 0) {
    return {
      headlineFinding: 'No records match the currently selected filter criteria.',
      context:
        'Your current combination of filters returned 0 employee records, so no attrition story can be computed.',
      insight:
        'Narrow combinations across Department, Job Level, Location, Work Mode, and Period can isolate zero-population pockets.',
      recommendedAction:
        'Reset one or more active filters to restore a measurable workforce cohort for Context–Insight–Action analysis.',
      keyInsights: [],
      recommendations: [],
      supportingStats: [],
      successMetrics: [],
    };
  }

  // When an exits-only filter (Attrition=Yes or Exit Type=Voluntary/Involuntary) is active,
  // filtered rows have 100% Attrition=Yes, so rate comparisons come from dimensionalPopulation
  // while exit volumes and exit-reason shares reflect the exact filtered exits.
  const rateSource = kpis.isExitOnlyFilter ? dimensionalPopulation : filtered;

  const deptStats = groupAttritionBy(rateSource, (r) => r.Department);
  const levelStats = groupAttritionBy(rateSource, (r) => r.Job_Level);
  const locStats = groupAttritionBy(rateSource, (r) => r.Location);
  const otStats = groupAttritionBy(rateSource, (r) => r.Overtime);

  const filteredDeptByExits = groupAttritionBy(filtered, (r) => r.Department).sort(
    (a, b) => b.exits - a.exits || a.label.localeCompare(b.label)
  );
  const filteredLevelByExits = groupAttritionBy(filtered, (r) => r.Job_Level).sort(
    (a, b) => b.exits - a.exits || a.label.localeCompare(b.label)
  );
  const filteredLocByExits = groupAttritionBy(filtered, (r) => r.Location).sort(
    (a, b) => b.exits - a.exits || a.label.localeCompare(b.label)
  );

  const exitReasons = groupAttritionBy(
    filtered.filter((r) => r.Attrition === 'Yes'),
    (r) => (r.Exit_Reason ? r.Exit_Reason : 'Not Recorded (Missing)')
  ).sort((a, b) => b.exits - a.exits || a.label.localeCompare(b.label));
  const monthly = getMonthlyExitTrends(filtered);

  const topDepts = getTiedLeaders(deptStats, (d) => d.attritionRate);
  const topDept = topDepts[0];
  const topDeptLabel = formatTiedLabels(topDepts.map((d) => d.label));

  const topLevels = getTiedLeaders(levelStats, (l) => l.attritionRate);
  const topLevel = topLevels[0];
  const topLevelLabel = formatTiedLabels(topLevels.map((l) => l.label));

  const topLocs = getTiedLeaders(locStats, (l) => l.attritionRate);
  const topLoc = topLocs[0];
  const topLocLabel = formatTiedLabels(topLocs.map((l) => l.label));

  const topExitDepts = getTiedLeaders(filteredDeptByExits, (d) => d.exits);
  const topExitDept = topExitDepts[0];
  const topExitDeptLabel = formatTiedLabels(topExitDepts.map((d) => d.label));

  const topExitLevels = getTiedLeaders(filteredLevelByExits, (l) => l.exits);
  const topExitLevel = topExitLevels[0];

  const topExitLocs = getTiedLeaders(filteredLocByExits, (l) => l.exits);
  const topExitLoc = topExitLocs[0];

  const otYes = otStats.find((s) => s.label === 'Yes');
  const otNo = otStats.find((s) => s.label === 'No');

  const recordedReasons = exitReasons.filter(
    (r) => r.label !== 'Not Recorded (Missing)'
  );
  const topReasons = getTiedLeaders(
    recordedReasons.length > 0 ? recordedReasons : exitReasons,
    (r) => r.exits
  );
  const topReason = topReasons[0];
  const topReasonLabel = formatTiedLabels(topReasons.map((r) => r.label));
  const isReasonTied = topReasons.length > 1;
  const nextDistinctReason = topReason
    ? recordedReasons.find((r) => r.exits < topReason.exits)
    : undefined;

  const peakMonths = getTiedLeaders(monthly, (m) => m.exits);
  const peakMonth = peakMonths[0] || null;
  const peakMonthLabel = formatTiedLabels(peakMonths.map((m) => m.monthLabel));

  const lowSatCohort = rateSource.filter(
    (r) => r.Job_Satisfaction !== null && r.Job_Satisfaction <= 2
  );
  const lowSatExits = lowSatCohort.filter((r) => r.Attrition === 'Yes').length;
  const lowSatRate =
    lowSatCohort.length > 0 ? (lowSatExits / lowSatCohort.length) * 100 : 0;

  const highSatCohort = rateSource.filter(
    (r) => r.Job_Satisfaction !== null && r.Job_Satisfaction >= 4
  );
  const highSatExits = highSatCohort.filter((r) => r.Attrition === 'Yes').length;
  const highSatRate =
    highSatCohort.length > 0 ? (highSatExits / highSatCohort.length) * 100 : 0;

  const scopeParts: string[] = [];
  if (filters.department !== 'All') scopeParts.push(filters.department);
  if (filters.jobLevel !== 'All') scopeParts.push(filters.jobLevel);
  if (filters.location !== 'All') scopeParts.push(filters.location);
  if (filters.workMode !== 'All') scopeParts.push(filters.workMode);
  if (filters.overtime !== 'All') scopeParts.push(`Overtime=${filters.overtime}`);
  if (filters.reportingPeriod !== 'All') scopeParts.push(filters.reportingPeriod);
  const scopeLabel =
    scopeParts.length > 0 ? scopeParts.join(' · ') : 'Full Organisation';

  const headlineFinding =
    kpis.exits === 0
      ? `Zero employee exits recorded across the ${kpis.headcount} selected employees (${scopeLabel}).`
      : kpis.isExitOnlyFilter
      ? `${kpis.exits} selected exits (${scopeLabel}) — led by ${topReason ? `${topReasonLabel} (${topReason.exits} exits${isReasonTied ? ' each' : ''})` : 'recorded drivers'} and ${topExitDept ? `${topExitDeptLabel} (${topExitDept.exits} exits, ${formatPct(topExitDept.shareOfAllExits)} share)` : 'core teams'}.`
      : `${formatPct(kpis.attritionRate)} overall attrition (${kpis.exits} exits of ${kpis.headcount} employees) — voluntary exits account for ${formatPct(kpis.voluntaryShareOfExits)}, led by ${topDept ? `${topDeptLabel} (${formatPct(topDept.attritionRate)})` : 'key teams'} and ${topLevel ? `${topLevelLabel} (${formatPct(topLevel.attritionRate)})` : 'core levels'}.`;

  const context =
    kpis.exits === 0
      ? `Within ${scopeLabel} (n = ${kpis.headcount} employees), 0 departures occurred in this selection, leaving 100.0% of selected staff active. Mean tenure of active staff is ${formatStatValue(kpis.avgTenureActive, { suffix: ' years' })}, with mean job satisfaction of ${formatStatValue(kpis.avgJobSatisfactionAll, { suffix: '/5' })} and work-life balance of ${formatStatValue(kpis.avgWorkLifeBalanceAll, { suffix: '/5' })}.`
      : kpis.isExitOnlyFilter
      ? `Across the selected ${kpis.exits} exit records (${scopeLabel}, representing ${formatPct(kpis.dimensionalHeadcount > 0 ? (kpis.exits / kpis.dimensionalHeadcount) * 100 : 0)} of the ${kpis.dimensionalHeadcount} matching employees), voluntary separations total ${kpis.voluntaryExits} (${formatPct(kpis.voluntaryShareOfExits)} of exits) and involuntary separations total ${kpis.involuntaryExits}. Departing employees averaged ${formatStatValue(kpis.avgTenureLeavers, { suffix: ' years' })} of tenure, and ${kpis.highPerformerExits} exits involved strong performers (rating 4 or 5).`
      : `Within ${scopeLabel} (n = ${kpis.headcount} employees), ${kpis.exits} employees exited, producing an attrition rate of ${formatPct(kpis.attritionRate)}. Of these exits, ${kpis.voluntaryExits} (${formatPct(kpis.voluntaryShareOfExits)} of exits; ${formatPct(kpis.voluntaryRateOfHeadcount)} of headcount) were voluntary and ${kpis.involuntaryExits} were involuntary. Departing employees averaged ${formatStatValue(kpis.avgTenureLeavers, { suffix: ' years' })} of tenure compared to ${formatStatValue(kpis.avgTenureActive, { suffix: ' years' })} for active employees.${peakMonth ? ` Monthly exit volume peaked in ${peakMonthLabel} with ${peakMonth.exits} exits.` : ''}`;

  const otClause =
    otYes && otNo
      ? `Employees working overtime show a ${formatPct(otYes.attritionRate)} exit rate (${otYes.exits}/${otYes.total}) compared to ${formatPct(otNo.attritionRate)} (${otNo.exits}/${otNo.total}) without overtime${kpis.isExitOnlyFilter ? ' across the matching workforce' : ''}. `
      : '';

  const reasonSummary = topReason
    ? isReasonTied
      ? `${topReasonLabel} (tied at ${topReason.exits} exits each, ${formatPct(topReason.shareOfAllExits)} of exits)${nextDistinctReason ? ` followed closely by ${nextDistinctReason.label} (${nextDistinctReason.exits} exits)` : ''}`
      : `${topReason.label} (${topReason.exits} exits, ${formatPct(topReason.shareOfAllExits)} of exits)${nextDistinctReason ? ` followed by ${nextDistinctReason.label} (${nextDistinctReason.exits} exits)` : ''}`
    : 'varied drivers';

  const insight =
    kpis.exits === 0
      ? `This segment exhibits zero recorded turnover across all ${kpis.headcount} employees in view, with mean job satisfaction of ${formatStatValue(kpis.avgJobSatisfactionAll, { suffix: '/5' })} and work-life balance of ${formatStatValue(kpis.avgWorkLifeBalanceAll, { suffix: '/5' })}.`
      : kpis.isExitOnlyFilter
      ? `Selected exits are concentrated by volume in ${topExitDept ? `${topExitDeptLabel} (${topExitDept.exits} exits, ${formatPct(topExitDept.shareOfAllExits)})` : 'core teams'}, ${topExitLevel ? `${topExitLevel.label} (${topExitLevel.exits} exits, ${formatPct(topExitLevel.shareOfAllExits)})` : 'key levels'}, and ${topExitLoc ? `${topExitLoc.label} (${topExitLoc.exits} exits)` : 'key hubs'}${topDept ? `; across the matching ${kpis.dimensionalHeadcount}-employee cohort, ${topDeptLabel} carries the highest attrition rate (${formatPct(topDept.attritionRate)})` : ''}. ${otClause}Top recorded exit drivers are ${reasonSummary}. These patterns reflect statistical associations rather than proven standalone causes.`
      : `Attrition concentrates disproportionately in ${topDept ? `${topDeptLabel} (${formatPct(topDept.attritionRate)}, ${topDept.exits}/${topDept.total})` : 'specific teams'}, ${topLevel ? `${topLevelLabel} (${formatPct(topLevel.attritionRate)}, ${topLevel.exits}/${topLevel.total})` : 'specific levels'}, and ${topLoc ? `${topLocLabel} (${formatPct(topLoc.attritionRate)}, ${topLoc.exits}/${topLoc.total})` : 'key offices'}. ${otClause}Low job satisfaction (ratings 1–2) is associated with ${formatPct(lowSatRate)} attrition (${lowSatExits}/${lowSatCohort.length}) versus ${formatPct(highSatRate)} among ratings 4–5 (${highSatExits}/${highSatCohort.length}). High-performer exits (ratings 4–5) total ${kpis.highPerformerExits} (${formatPct(kpis.highPerformerAttritionRate)} of ${kpis.highPerformerTotal} high performers), led by ${reasonSummary}. These patterns reflect statistical associations in the dataset rather than proven standalone causes.`;

  const recommendedAction =
    kpis.exits === 0
      ? 'Maintain current workload balance, recognition cadence, and manager check-ins while benchmarking retention practices from this stable segment for higher-attrition cohorts.'
      : `Prioritise three coordinated retention levers: (1) audit overtime allocation and sprint capacity in ${topDept ? topDeptLabel : 'high-exit departments'} where overtime cohorts show elevated exits; (2) run structured manager coaching and skip-level reviews targeting low-satisfaction teams and manager-relationship exits; and (3) review pay-band competitiveness and promotion readiness for ${topLevel ? topLevelLabel : 'early-career'} high performers whose average exit tenure is ${formatStatValue(kpis.avgTenureLeavers, { suffix: ' years' })}.`;

  const keyInsights: StoryInsightCard[] =
    kpis.exits === 0
      ? [
          {
            title: 'Zero-Exit Stability',
            stat: '0.0% Attrition',
            detail: `All ${kpis.headcount.toLocaleString()} employees in ${scopeLabel} remained active across the current filter window.`,
            tone: 'mint',
          },
          {
            title: 'Workforce Sentiment Baseline',
            stat: `${formatStatValue(kpis.avgJobSatisfactionAll, { suffix: '/5' })} Sat`,
            detail: `Mean Job Satisfaction is ${formatStatValue(kpis.avgJobSatisfactionAll, { suffix: '/5' })} and Work-Life Balance is ${formatStatValue(kpis.avgWorkLifeBalanceAll, { suffix: '/5' })}.`,
            tone: 'cyan',
          },
          {
            title: 'Retained High Performers',
            stat: `${kpis.highPerformerTotal} Rated 4–5`,
            detail: `${kpis.highPerformerTotal} strong performers (rating 4 or 5) are retained in this slice with 0 departures.`,
            tone: 'purple',
          },
        ]
      : [
          {
            title: kpis.isExitOnlyFilter ? 'Top Exit Volume Cohort' : 'Hotspot Segment',
            stat: kpis.isExitOnlyFilter && topExitDept
              ? `${topExitDeptLabel}: ${topExitDept.exits} exits`
              : topDept
              ? `${topDeptLabel}: ${formatPct(topDept.attritionRate)}`
              : 'N/A',
            detail: kpis.isExitOnlyFilter && topExitDept
              ? `${formatPct(topExitDept.shareOfAllExits)} of selected exits came from ${topExitDeptLabel}; ${topDept ? `${topDeptLabel} leads cohort rate at ${formatPct(topDept.attritionRate)} (${topDept.exits}/${topDept.total}).` : ''}`
              : topDept
              ? `${topDept.exits} exits out of ${topDept.total} employees in ${topDeptLabel}; ${topLoc ? `${topLocLabel} leads locations at ${formatPct(topLoc.attritionRate)} (${topLoc.exits}/${topLoc.total}).` : ''}`
              : 'No department breakdown available.',
            tone: 'pink',
          },
          {
            title: 'Overtime & Satisfaction Association',
            stat:
              otYes && otNo
                ? `${formatPct(otYes.attritionRate)} vs ${formatPct(otNo.attritionRate)}`
                : `Sat 1–2: ${formatPct(lowSatRate)}`,
            detail:
              otYes && otNo
                ? `${kpis.isExitOnlyFilter ? 'Cohort rates: ' : ''}Overtime staff exit at ${formatPct(otYes.attritionRate)} (${otYes.exits}/${otYes.total}) vs ${formatPct(otNo.attritionRate)} non-overtime (${otNo.exits}/${otNo.total}). Low satisfaction (1–2) shows ${formatPct(lowSatRate)} attrition.`
                : `Low job satisfaction (ratings 1–2) associates with ${formatPct(lowSatRate)} attrition (${lowSatExits}/${lowSatCohort.length}).`,
            tone: 'cyan',
          },
          {
            title: 'High-Performer & Exit Reason Signal',
            stat: `${kpis.highPerformerExits} High-Perf Exits`,
            detail: kpis.isExitOnlyFilter
              ? `${kpis.highPerformerExits} of ${kpis.exits} exits were rated 4–5. Top reason${isReasonTied ? 's (tied)' : ''}: ${topReason ? `${topReasonLabel} (${topReason.exits} each)` : 'N/A'}.`
              : `${formatPct(kpis.highPerformerAttritionRate)} of ${kpis.highPerformerTotal} rated 4–5 employees left. Top reason${isReasonTied ? 's (tied)' : ''}: ${topReason ? `${topReasonLabel} (${topReason.exits} of ${kpis.exits} exits)` : 'N/A'}.`,
            tone: 'purple',
          },
        ];

  const recommendations: StoryRecommendation[] =
    kpis.exits === 0
      ? [
          {
            priority: 'P1 — Immediate',
            title: 'Document Retention Practices in This Segment',
            action: `Capture manager cadence and workload ratios in ${scopeLabel} as an internal benchmark for higher-attrition units.`,
            targetGroup: scopeLabel,
            successMetric: 'Replicate pulse practices across high-exit departments',
          },
          {
            priority: 'P2 — Near-Term',
            title: 'Sustain Pulse & Workload Monitoring',
            action: 'Keep overtime hours balanced and maintain quarterly check-ins to preserve current 100% retention.',
            targetGroup: `${scopeLabel} · All Staff`,
            successMetric: 'Maintain Job Satisfaction >= 3.8 / 5.0',
          },
          {
            priority: 'P3 — Structural',
            title: 'Proactive Career Pathing for High Performers',
            action: `Conduct annual growth and pay calibration for the ${kpis.highPerformerTotal} high-performing staff (ratings 4–5) before tenure milestones trigger external interest.`,
            targetGroup: `${scopeLabel} · High Performers (4–5)`,
            successMetric: 'Keep high-performer voluntary turnover <= 10%',
          },
        ]
      : [
          {
            priority: 'P1 — Immediate',
            title: 'Rebalance Overtime & Peak Workload',
            action: otYes
              ? `Cap sustained overtime in ${topDept ? topDeptLabel : 'affected units'} and introduce rotation/comp-off rules where ${otYes.exits} overtime exits occurred (${formatPct(otYes.attritionRate)} cohort rate).`
              : 'Monitor workload distribution across high-pressure delivery cycles to prevent burnout-driven exits.',
            targetGroup: `${topDept ? topDeptLabel : 'All Departments'} · Overtime Cohort`,
            successMetric: 'Reduce overtime cohort attrition gap within 2 quarters',
          },
          {
            priority: 'P2 — Near-Term',
            title: 'Strengthen Manager Coaching & Early Check-ins',
            action:
              'Deploy structured 30-60-90 stay interviews and manager effectiveness coaching focused on teams with manager or satisfaction ratings of 1–2.',
            targetGroup: `${topLoc ? topLocLabel : 'All Locations'} · Early-Tenure Cohort`,
            successMetric: 'Lift average Job Satisfaction & Manager Rating by +0.4 pts',
          },
          {
            priority: 'P3 — Structural',
            title: 'Refresh Career Mobility & Pay Benchmarking',
            action: `Review promotion velocity and CTC bands for ${topLevel ? topLevelLabel : 'key levels'} and rating 4–5 performers approaching ${formatStatValue(kpis.avgTenureLeavers, { suffix: ' yrs' })} tenure.`,
            targetGroup: `${topLevel ? topLevelLabel : 'All Levels'} · High Performers (4–5)`,
            successMetric: `Lower high-performer attrition below ${Math.max(4, Math.round(kpis.highPerformerAttritionRate * 0.7))}%`,
          },
        ];

  const supportingStats = [
    {
      label: 'Selection Headcount',
      value: `${kpis.headcount.toLocaleString()}`,
      denominator: kpis.isExitOnlyFilter
        ? `Exits-only filter (${kpis.dimensionalHeadcount.toLocaleString()} matching total cohort)`
        : 'All rows in current filter selection',
    },
    {
      label: kpis.isExitOnlyFilter ? 'Share of Matching Cohort' : 'Total Attrition Rate',
      value: kpis.isExitOnlyFilter
        ? formatPct(kpis.dimensionalHeadcount > 0 ? (kpis.exits / kpis.dimensionalHeadcount) * 100 : 0)
        : formatPct(kpis.attritionRate),
      denominator: kpis.isExitOnlyFilter
        ? `${kpis.exits} selected exits / ${kpis.dimensionalHeadcount} matching employees`
        : `${kpis.exits} exits / ${kpis.headcount} employees`,
    },
    {
      label: 'Voluntary Exit Share',
      value: kpis.exits > 0 ? formatPct(kpis.voluntaryShareOfExits) : 'N/A',
      denominator: `${kpis.voluntaryExits} voluntary / ${kpis.exits} total exits`,
    },
    {
      label: kpis.isExitOnlyFilter ? 'High-Performer Share of Exits' : 'High-Performer Attrition',
      value: kpis.isExitOnlyFilter
        ? formatPct(kpis.exits > 0 ? (kpis.highPerformerExits / kpis.exits) * 100 : 0)
        : formatPct(kpis.highPerformerAttritionRate),
      denominator: kpis.isExitOnlyFilter
        ? `${kpis.highPerformerExits} rated 4–5 / ${kpis.exits} selected exits`
        : `${kpis.highPerformerExits} exits / ${kpis.highPerformerTotal} rated 4–5`,
    },
    {
      label: 'Avg Tenure of Leavers',
      value: formatStatValue(kpis.avgTenureLeavers, { suffix: ' yrs' }),
      denominator: `n = ${kpis.exits} leavers (Active: ${formatStatValue(kpis.avgTenureActive, { suffix: ' yrs' })})`,
    },
    {
      label: isReasonTied ? 'Top Recorded Exit Reasons (Tied)' : 'Top Recorded Exit Reason',
      value: topReason ? topReasonLabel : 'N/A',
      denominator: topReason
        ? `${topReason.exits}${isReasonTied ? ' each' : ''} of ${kpis.exits} exits (${formatPct(topReason.shareOfAllExits)})`
        : 'No exits',
    },
  ];

  const baselineAttrition = kpis.isExitOnlyFilter
    ? kpis.dimensionalHeadcount > 0
      ? (kpis.exits / kpis.dimensionalHeadcount) * 100
      : 0
    : kpis.attritionRate;
  const targetAttrition = Math.max(5, Number((baselineAttrition * 0.75).toFixed(1)));
  const baselineHp = kpis.isExitOnlyFilter
    ? (() => {
        const hpAll = dimensionalPopulation.filter(
          (r) => r.Performance_Rating !== null && r.Performance_Rating >= 4
        );
        const hpEx = hpAll.filter((r) => r.Attrition === 'Yes').length;
        return hpAll.length > 0 ? (hpEx / hpAll.length) * 100 : 0;
      })()
    : kpis.highPerformerAttritionRate;
  const targetHp = Math.max(4, Number((baselineHp * 0.7).toFixed(1)));

  const baselineVolRate = kpis.isExitOnlyFilter
    ? kpis.dimensionalHeadcount > 0
      ? (kpis.voluntaryExits / kpis.dimensionalHeadcount) * 100
      : 0
    : kpis.voluntaryRateOfHeadcount;

  const successMetrics = [
    {
      metric: 'Overall Attrition Rate',
      baseline: formatPct(baselineAttrition),
      target: kpis.exits === 0 ? 'Maintain <= 5.0%' : `<= ${targetAttrition}%`,
      cadence: 'Monthly & Quarterly CHRO Review',
    },
    {
      metric: 'Voluntary Attrition Rate',
      baseline: formatPct(baselineVolRate),
      target: kpis.exits === 0 ? 'Maintain <= 4.0%' : `<= ${Math.max(4, Number((baselineVolRate * 0.75).toFixed(1)))}%`,
      cadence: 'Quarterly Retention Audit',
    },
    {
      metric: 'High-Performer (4–5) Attrition',
      baseline: formatPct(baselineHp),
      target: kpis.exits === 0 ? 'Maintain <= 5.0%' : `<= ${targetHp}%`,
      cadence: 'Bi-annual Talent Calibration',
    },
    {
      metric: 'Avg Job Satisfaction Score',
      baseline: `${formatNum(kpis.avgJobSatisfactionAll)} / 5.0`,
      target: '>= 3.8 / 5.0',
      cadence: 'Quarterly Pulse Survey',
    },
  ];

  return {
    headlineFinding,
    context,
    insight,
    recommendedAction,
    keyInsights,
    recommendations,
    supportingStats,
    successMetrics,
  };
}

export function buildDynamicActionItems(
  filtered: EmployeeRecord[],
  kpis: KPIMetrics,
  savedStatuses: Record<string, { status: ActionItem['status']; notes: string; updatedAt: string }>,
  dimensionalPopulation: EmployeeRecord[] = filtered
): ActionItem[] {
  const rateSource = kpis.isExitOnlyFilter ? dimensionalPopulation : filtered;

  const otYes = rateSource.filter((r) => r.Overtime === 'Yes');
  const otYesExits = otYes.filter((r) => r.Attrition === 'Yes').length;
  const otNo = rateSource.filter((r) => r.Overtime === 'No');
  const otNoExits = otNo.filter((r) => r.Attrition === 'Yes').length;
  const otYesRate = otYes.length > 0 ? (otYesExits / otYes.length) * 100 : 0;
  const otNoRate = otNo.length > 0 ? (otNoExits / otNo.length) * 100 : 0;

  const lowMgr = rateSource.filter((r) => r.Manager_Rating !== null && r.Manager_Rating <= 2);
  const lowMgrExits = lowMgr.filter((r) => r.Attrition === 'Yes').length;
  const lowMgrRate = lowMgr.length > 0 ? (lowMgrExits / lowMgr.length) * 100 : 0;

  const highMgr = rateSource.filter((r) => r.Manager_Rating !== null && r.Manager_Rating >= 4);
  const highMgrExits = highMgr.filter((r) => r.Attrition === 'Yes').length;
  const highMgrRate = highMgr.length > 0 ? (highMgrExits / highMgr.length) * 100 : 0;

  const leavers = filtered.filter((r) => r.Attrition === 'Yes');
  const payOrGrowthExits = leavers.filter(
    (r) => r.Exit_Reason === 'Better pay' || r.Exit_Reason === 'Career growth'
  ).length;
  const promoStalled = rateSource.filter(
    (r) => r.Years_Since_Promotion !== null && r.Years_Since_Promotion >= 2
  );
  const promoStalledExits = promoStalled.filter((r) => r.Attrition === 'Yes').length;
  const promoStalledRate =
    promoStalled.length > 0 ? (promoStalledExits / promoStalled.length) * 100 : 0;

  const deptStats = groupAttritionBy(rateSource, (r) => r.Department);
  const topDepts = getTiedLeaders(deptStats, (d) => d.attritionRate);
  const topDeptLabel = formatTiedLabels(topDepts.map((d) => d.label));

  const otFilteredExits = leavers.filter((r) => r.Overtime === 'Yes').length;
  const wlbReasonExits = leavers.filter((r) => r.Exit_Reason === 'Work-life balance').length;
  const mgrReasonExits = leavers.filter((r) => r.Exit_Reason === 'Manager relationship').length;

  const baseItems: Omit<ActionItem, 'status' | 'notes' | 'updatedAt'>[] = [
    {
      id: 'act-workload-overtime',
      priority: 'High Priority',
      focusArea: 'Workload & Overtime Management',
      title: 'Rebalance Overtime Allocation & Guardrail Peak Shifts',
      problem: `Overtime cohorts exhibit elevated attrition compared with non-overtime peers, especially inside ${topDepts.length > 0 ? topDeptLabel : 'high-load functions'}.`,
      supportingData: kpis.isExitOnlyFilter
        ? `Selected overtime exits: ${otFilteredExits}/${kpis.exits}. Matching workforce attrition: Overtime=Yes ${formatPct(otYesRate)} (${otYesExits}/${otYes.length}) vs Overtime=No ${formatPct(otNoRate)} (${otNoExits}/${otNo.length}). Work-life balance exits: ${wlbReasonExits}/${kpis.exits}.`
        : `Overtime=Yes attrition: ${formatPct(otYesRate)} (${otYesExits}/${otYes.length}) vs Overtime=No: ${formatPct(otNoRate)} (${otNoExits}/${otNo.length}). Work-life balance exits total ${wlbReasonExits} of ${kpis.exits} exits.`,
      intervention:
        'Set a rolling monthly overtime cap per team, automate comp-off recovery windows after high-intensity sprints, and redistribute shift coverage in hotspot departments.',
      expectedBenefit:
        'Reduces burnout-linked voluntary attrition and stabilizes work-life balance scores across delivery teams.',
      kpiToMeasure: 'Overtime-Cohort Attrition Rate & Avg Work-Life Balance Score',
      reviewPeriod: '30 / 60 / 90-Day Monthly Ops Cadence',
      owner: 'VP People Ops & Department Heads',
    },
    {
      id: 'act-manager-engagement',
      priority: 'Medium-High Priority',
      focusArea: 'Manager Effectiveness & Engagement',
      title: 'Launch Manager Coaching & Stay-Interview Program',
      problem:
        'Low manager ratings and low job satisfaction correlate strongly with voluntary departures, including early-tenure exits.',
      supportingData: `${kpis.isExitOnlyFilter ? 'Matching workforce rates — ' : ''}Manager Rating 1–2 attrition: ${formatPct(lowMgrRate)} (${lowMgrExits}/${lowMgr.length}) vs Rating 4–5: ${formatPct(highMgrRate)} (${highMgrExits}/${highMgr.length}). Manager-relationship exits in selection: ${mgrReasonExits} of ${kpis.exits}.`,
      intervention:
        'Deliver targeted leadership coaching for managers in low-satisfaction pockets, mandate structured quarterly stay interviews, and track team pulse scores.',
      expectedBenefit:
        'Improves frontline manager capability, builds psychological safety, and reduces preventable manager-related exits.',
      kpiToMeasure: 'Avg Manager Rating, Job Satisfaction Score & 90-Day Retention',
      reviewPeriod: 'Quarterly Pulse & Leadership Calibration',
      owner: 'HR Business Partners & L&D Lead',
    },
    {
      id: 'act-career-compensation',
      priority: 'Strategic Priority',
      focusArea: 'Career Growth, Promotions & Compensation',
      title: 'Accelerate Internal Mobility & Market Pay Alignment',
      problem:
        'Better pay and career growth remain leading recorded exit reasons, affecting both entry/executive bands and strong performers (rating 4–5).',
      supportingData: `Better pay + Career growth account for ${payOrGrowthExits} of ${kpis.exits} exits (${kpis.exits > 0 ? formatPct((payOrGrowthExits / kpis.exits) * 100) : '0.0%'}). ${kpis.isExitOnlyFilter ? 'Matching cohort ' : 'Employees '}with >=2 yrs since promotion show ${formatPct(promoStalledRate)} attrition (${promoStalledExits}/${promoStalled.length}); High-performer exits: ${kpis.highPerformerExits}.`,
      intervention:
        'Conduct market CTC benchmarking for high-attrition job levels, establish transparent 18–24 month career progression rubrics, and prioritize high performers for retention & growth tracks.',
      expectedBenefit:
        'Retains critical institutional talent (ratings 4–5) and slows mid-tenure voluntary poaching.',
      kpiToMeasure: 'High-Performer Attrition Rate & Internal Promotion Velocity',
      reviewPeriod: 'Bi-Annual Compensation & Talent Review',
      owner: 'Total Rewards Lead & CHRO',
    },
  ];

  return baseItems.map((item) => {
    const saved = savedStatuses[item.id];
    return {
      ...item,
      status: saved?.status || 'Not Started',
      notes: saved?.notes || '',
      updatedAt: saved?.updatedAt || '',
    };
  });
}
