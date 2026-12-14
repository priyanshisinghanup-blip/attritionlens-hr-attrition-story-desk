import * as XLSX from 'xlsx';
import {
  ColumnProfile,
  DatasetMeta,
  DatasetValidation,
  EmployeeRecord,
} from '../types/hr';

export const BUILTIN_DATASET_URL = '/assets/aistudio/HR_Attrition_Dataset_44ac881b.csv';

export const EXPECTED_COLUMNS: {
  name: keyof EmployeeRecord;
  group: ColumnProfile['group'];
  dataType: ColumnProfile['dataType'];
  required: boolean;
}[] = [
  { name: 'Employee_ID', group: 'Profile', dataType: 'String', required: true },
  { name: 'Department', group: 'Profile', dataType: 'Categorical', required: true },
  { name: 'Job_Level', group: 'Profile', dataType: 'Categorical', required: true },
  { name: 'Location', group: 'Profile', dataType: 'Categorical', required: true },
  { name: 'Gender', group: 'Profile', dataType: 'Categorical', required: false },
  { name: 'Age', group: 'Profile', dataType: 'Number', required: false },
  { name: 'Tenure_Years', group: 'Job & Pay', dataType: 'Number', required: true },
  { name: 'Annual_CTC_Lakh', group: 'Job & Pay', dataType: 'Number', required: true },
  { name: 'Work_Mode', group: 'Job & Pay', dataType: 'Categorical', required: true },
  { name: 'Commute_Minutes', group: 'Job & Pay', dataType: 'Number', required: false },
  { name: 'Overtime', group: 'Job & Pay', dataType: 'Categorical', required: true },
  { name: 'Job_Satisfaction', group: 'Experience', dataType: 'Number', required: true },
  { name: 'Work_Life_Balance', group: 'Experience', dataType: 'Number', required: true },
  { name: 'Manager_Rating', group: 'Experience', dataType: 'Number', required: true },
  { name: 'Performance_Rating', group: 'Experience', dataType: 'Number', required: true },
  { name: 'Years_Since_Promotion', group: 'Experience', dataType: 'Number', required: true },
  { name: 'Training_Hours', group: 'Experience', dataType: 'Number', required: false },
  { name: 'Attrition', group: 'Exit', dataType: 'Categorical', required: true },
  { name: 'Exit_Date', group: 'Exit', dataType: 'Date', required: false },
  { name: 'Exit_Type', group: 'Exit', dataType: 'Categorical', required: false },
  { name: 'Exit_Reason', group: 'Exit', dataType: 'Categorical', required: false },
];

const CORE_MATCH_COLUMNS = ['Employee_ID', 'Department', 'Attrition', 'Job_Level', 'Location'];

function cleanCell(val: unknown): string {
  if (val === null || val === undefined) return '';
  return String(val).replace(/^\uFEFF/, '').trim();
}

function parseNumberOrNull(val: unknown): number | null {
  const s = cleanCell(val);
  if (s === '' || s.toLowerCase() === 'null' || s.toLowerCase() === 'na' || s === '-') {
    return null;
  }
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function formatLocalDate(d: Date): string {
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function normalizeDateString(val: unknown): string {
  if (val instanceof Date && !Number.isNaN(val.getTime())) {
    return formatLocalDate(val);
  }
  if (typeof val === 'number' && val > 20000 && val < 80000) {
    // Excel 1900 serial date (days since 1899-12-30 UTC, accounting for 1900 leap-year offset)
    const utcMs = Date.UTC(1899, 11, 30) + Math.floor(val) * 86400000;
    const d = new Date(utcMs);
    if (!Number.isNaN(d.getTime())) {
      const yyyy = d.getUTCFullYear();
      const mm = String(d.getUTCMonth() + 1).padStart(2, '0');
      const dd = String(d.getUTCDate()).padStart(2, '0');
      return `${yyyy}-${mm}-${dd}`;
    }
  }
  const s = cleanCell(val);
  if (!s) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
  const isoPrefix = s.match(/^(\d{4}-\d{2}-\d{2})[T\s]/);
  if (isoPrefix) return isoPrefix[1];
  const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
  if (dmy) {
    const dd = dmy[1].padStart(2, '0');
    const mm = dmy[2].padStart(2, '0');
    const yyyy = dmy[3];
    if (Number(mm) >= 1 && Number(mm) <= 12 && Number(dd) >= 1 && Number(dd) <= 31) {
      return `${yyyy}-${mm}-${dd}`;
    }
  }
  const parsed = new Date(s);
  if (!Number.isNaN(parsed.getTime())) {
    return formatLocalDate(parsed);
  }
  return s;
}

function normalizeAttrition(val: unknown): 'Yes' | 'No' | string {
  const s = cleanCell(val).toLowerCase();
  if (s === 'yes' || s === '1' || s === 'true' || s === 'left' || s === 'exited') return 'Yes';
  if (s === 'no' || s === '0' || s === 'false' || s === 'active' || s === 'stayed') return 'No';
  return cleanCell(val);
}

function normalizeYesNo(val: unknown): string {
  const s = cleanCell(val).toLowerCase();
  if (s === 'yes' || s === '1' || s === 'true') return 'Yes';
  if (s === 'no' || s === '0' || s === 'false') return 'No';
  return cleanCell(val);
}

function findColumnKey(rowKeys: string[], target: string): string | undefined {
  const normalizedTarget = target.toLowerCase().replace(/[\s_-]+/g, '');
  return rowKeys.find(
    (k) => k.replace(/^\uFEFF/, '').trim().toLowerCase().replace(/[\s_-]+/g, '') === normalizedTarget
  );
}

function inferReportingPeriod(records: EmployeeRecord[]): string {
  const dates = records
    .map((r) => r.Exit_Date)
    .filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d))
    .sort();
  if (dates.length === 0) return 'Custom Dataset (No Exit Dates)';
  const min = dates[0];
  const max = dates[dates.length - 1];
  if (min >= '2025-04-01' && max <= '2026-03-31') {
    return '1 April 2025 – 31 March 2026';
  }
  return `${min} – ${max}`;
}

export function buildRecordsAndValidation(
  rawRows: Record<string, unknown>[],
  fileName: string,
  sourceType: DatasetMeta['sourceType'],
  fileSizeBytes: number,
  sheetName?: string
): { records: EmployeeRecord[]; meta: DatasetMeta } {
  const warnings: string[] = [];
  if (!rawRows || rawRows.length === 0) {
    throw new Error('The uploaded file contains zero data rows.');
  }

  const rawKeys = Object.keys(rawRows[0]).map((k) => k.replace(/^\uFEFF/, '').trim());
  const keyLookup = new Map<string, string>();

  for (const col of EXPECTED_COLUMNS) {
    const matched = findColumnKey(rawKeys, col.name);
    if (matched) {
      keyLookup.set(col.name, matched);
    }
  }

  const missingRequiredColumns = EXPECTED_COLUMNS.filter(
    (c) => c.required && !keyLookup.has(c.name)
  ).map((c) => c.name);

  const matchedRawSet = new Set(Array.from(keyLookup.values()));
  const extraColumns = rawKeys.filter((k) => k && !matchedRawSet.has(k));

  const records: EmployeeRecord[] = rawRows.map((raw, idx) => {
    const getVal = (colName: keyof EmployeeRecord) => {
      const k = keyLookup.get(colName);
      return k ? raw[k] : undefined;
    };

    return {
      Employee_ID: cleanCell(getVal('Employee_ID')) || `ROW_${idx + 1}`,
      Department: cleanCell(getVal('Department')),
      Job_Level: cleanCell(getVal('Job_Level')),
      Location: cleanCell(getVal('Location')),
      Gender: cleanCell(getVal('Gender')),
      Age: parseNumberOrNull(getVal('Age')),
      Tenure_Years: parseNumberOrNull(getVal('Tenure_Years')),
      Annual_CTC_Lakh: parseNumberOrNull(getVal('Annual_CTC_Lakh')),
      Work_Mode: cleanCell(getVal('Work_Mode')),
      Commute_Minutes: parseNumberOrNull(getVal('Commute_Minutes')),
      Overtime: normalizeYesNo(getVal('Overtime')),
      Job_Satisfaction: parseNumberOrNull(getVal('Job_Satisfaction')),
      Work_Life_Balance: parseNumberOrNull(getVal('Work_Life_Balance')),
      Manager_Rating: parseNumberOrNull(getVal('Manager_Rating')),
      Performance_Rating: parseNumberOrNull(getVal('Performance_Rating')),
      Years_Since_Promotion: parseNumberOrNull(getVal('Years_Since_Promotion')),
      Training_Hours: parseNumberOrNull(getVal('Training_Hours')),
      Attrition: normalizeAttrition(getVal('Attrition')),
      Exit_Date: normalizeDateString(getVal('Exit_Date')),
      Exit_Type: cleanCell(getVal('Exit_Type')),
      Exit_Reason: cleanCell(getVal('Exit_Reason')),
    };
  });

  // Duplicate ID detection
  const idCounts = new Map<string, number>();
  const rowSignatures = new Set<string>();
  let exactDuplicateRows = 0;

  for (const r of records) {
    idCounts.set(r.Employee_ID, (idCounts.get(r.Employee_ID) || 0) + 1);
    const sig = JSON.stringify(r);
    if (rowSignatures.has(sig)) {
      exactDuplicateRows += 1;
    } else {
      rowSignatures.add(sig);
    }
  }
  const duplicateIds = Array.from(idCounts.entries())
    .filter(([, count]) => count > 1)
    .map(([id]) => id);

  // Column profile & missing-value audit (never fabricate missing values)
  let missingValuesTotal = 0;
  const columnProfiles: ColumnProfile[] = EXPECTED_COLUMNS.map((col) => {
    const present = keyLookup.has(col.name);
    let missingCount = 0;
    const uniqueVals = new Set<string>();
    const samples: string[] = [];

    for (const r of records) {
      const val = r[col.name];
      const str = val === null || val === undefined ? '' : String(val).trim();
      if (str === '') {
        missingCount += 1;
      } else {
        uniqueVals.add(str);
        if (samples.length < 3 && !samples.includes(str)) {
          samples.push(str);
        }
      }
    }

    // Only count unexpected missingness in Exit_* for Attrition=Yes or general columns
    missingValuesTotal += missingCount;

    return {
      name: col.name,
      group: col.group,
      dataType: col.dataType,
      missingCount,
      uniqueCount: uniqueVals.size,
      sampleValues: samples,
      required: col.required,
      present,
    };
  });

  if (missingRequiredColumns.length > 0) {
    warnings.push(
      `Missing required columns: ${missingRequiredColumns.join(', ')}. Some calculations may be incomplete.`
    );
  }
  if (duplicateIds.length > 0) {
    warnings.push(`Detected ${duplicateIds.length} duplicate Employee_ID value(s).`);
  }

  const exitRecordsMissingReason = records.filter(
    (r) => r.Attrition === 'Yes' && !r.Exit_Reason
  ).length;
  if (exitRecordsMissingReason > 0) {
    warnings.push(
      `${exitRecordsMissingReason} exited employee record(s) have a blank Exit_Reason (preserved as Not Recorded).`
    );
  }

  const validRows = records.filter(
    (r) => r.Department !== '' && (r.Attrition === 'Yes' || r.Attrition === 'No')
  ).length;

  const validation: DatasetValidation = {
    isValid: missingRequiredColumns.length === 0 && validRows > 0,
    missingRequiredColumns,
    extraColumns,
    totalRows: records.length,
    validRows,
    duplicateIds,
    exactDuplicateRows,
    missingValuesTotal,
    columnProfiles,
    warnings,
  };

  return {
    records,
    meta: {
      fileName,
      sourceType,
      sheetName,
      loadedAt: new Date().toISOString(),
      fileSizeBytes,
      reportingPeriodLabel: inferReportingPeriod(records),
      validation,
    },
  };
}

export async function loadBuiltinDataset(): Promise<{
  records: EmployeeRecord[];
  meta: DatasetMeta;
}> {
  const response = await fetch(BUILTIN_DATASET_URL);
  if (!response.ok) {
    throw new Error(`Failed to fetch built-in dataset (${response.status})`);
  }
  const csvText = await response.text();
  const workbook = XLSX.read(csvText, { type: 'string', raw: true });
  const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(firstSheet, {
    defval: '',
    raw: true,
  });

  return buildRecordsAndValidation(
    rows,
    'HR_Attrition_Dataset.xlsx (Built-in)',
    'Built-in',
    new Blob([csvText]).size,
    'HR_Attrition_Data'
  );
}

export async function parseUploadedFile(file: File): Promise<{
  records: EmployeeRecord[];
  meta: DatasetMeta;
}> {
  const ext = file.name.split('.').pop()?.toLowerCase();
  if (!ext || !['xlsx', 'xls', 'csv'].includes(ext)) {
    throw new Error('Unsupported file format. Please upload a .xlsx, .xls, or .csv file.');
  }

  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(
    buffer,
    ext === 'csv'
      ? { type: 'array', raw: true }
      : { type: 'array', cellDates: true }
  );

  if (!workbook.SheetNames || workbook.SheetNames.length === 0) {
    throw new Error('No worksheets found in the uploaded file.');
  }

  // Pick the sheet most likely containing employee attrition rows (avoid picking Data Dictionary tab first)
  let bestSheetName = workbook.SheetNames[0];
  let bestScore = -1;
  let bestRows: Record<string, unknown>[] = [];

  for (const name of workbook.SheetNames) {
    const sheet = workbook.Sheets[name];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: '',
      raw: true,
    });
    if (rows.length === 0) continue;
    const keys = Object.keys(rows[0]);
    const matchCount = CORE_MATCH_COLUMNS.filter((c) => findColumnKey(keys, c)).length;
    const score = matchCount * 1000 + rows.length;
    if (score > bestScore) {
      bestScore = score;
      bestSheetName = name;
      bestRows = rows;
    }
  }

  if (bestRows.length === 0) {
    throw new Error('No readable data rows were found in any worksheet.');
  }

  const sourceType: DatasetMeta['sourceType'] =
    ext === 'csv' ? 'CSV Upload' : 'Excel Upload';

  const result = buildRecordsAndValidation(
    bestRows,
    file.name,
    sourceType,
    file.size,
    bestSheetName
  );

  if (
    result.meta.validation.missingRequiredColumns.length > 3 ||
    result.meta.validation.missingRequiredColumns.includes('Attrition') ||
    result.meta.validation.missingRequiredColumns.includes('Department')
  ) {
    throw new Error(
      `Invalid HR dataset structure. Missing required columns: ${result.meta.validation.missingRequiredColumns.join(', ')}`
    );
  }

  if (result.meta.validation.validRows === 0) {
    throw new Error(
      'No valid HR rows found. Ensure Department and Attrition ("Yes"/"No") columns contain readable values.'
    );
  }

  return result;
}
