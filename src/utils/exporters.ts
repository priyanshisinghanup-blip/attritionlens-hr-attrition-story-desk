import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  ActionItem,
  DatasetMeta,
  EmployeeRecord,
  FilterState,
  KPIMetrics,
  StoryAnalysis,
} from '../types/hr';
import { formatPct, formatStatValue, groupAttritionBy } from './analytics';

function triggerDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function getActiveFilterSummary(filters: FilterState): string {
  const parts: string[] = [];
  if (filters.department !== 'All') parts.push(`Department: ${filters.department}`);
  if (filters.jobLevel !== 'All') parts.push(`Job Level: ${filters.jobLevel}`);
  if (filters.location !== 'All') parts.push(`Location: ${filters.location}`);
  if (filters.workMode !== 'All') parts.push(`Work Mode: ${filters.workMode}`);
  if (filters.overtime !== 'All') parts.push(`Overtime: ${filters.overtime}`);
  if (filters.attrition !== 'All') parts.push(`Attrition: ${filters.attrition}`);
  if (filters.exitType !== 'All') parts.push(`Exit Type: ${filters.exitType}`);
  if (filters.reportingPeriod !== 'All') parts.push(`Period: ${filters.reportingPeriod}`);
  return parts.length > 0 ? parts.join(' | ') : 'None (Full Dataset)';
}

export function exportFilteredCSV(records: EmployeeRecord[], filters: FilterState) {
  const worksheet = XLSX.utils.json_to_sheet(records);
  const csv = XLSX.utils.sheet_to_csv(worksheet);
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
  const suffix = filters.department !== 'All' ? `_${filters.department.replace(/\s+/g, '_')}` : '';
  triggerDownload(blob, `AttritionLens_Filtered_Data${suffix}.csv`);
}

export function exportAnalyticalSummaryExcel(
  records: EmployeeRecord[],
  kpis: KPIMetrics,
  filters: FilterState,
  meta: DatasetMeta
) {
  const wb = XLSX.utils.book_new();

  const kpiRows = [
    { Metric: 'Dataset File', Value: meta.fileName, Notes: meta.reportingPeriodLabel },
    { Metric: 'Active Filters', Value: getActiveFilterSummary(filters), Notes: '' },
    { Metric: 'Selection Headcount', Value: kpis.headcount, Notes: 'Total rows in current filter' },
    { Metric: 'Total Employee Exits', Value: kpis.exits, Notes: 'Attrition = Yes' },
    { Metric: 'Overall Attrition Rate (%)', Value: Number(kpis.attritionRate.toFixed(2)), Notes: `${kpis.exits} / ${kpis.headcount}` },
    { Metric: 'Voluntary Exits', Value: kpis.voluntaryExits, Notes: `${formatPct(kpis.voluntaryShareOfExits)} of exits` },
    { Metric: 'Involuntary Exits', Value: kpis.involuntaryExits, Notes: '' },
    { Metric: 'High-Performer (4-5) Exits', Value: kpis.highPerformerExits, Notes: `${formatPct(kpis.highPerformerAttritionRate)} of ${kpis.highPerformerTotal} rated 4-5` },
    { Metric: 'Avg Tenure of Leavers (yrs)', Value: kpis.avgTenureLeavers !== null ? Number(kpis.avgTenureLeavers.toFixed(2)) : 'N/A', Notes: '' },
    { Metric: 'Avg Job Satisfaction (All)', Value: kpis.avgJobSatisfactionAll !== null ? Number(kpis.avgJobSatisfactionAll.toFixed(2)) : 'N/A', Notes: 'Scale 1-5' },
    { Metric: 'Avg Work-Life Balance (All)', Value: kpis.avgWorkLifeBalanceAll !== null ? Number(kpis.avgWorkLifeBalanceAll.toFixed(2)) : 'N/A', Notes: 'Scale 1-5' },
  ];

  const deptRows = groupAttritionBy(records, (r) => r.Department).map((d) => ({
    Department: d.label,
    Headcount: d.total,
    Exits: d.exits,
    Voluntary_Exits: d.voluntaryExits,
    Involuntary_Exits: d.involuntaryExits,
    Attrition_Rate_Pct: Number(d.attritionRate.toFixed(2)),
    Share_Of_Exits_Pct: Number(d.shareOfAllExits.toFixed(2)),
    Avg_Leaver_Tenure_Yrs: d.avgTenureLeavers !== null ? Number(d.avgTenureLeavers.toFixed(2)) : 'N/A',
  }));

  const levelRows = groupAttritionBy(records, (r) => r.Job_Level).map((d) => ({
    Job_Level: d.label,
    Headcount: d.total,
    Exits: d.exits,
    Attrition_Rate_Pct: Number(d.attritionRate.toFixed(2)),
    Share_Of_Exits_Pct: Number(d.shareOfAllExits.toFixed(2)),
  }));

  const locRows = groupAttritionBy(records, (r) => r.Location).map((d) => ({
    Location: d.label,
    Headcount: d.total,
    Exits: d.exits,
    Attrition_Rate_Pct: Number(d.attritionRate.toFixed(2)),
    Share_Of_Exits_Pct: Number(d.shareOfAllExits.toFixed(2)),
  }));

  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(kpiRows), 'Executive Summary');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(deptRows), 'By Department');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(levelRows), 'By Job Level');
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(locRows), 'By Location');

  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbout], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  triggerDownload(blob, 'AttritionLens_Analytical_Summary.xlsx');
}

export function downloadStoryBrief(
  story: StoryAnalysis,
  kpis: KPIMetrics,
  filters: FilterState,
  meta: DatasetMeta
) {
  const lines: string[] = [
    'ATTRITIONLENS — HR ATTRITION STORY DESK',
    'Executive Context–Insight–Action Brief',
    '====================================================================',
    `Reporting Period : ${meta.reportingPeriodLabel}`,
    `Dataset Source   : ${meta.fileName}`,
    `Active Filters   : ${getActiveFilterSummary(filters)}`,
    `Selection Count  : ${kpis.headcount} employees (${kpis.exits} exits, ${formatPct(kpis.attritionRate)} attrition rate)`,
    '',
    'HEADLINE FINDING',
    '--------------------------------------------------------------------',
    story.headlineFinding,
    '',
    '01. CONTEXT',
    '--------------------------------------------------------------------',
    story.context,
    '',
    '02. INSIGHT',
    '--------------------------------------------------------------------',
    story.insight,
    '',
    '03. RECOMMENDED ACTION',
    '--------------------------------------------------------------------',
    story.recommendedAction,
    '',
    'KEY INSIGHTS',
    '--------------------------------------------------------------------',
    ...story.keyInsights.map((k, i) => `${i + 1}. ${k.title} [${k.stat}]\n   ${k.detail}`),
    '',
    'PRIORITY RECOMMENDATIONS',
    '--------------------------------------------------------------------',
    ...story.recommendations.map(
      (r, i) =>
        `${i + 1}. [${r.priority}] ${r.title}\n   Target: ${r.targetGroup}\n   Action: ${r.action}\n   Success Metric: ${r.successMetric}`
    ),
    '',
    'SUPPORTING METRICS',
    '--------------------------------------------------------------------',
    ...story.supportingStats.map((s) => `- ${s.label}: ${s.value} (${s.denominator})`),
    '',
    'NOTE: Statistical patterns indicate associations within the filtered HR dataset and do not establish standalone causation.',
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/plain;charset=utf-8;' });
  triggerDownload(blob, 'AttritionLens_Context_Insight_Action_Story.txt');
}

function toPdfText(text: string): string {
  return text
    .replace(/\u20B9/g, 'INR ')
    .replace(/\u2265/g, '>=')
    .replace(/\u2264/g, '<=')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u00B7/g, '|')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"');
}

export function generateExecutivePDFReport(
  records: EmployeeRecord[],
  kpis: KPIMetrics,
  story: StoryAnalysis,
  actions: ActionItem[],
  filters: FilterState,
  meta: DatasetMeta
) {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();

  // Header Banner
  doc.setFillColor(9, 13, 31);
  doc.rect(0, 0, pageWidth, 88, 'F');

  doc.setFillColor(155, 92, 255);
  doc.rect(0, 84, pageWidth, 4, 'F');

  doc.setTextColor(247, 248, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('ATTRITIONLENS', 40, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(33, 212, 253);
  doc.text('HR ATTRITION STORY DESK  |  EXECUTIVE RETENTION REPORT', 40, 56);

  doc.setTextColor(180, 190, 220);
  doc.setFontSize(8.5);
  doc.text(toPdfText(`Reporting Period: ${meta.reportingPeriodLabel}`), 40, 72);
  doc.text(
    `Generated: ${new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    })}`,
    pageWidth - 150,
    72
  );

  // Active Filter Strip
  let y = 110;
  doc.setTextColor(21, 26, 53);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.text('ACTIVE SELECTION & DATASET', 40, y);

  y += 14;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(75, 85, 120);
  const filterText = toPdfText(
    `Dataset: ${meta.fileName}  |  Filters: ${getActiveFilterSummary(filters)}`
  );
  const wrappedFilter = doc.splitTextToSize(filterText, pageWidth - 80);
  doc.text(wrappedFilter, 40, y);
  y += wrappedFilter.length * 12 + 10;

  // Headline Finding Box
  doc.setFillColor(244, 246, 252);
  doc.setDrawColor(155, 92, 255);
  const headlineLines = doc.splitTextToSize(
    toPdfText(story.headlineFinding),
    pageWidth - 104
  );
  const boxH = headlineLines.length * 13 + 28;
  doc.roundedRect(40, y, pageWidth - 80, boxH, 4, 4, 'FD');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(107, 46, 214);
  doc.text('HEADLINE FINDING', 52, y + 16);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(9, 13, 31);
  doc.text(headlineLines, 52, y + 30);
  y += boxH + 18;

  // KPI Summary Table
  autoTable(doc, {
    startY: y,
    margin: { left: 40, right: 40 },
    head: [['Metric', 'Value', 'Denominator / Context']],
    body: [
      ['Total Headcount (Selection)', `${kpis.headcount}`, 'All employees in current filter'],
      ['Total Employee Exits', `${kpis.exits}`, 'Employees with Attrition = Yes'],
      ['Overall Attrition Rate', formatPct(kpis.attritionRate), `${kpis.exits} / ${kpis.headcount} selected`],
      ['Voluntary Exits', `${kpis.voluntaryExits}`, `${formatPct(kpis.voluntaryShareOfExits)} of exits (${formatPct(kpis.voluntaryRateOfHeadcount)} of headcount)`],
      ['Involuntary Exits', `${kpis.involuntaryExits}`, `${kpis.exits > 0 ? formatPct((kpis.involuntaryExits / kpis.exits) * 100) : '0.0%'} of exits`],
      ['High-Performer Exits (4-5)', `${kpis.highPerformerExits}`, `${formatPct(kpis.highPerformerAttritionRate)} of ${kpis.highPerformerTotal} rated 4-5`],
      ['Avg Tenure of Leavers', formatStatValue(kpis.avgTenureLeavers, { suffix: ' yrs' }), `Active avg: ${formatStatValue(kpis.avgTenureActive, { suffix: ' yrs' })}`],
      ['Avg Job Satisfaction / WLB', `${formatStatValue(kpis.avgJobSatisfactionAll)} / ${formatStatValue(kpis.avgWorkLifeBalanceAll)}`, 'Scale 1.0 to 5.0 (all selected)'],
    ],
    headStyles: { fillColor: [21, 26, 53], textColor: [247, 248, 255], fontSize: 9 },
    bodyStyles: { fontSize: 8.5, textColor: [21, 26, 53] },
    alternateRowStyles: { fillColor: [247, 248, 255] },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;

  // Context - Insight - Action
  const addStorySection = (label: string, body: string) => {
    if (y > 730) {
      doc.addPage();
      y = 48;
    }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.setTextColor(21, 26, 53);
    doc.text(label, 40, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    doc.setTextColor(55, 65, 95);
    const wrapped = doc.splitTextToSize(toPdfText(body), pageWidth - 80);
    doc.text(wrapped, 40, y);
    y += wrapped.length * 12 + 12;
  };

  addStorySection('CONTEXT', story.context);
  addStorySection('INSIGHT', story.insight);
  addStorySection('RECOMMENDED ACTION', story.recommendedAction);

  // Department Breakdown Table
  if (y > 650) {
    doc.addPage();
    y = 48;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(21, 26, 53);
  doc.text('WORKFORCE ATTRITION SUMMARY BY DEPARTMENT', 40, y);
  y += 8;

  const deptRows = groupAttritionBy(records, (r) => r.Department).map((d) => [
    toPdfText(d.label),
    `${d.total}`,
    `${d.exits}`,
    `${d.voluntaryExits}`,
    formatPct(d.attritionRate),
    formatPct(d.shareOfAllExits),
  ]);

  autoTable(doc, {
    startY: y,
    margin: { left: 40, right: 40 },
    head: [['Department', 'Headcount', 'Exits', 'Voluntary', 'Attrition Rate', 'Exit Share']],
    body: deptRows,
    headStyles: { fillColor: [21, 26, 53], textColor: [247, 248, 255], fontSize: 8.5 },
    bodyStyles: { fontSize: 8.5 },
    alternateRowStyles: { fillColor: [247, 248, 255] },
  });

  y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;

  // Priority Action Plan Table
  if (y > 640) {
    doc.addPage();
    y = 48;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(21, 26, 53);
  doc.text('HR PRIORITY ACTION PLAN', 40, y);
  y += 8;

  autoTable(doc, {
    startY: y,
    margin: { left: 40, right: 40 },
    head: [['Priority', 'Focus Area', 'Intervention', 'KPI & Review', 'Status']],
    body: actions.map((a) => [
      toPdfText(a.priority),
      toPdfText(a.focusArea),
      toPdfText(a.intervention),
      toPdfText(`${a.kpiToMeasure} (${a.reviewPeriod})`),
      toPdfText(a.status),
    ]),
    headStyles: { fillColor: [21, 26, 53], textColor: [247, 248, 255], fontSize: 8 },
    bodyStyles: { fontSize: 8 },
    columnStyles: { 2: { cellWidth: 185 } },
    alternateRowStyles: { fillColor: [247, 248, 255] },
  });

  // Footer note on every page
  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i += 1) {
    doc.setPage(i);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(120, 130, 160);
    doc.text(
      'AttritionLens | Associations in workforce data do not establish causation. Individual Employee_IDs excluded.',
      40,
      doc.internal.pageSize.getHeight() - 22
    );
    doc.text(
      `Page ${i} of ${pageCount}`,
      pageWidth - 85,
      doc.internal.pageSize.getHeight() - 22
    );
  }

  doc.save('AttritionLens_Executive_Report.pdf');
}
