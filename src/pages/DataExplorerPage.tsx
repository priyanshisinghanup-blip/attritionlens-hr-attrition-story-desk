import { ChangeEvent, DragEvent, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  RotateCcw,
  Search,
  Upload,
  X,
} from 'lucide-react';
import { DatasetMeta, EmployeeRecord } from '../types/hr';

interface DataExplorerPageProps {
  allRecords: EmployeeRecord[];
  filteredRecords: EmployeeRecord[];
  meta: DatasetMeta;
  isUploading: boolean;
  onUploadFile: (file: File) => void;
  onRestoreBuiltin: () => void;
  onExportFilteredCSV: () => void;
}

const PAGE_SIZE = 15;

export function DataExplorerPage({
  allRecords,
  filteredRecords,
  meta,
  isUploading,
  onUploadFile,
  onRestoreBuiltin,
  onExportFilteredCSV,
}: DataExplorerPageProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragActive, setDragActive] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [previewScope, setPreviewScope] = useState<'filtered' | 'all'>('filtered');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setPage(1);
  }, [filteredRecords.length, meta.fileName, previewScope]);

  const sourceList = previewScope === 'filtered' ? filteredRecords : allRecords;
  const normalizedQ = searchQuery.trim().toLowerCase();
  const searchedList = normalizedQ
    ? sourceList.filter(
        (r) =>
          r.Department.toLowerCase().includes(normalizedQ) ||
          r.Job_Level.toLowerCase().includes(normalizedQ) ||
          r.Location.toLowerCase().includes(normalizedQ) ||
          r.Work_Mode.toLowerCase().includes(normalizedQ) ||
          r.Exit_Reason.toLowerCase().includes(normalizedQ) ||
          r.Exit_Type.toLowerCase().includes(normalizedQ) ||
          r.Employee_ID.toLowerCase().includes(normalizedQ)
      )
    : sourceList;

  const totalPages = Math.max(1, Math.ceil(searchedList.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageRows = searchedList.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUploadFile(file);
      e.target.value = '';
    }
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onUploadFile(file);
  };

  const formatBytes = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  return (
    <div className="space-y-7">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <h2 className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#090D1F] dark:text-[#F7F8FF]">
            Data Explorer & Dataset Manager
          </h2>
          <p className="text-sm text-[#4B5578] dark:text-[#9EA8CC]">
            Upload custom Excel (.xlsx / .xls) or CSV datasets locally via SheetJS, inspect column schema, audit missing values and duplicates, and preview records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {meta.sourceType !== 'Built-in' && (
            <button
              type="button"
              onClick={onRestoreBuiltin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-[#9B5CFF]/40 bg-[#9B5CFF]/12 text-[#6B2ED6] dark:text-[#21D4FD] cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restore Built-in Dataset</span>
            </button>
          )}
          <button
            type="button"
            onClick={onExportFilteredCSV}
            className="neon-cta-btn inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-[#090D1F] cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Filtered CSV</span>
          </button>
        </div>
      </div>

      {/* Upload Dropzone + Active File Metadata */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={handleDrop}
          className={`lg:col-span-6 glass-panel rounded-2xl p-6 border-2 border-dashed transition-all flex flex-col items-center justify-center text-center gap-3.5 min-h-[230px] ${
            dragActive
              ? 'border-[#21D4FD] bg-[#21D4FD]/10 shadow-[0_0_30px_-8px_rgba(33,212,253,0.4)]'
              : 'border-slate-300 dark:border-[#9B5CFF]/35 hover:border-[#21D4FD]/75'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#9B5CFF]/25 to-[#21D4FD]/20 border border-[#9B5CFF]/35 flex items-center justify-center">
            <Upload className="w-6 h-6 text-[#6B2ED6] dark:text-[#21D4FD]" />
          </div>
          <div className="space-y-1">
            <h3 className="font-display font-bold text-base text-[#090D1F] dark:text-[#F7F8FF]">
              Upload HR Excel or CSV Dataset
            </h3>
            <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC] max-w-md leading-relaxed">
              Drag and drop a <strong>.xlsx</strong>, <strong>.xls</strong>, or <strong>.csv</strong> file here, or browse from your device. Missing values are never fabricated.
            </p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls,.csv"
            onChange={handleFileChange}
            className="hidden"
          />
          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-1">
            <button
              type="button"
              disabled={isUploading}
              onClick={() => fileInputRef.current?.click()}
              className="neon-cta-btn inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-[#090D1F] disabled:opacity-50 cursor-pointer"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>{isUploading ? 'Parsing Workbook...' : 'Select Excel / CSV File'}</span>
            </button>
            <button
              type="button"
              onClick={onRestoreBuiltin}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold border border-slate-200 dark:border-[#9B5CFF]/25 bg-white/80 dark:bg-[#090D1F]/70 text-[#090D1F] dark:text-[#F7F8FF] hover:border-[#21D4FD] cursor-pointer"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Use Built-in 1,200 Records</span>
            </button>
          </div>
        </div>

        {/* File Info & Quality Audit */}
        <div className="lg:col-span-6 glass-panel neon-border-card rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-display font-bold text-base text-[#090D1F] dark:text-[#F7F8FF]">
              File Information & Validation Audit
            </h3>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                meta.validation.isValid
                  ? 'text-[#059669] dark:text-[#42E6A4]'
                  : 'text-[#DB2777] dark:text-[#FF4FA3]'
              }`}
            >
              {meta.validation.isValid ? (
                <CheckCircle2 className="w-4 h-4" />
              ) : (
                <AlertCircle className="w-4 h-4" />
              )}
              <span>{meta.validation.isValid ? 'Schema Validated' : 'Validation Warnings'}</span>
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
            <div className="rounded-xl bg-slate-50/90 dark:bg-[#090D1F]/70 border border-slate-200 dark:border-[#9B5CFF]/20 p-3">
              <div className="text-[#4B5578] dark:text-[#9EA8CC]">File Name</div>
              <div className="font-semibold text-[#090D1F] dark:text-[#F7F8FF] truncate mt-0.5" title={meta.fileName}>
                {meta.fileName}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50/90 dark:bg-[#090D1F]/70 border border-slate-200 dark:border-[#9B5CFF]/20 p-3">
              <div className="text-[#4B5578] dark:text-[#9EA8CC]">Record Count</div>
              <div className="font-mono tabular-nums font-bold text-[#090D1F] dark:text-[#F7F8FF] mt-0.5">
                {meta.validation.totalRows.toLocaleString()} rows
              </div>
            </div>
            <div className="rounded-xl bg-slate-50/90 dark:bg-[#090D1F]/70 border border-slate-200 dark:border-[#9B5CFF]/20 p-3">
              <div className="text-[#4B5578] dark:text-[#9EA8CC]">File Size / Source</div>
              <div className="font-mono tabular-nums font-semibold text-[#090D1F] dark:text-[#F7F8FF] mt-0.5">
                {formatBytes(meta.fileSizeBytes)} · {meta.sourceType}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50/90 dark:bg-[#090D1F]/70 border border-slate-200 dark:border-[#9B5CFF]/20 p-3">
              <div className="text-[#4B5578] dark:text-[#9EA8CC]">Duplicate IDs</div>
              <div className="font-mono tabular-nums font-bold text-[#090D1F] dark:text-[#F7F8FF] mt-0.5">
                {meta.validation.duplicateIds.length}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50/90 dark:bg-[#090D1F]/70 border border-slate-200 dark:border-[#9B5CFF]/20 p-3">
              <div className="text-[#4B5578] dark:text-[#9EA8CC]">Exact Duplicate Rows</div>
              <div className="font-mono tabular-nums font-bold text-[#090D1F] dark:text-[#F7F8FF] mt-0.5">
                {meta.validation.exactDuplicateRows}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50/90 dark:bg-[#090D1F]/70 border border-slate-200 dark:border-[#9B5CFF]/20 p-3">
              <div className="text-[#4B5578] dark:text-[#9EA8CC]">Missing Required Cols</div>
              <div className="font-mono tabular-nums font-bold text-[#090D1F] dark:text-[#F7F8FF] mt-0.5">
                {meta.validation.missingRequiredColumns.length}
              </div>
            </div>
          </div>

          {meta.validation.warnings.length > 0 && (
            <div className="rounded-xl bg-[#FFB84D]/10 border border-[#FFB84D]/35 p-3 text-xs space-y-1 text-[#090D1F] dark:text-[#F7F8FF]">
              {meta.validation.warnings.map((w) => (
                <div key={w}>• {w}</div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Column Schema & Missing-Value Audit Table */}
      <div className="glass-panel neon-border-card rounded-2xl p-6 space-y-4">
        <div>
          <h3 className="font-display font-bold text-base text-[#090D1F] dark:text-[#F7F8FF]">
            Column Schema, Data Types & Missing-Value Audit (21 Expected Columns)
          </h3>
          <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC] mt-0.5">
            Note: Exit_Date, Exit_Type, and Exit_Reason are legitimately blank for active employees (Attrition = No).
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#9B5CFF]/20 text-[#4B5578] dark:text-[#9EA8CC]">
                <th className="py-2.5 text-left font-semibold">Column Name</th>
                <th className="py-2.5 text-left font-semibold">Group</th>
                <th className="py-2.5 text-left font-semibold">Type</th>
                <th className="py-2.5 text-left font-semibold">Status</th>
                <th className="py-2.5 text-right font-semibold">Unique</th>
                <th className="py-2.5 text-right font-semibold">Blank / Missing</th>
                <th className="py-2.5 pl-4 text-left font-semibold">Sample Values</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-[#9B5CFF]/12">
              {meta.validation.columnProfiles.map((col) => (
                <tr key={col.name} className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors">
                  <td className="py-2.5 font-mono font-semibold text-[#090D1F] dark:text-[#F7F8FF]">
                    {col.name}
                  </td>
                  <td className="py-2.5 text-[#4B5578] dark:text-[#9EA8CC]">{col.group}</td>
                  <td className="py-2.5 font-mono text-[#6B2ED6] dark:text-[#21D4FD]">{col.dataType}</td>
                  <td className="py-2.5">
                    {col.present ? (
                      <span className="text-[#059669] dark:text-[#42E6A4] font-semibold">Present</span>
                    ) : (
                      <span className="text-[#DB2777] dark:text-[#FF4FA3] font-semibold">Missing</span>
                    )}
                  </td>
                  <td className="py-2.5 text-right font-mono tabular-nums">{col.uniqueCount}</td>
                  <td className="py-2.5 text-right font-mono tabular-nums">
                    {col.missingCount.toLocaleString()}
                  </td>
                  <td className="py-2.5 pl-4 text-[#4B5578] dark:text-[#9EA8CC] truncate max-w-[260px]">
                    {col.sampleValues.length > 0 ? col.sampleValues.join(', ') : '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Interactive Data Preview */}
      <div className="glass-panel neon-border-card rounded-2xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h3 className="font-display font-bold text-base text-[#090D1F] dark:text-[#F7F8FF]">
              Dataset Preview
            </h3>
            <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC]">
              Showing {pageRows.length} of {searchedList.length.toLocaleString()} rows ({previewScope === 'filtered' ? 'matching active filters' : 'full dataset'}).
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 dark:bg-[#090D1F] border border-slate-200 dark:border-[#9B5CFF]/25">
              <button
                type="button"
                onClick={() => {
                  setPreviewScope('filtered');
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  previewScope === 'filtered'
                    ? 'bg-gradient-to-r from-[#9B5CFF] to-[#21D4FD] text-[#090D1F]'
                    : 'text-[#4B5578] dark:text-[#9EA8CC]'
                }`}
              >
                Filtered ({filteredRecords.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  setPreviewScope('all');
                  setPage(1);
                }}
                className={`px-3 py-1 rounded-lg text-xs font-semibold cursor-pointer ${
                  previewScope === 'all'
                    ? 'bg-gradient-to-r from-[#9B5CFF] to-[#21D4FD] text-[#090D1F]'
                    : 'text-[#4B5578] dark:text-[#9EA8CC]'
                }`}
              >
                All ({allRecords.length})
              </button>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#4B5578] dark:text-[#9EA8CC] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(1);
                }}
                placeholder="Search department, city, reason..."
                className="w-full pl-8 pr-8 py-1.5 rounded-xl border border-slate-200 dark:border-[#9B5CFF]/25 bg-white dark:bg-[#090D1F] text-xs text-[#090D1F] dark:text-[#F7F8FF] focus:outline-none focus:border-[#21D4FD] focus:ring-2 focus:ring-[#21D4FD]/20"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setPage(1);
                  }}
                  aria-label="Clear search query"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-md text-[#4B5578] dark:text-[#9EA8CC] hover:text-[#090D1F] dark:hover:text-[#F7F8FF] cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs whitespace-nowrap">
            <thead>
              <tr className="border-b border-slate-200 dark:border-[#9B5CFF]/20 text-[#4B5578] dark:text-[#9EA8CC]">
                <th className="py-2.5 pr-3 text-left font-semibold">Department</th>
                <th className="py-2.5 px-3 text-left font-semibold">Job Level</th>
                <th className="py-2.5 px-3 text-left font-semibold">Location</th>
                <th className="py-2.5 px-3 text-left font-semibold">Mode</th>
                <th className="py-2.5 px-3 text-right font-semibold">Tenure</th>
                <th className="py-2.5 px-3 text-right font-semibold">CTC (L)</th>
                <th className="py-2.5 px-3 text-center font-semibold">Overtime</th>
                <th className="py-2.5 px-3 text-right font-semibold">Sat</th>
                <th className="py-2.5 px-3 text-right font-semibold">Mgr</th>
                <th className="py-2.5 px-3 text-right font-semibold">Perf</th>
                <th className="py-2.5 px-3 text-center font-semibold">Attrition</th>
                <th className="py-2.5 px-3 text-left font-semibold">Exit Date</th>
                <th className="py-2.5 px-3 text-left font-semibold">Exit Type</th>
                <th className="py-2.5 pl-3 text-left font-semibold">Exit Reason</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200/60 dark:divide-[#9B5CFF]/12">
              {pageRows.length > 0 ? (
                pageRows.map((row, idx) => (
                  <tr key={`${row.Employee_ID}-${idx}`} className="hover:bg-slate-50/80 dark:hover:bg-white/5 transition-colors">
                    <td className="py-2.5 pr-3 font-medium text-[#090D1F] dark:text-[#F7F8FF]">{row.Department}</td>
                    <td className="py-2.5 px-3 text-[#4B5578] dark:text-[#9EA8CC]">{row.Job_Level}</td>
                    <td className="py-2.5 px-3 text-[#4B5578] dark:text-[#9EA8CC]">{row.Location}</td>
                    <td className="py-2.5 px-3 text-[#4B5578] dark:text-[#9EA8CC]">{row.Work_Mode}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {row.Tenure_Years !== null ? row.Tenure_Years.toFixed(1) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {row.Annual_CTC_Lakh !== null ? row.Annual_CTC_Lakh.toFixed(2) : '—'}
                    </td>
                    <td className="py-2.5 px-3 text-center">{row.Overtime || '—'}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.Job_Satisfaction ?? '—'}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.Manager_Rating ?? '—'}</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">{row.Performance_Rating ?? '—'}</td>
                    <td
                      className={`py-2.5 px-3 text-center font-bold ${
                        row.Attrition === 'Yes'
                          ? 'text-[#DB2777] dark:text-[#FF4FA3]'
                          : 'text-[#059669] dark:text-[#42E6A4]'
                      }`}
                    >
                      {row.Attrition}
                    </td>
                    <td className="py-2.5 px-3 font-mono tabular-nums text-[#4B5578] dark:text-[#9EA8CC]">{row.Exit_Date || '—'}</td>
                    <td className="py-2.5 px-3 text-[#4B5578] dark:text-[#9EA8CC]">{row.Exit_Type || '—'}</td>
                    <td className="py-2.5 pl-3 text-[#4B5578] dark:text-[#9EA8CC]">{row.Exit_Reason || '—'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={14} className="py-10 text-center">
                    <div className="flex flex-col items-center justify-center gap-2.5 text-[#4B5578] dark:text-[#9EA8CC]">
                      <p className="text-xs font-medium text-[#090D1F] dark:text-[#F7F8FF]">
                        No records match {searchQuery ? `“${searchQuery}”` : 'your current preview filter'}.
                      </p>
                      <div className="flex flex-wrap items-center justify-center gap-2">
                        {searchQuery && (
                          <button
                            type="button"
                            onClick={() => {
                              setSearchQuery('');
                              setPage(1);
                            }}
                            className="px-3 py-1.5 rounded-lg text-[11px] font-semibold border border-[#9B5CFF]/35 bg-[#9B5CFF]/10 text-[#6B2ED6] dark:text-[#21D4FD] hover:border-[#21D4FD] cursor-pointer"
                          >
                            Clear Search
                          </button>
                        )}
                        {previewScope === 'filtered' && allRecords.length > 0 && (
                          <button
                            type="button"
                            onClick={() => {
                              setPreviewScope('all');
                              setPage(1);
                            }}
                            className="px-3 py-1.5 rounded-lg text-[11px] font-semibold border border-slate-200 dark:border-[#9B5CFF]/25 hover:border-[#21D4FD] cursor-pointer"
                          >
                            Show All {allRecords.length.toLocaleString()} Records
                          </button>
                        )}
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-200/80 dark:border-[#9B5CFF]/15 text-xs">
          <span className="font-mono tabular-nums text-[#4B5578] dark:text-[#9EA8CC]">
            Page {safePage} of {totalPages}
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-[#9B5CFF]/25 disabled:opacity-40 cursor-pointer hover:border-[#21D4FD]"
            >
              Previous
            </button>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-[#9B5CFF]/25 disabled:opacity-40 cursor-pointer hover:border-[#21D4FD]"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
