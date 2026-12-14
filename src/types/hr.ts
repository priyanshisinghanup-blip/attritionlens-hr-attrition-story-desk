export type PageId =
  | 'overview'
  | 'analytics'
  | 'deep-dive'
  | 'employee-insights'
  | 'story-desk'
  | 'action-centre'
  | 'data-explorer';

export type ActionStatus = 'Not Started' | 'In Progress' | 'Completed';

export interface EmployeeRecord {
  Employee_ID: string;
  Department: string;
  Job_Level: string;
  Location: string;
  Gender: string;
  Age: number | null;
  Tenure_Years: number | null;
  Annual_CTC_Lakh: number | null;
  Work_Mode: string;
  Commute_Minutes: number | null;
  Overtime: string;
  Job_Satisfaction: number | null;
  Work_Life_Balance: number | null;
  Manager_Rating: number | null;
  Performance_Rating: number | null;
  Years_Since_Promotion: number | null;
  Training_Hours: number | null;
  Attrition: 'Yes' | 'No' | string;
  Exit_Date: string;
  Exit_Type: string;
  Exit_Reason: string;
}

export interface FilterState {
  department: string;
  jobLevel: string;
  location: string;
  workMode: string;
  overtime: string;
  attrition: string;
  exitType: string;
  reportingPeriod: string;
}

export interface ColumnProfile {
  name: string;
  group: 'Profile' | 'Job & Pay' | 'Experience' | 'Exit' | 'Other';
  dataType: 'String' | 'Number' | 'Date' | 'Categorical';
  missingCount: number;
  uniqueCount: number;
  sampleValues: string[];
  required: boolean;
  present: boolean;
}

export interface DatasetValidation {
  isValid: boolean;
  missingRequiredColumns: string[];
  extraColumns: string[];
  totalRows: number;
  validRows: number;
  duplicateIds: string[];
  exactDuplicateRows: number;
  missingValuesTotal: number;
  columnProfiles: ColumnProfile[];
  warnings: string[];
}

export interface DatasetMeta {
  fileName: string;
  sourceType: 'Built-in' | 'CSV Upload' | 'Excel Upload';
  sheetName?: string;
  loadedAt: string;
  fileSizeBytes: number;
  reportingPeriodLabel: string;
  validation: DatasetValidation;
}

export interface KPIMetrics {
  headcount: number;
  exits: number;
  activeCount: number;
  attritionRate: number;
  voluntaryExits: number;
  involuntaryExits: number;
  unknownExitTypeCount: number;
  voluntaryRateOfHeadcount: number;
  voluntaryShareOfExits: number;
  highPerformerExits: number;
  highPerformerTotal: number;
  highPerformerAttritionRate: number;
  avgTenureLeavers: number | null;
  avgTenureActive: number | null;
  avgJobSatisfactionAll: number | null;
  avgJobSatisfactionLeavers: number | null;
  avgWorkLifeBalanceAll: number | null;
  avgWorkLifeBalanceLeavers: number | null;
  avgCtcAll: number | null;
  avgCtcLeavers: number | null;
  dimensionalHeadcount: number;
  isExitOnlyFilter: boolean;
}

export interface GroupStat {
  label: string;
  total: number;
  exits: number;
  active: number;
  voluntaryExits: number;
  involuntaryExits: number;
  attritionRate: number;
  shareOfAllExits: number;
  avgTenureLeavers: number | null;
  avgCtc: number | null;
}

export interface MonthlyTrendPoint {
  monthKey: string;
  monthLabel: string;
  exits: number;
  voluntary: number;
  involuntary: number;
  cumulativeExits: number;
}

export interface StoryInsightCard {
  title: string;
  stat: string;
  detail: string;
  tone: 'cyan' | 'purple' | 'pink' | 'mint' | 'amber';
}

export interface StoryRecommendation {
  priority: 'P1 — Immediate' | 'P2 — Near-Term' | 'P3 — Structural';
  title: string;
  action: string;
  targetGroup: string;
  successMetric: string;
}

export interface StoryAnalysis {
  headlineFinding: string;
  context: string;
  insight: string;
  recommendedAction: string;
  keyInsights: StoryInsightCard[];
  recommendations: StoryRecommendation[];
  supportingStats: { label: string; value: string; denominator: string }[];
  successMetrics: { metric: string; baseline: string; target: string; cadence: string }[];
}

export interface ActionItem {
  id: string;
  priority: 'High Priority' | 'Medium-High Priority' | 'Strategic Priority';
  focusArea: string;
  title: string;
  problem: string;
  supportingData: string;
  intervention: string;
  expectedBenefit: string;
  kpiToMeasure: string;
  reviewPeriod: string;
  status: ActionStatus;
  owner: string;
  notes: string;
  updatedAt: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
