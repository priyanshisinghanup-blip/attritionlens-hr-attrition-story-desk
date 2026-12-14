import { useEffect } from 'react';
import { BookOpen, Calculator, Database, ShieldAlert, X } from 'lucide-react';
import { DatasetMeta } from '../types/hr';

interface DatasetInfoModalProps {
  isOpen: boolean;
  onClose: () => void;
  meta: DatasetMeta;
}

export function DatasetInfoModal({ isOpen, onClose, meta }: DatasetInfoModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const presentColumnsCount = meta.validation.columnProfiles.filter((c) => c.present).length;

  const groups: { title: string; cols: string[] }[] = [
    {
      title: 'Profile',
      cols: ['Employee_ID', 'Department', 'Job_Level', 'Location', 'Gender', 'Age'],
    },
    {
      title: 'Job and Pay',
      cols: ['Tenure_Years', 'Annual_CTC_Lakh', 'Work_Mode', 'Commute_Minutes', 'Overtime'],
    },
    {
      title: 'Experience',
      cols: [
        'Job_Satisfaction',
        'Work_Life_Balance',
        'Manager_Rating',
        'Performance_Rating',
        'Years_Since_Promotion',
        'Training_Hours',
      ],
    },
    {
      title: 'Exit',
      cols: ['Attrition', 'Exit_Date', 'Exit_Type', 'Exit_Reason'],
    },
  ];

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090D1F]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="dataset-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#151A35] border border-slate-200 dark:border-[#9B5CFF]/30 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-[#9B5CFF]/20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Database className="w-5 h-5 text-[#9B5CFF] dark:text-[#21D4FD]" />
            <h2
              id="dataset-modal-title"
              className="font-display font-bold text-lg text-[#090D1F] dark:text-[#F7F8FF]"
            >
              Dataset Specification & Dictionary
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 rounded-lg text-[#4B5578] dark:text-[#9EA8CC] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5 text-sm">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="rounded-xl bg-slate-50 dark:bg-[#090D1F]/70 border border-slate-200 dark:border-[#9B5CFF]/15 p-3">
              <div className="text-[11px] text-[#4B5578] dark:text-[#9EA8CC]">Source</div>
              <div className="font-semibold text-[#090D1F] dark:text-[#F7F8FF] truncate mt-0.5">
                {meta.sourceType}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#090D1F]/70 border border-slate-200 dark:border-[#9B5CFF]/15 p-3">
              <div className="text-[11px] text-[#4B5578] dark:text-[#9EA8CC]">Records</div>
              <div className="font-semibold font-mono tabular-nums text-[#090D1F] dark:text-[#F7F8FF] mt-0.5">
                {meta.validation.totalRows.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#090D1F]/70 border border-slate-200 dark:border-[#9B5CFF]/15 p-3">
              <div className="text-[11px] text-[#4B5578] dark:text-[#9EA8CC]">Schema Cols</div>
              <div className="font-semibold font-mono tabular-nums text-[#090D1F] dark:text-[#F7F8FF] mt-0.5">
                {presentColumnsCount} / 21
              </div>
            </div>
            <div className="rounded-xl bg-slate-50 dark:bg-[#090D1F]/70 border border-slate-200 dark:border-[#9B5CFF]/15 p-3">
              <div className="text-[11px] text-[#4B5578] dark:text-[#9EA8CC]">Duplicates</div>
              <div className="font-semibold font-mono tabular-nums text-[#090D1F] dark:text-[#F7F8FF] mt-0.5">
                {meta.validation.duplicateIds.length}
              </div>
            </div>
          </div>

          <div className="space-y-1">
            <div className="text-xs font-semibold text-[#4B5578] dark:text-[#9EA8CC]">
              Active File & Reporting Period
            </div>
            <p className="text-[#090D1F] dark:text-[#F7F8FF] font-medium">
              {meta.fileName} · {meta.reportingPeriodLabel}
            </p>
          </div>

          <div className="space-y-3">
            <div className="text-xs font-semibold text-[#4B5578] dark:text-[#9EA8CC]">
              21-Column Schema Groups
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {groups.map((g) => (
                <div
                  key={g.title}
                  className="rounded-xl border border-slate-200 dark:border-[#9B5CFF]/20 p-3.5 bg-slate-50/70 dark:bg-[#090D1F]/50"
                >
                  <div className="font-semibold text-xs text-[#6B2ED6] dark:text-[#21D4FD] mb-1.5">
                    {g.title}
                  </div>
                  <div className="text-xs font-mono text-[#090D1F] dark:text-[#F7F8FF]/90 leading-relaxed">
                    {g.cols.join(', ')}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#42E6A4]/30 bg-[#42E6A4]/5 p-4 space-y-1.5">
            <div className="text-xs font-semibold text-[#0D7A4D] dark:text-[#42E6A4]">
              Core Calculation Formula
            </div>
            <p className="text-xs text-[#090D1F] dark:text-[#F7F8FF]/90 font-mono">
              Attrition Rate = (Employees with Attrition = Yes / All employees in current selection) × 100
            </p>
            <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC]">
              High-performer exits track Performance_Rating 4 or 5. Blank Exit_Reason fields are preserved as Not Recorded rather than fabricated.
            </p>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-[#9B5CFF]/20 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-[#090D1F] dark:bg-[#21D4FD] text-white dark:text-[#090D1F] cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

interface GuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function GuideModal({ isOpen, onClose }: GuideModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#090D1F]/75 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guide-modal-title"
    >
      <div className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#151A35] border border-slate-200 dark:border-[#9B5CFF]/30 shadow-2xl overflow-hidden max-h-[90vh] flex flex-col">
        <div className="px-6 py-4 border-b border-slate-200 dark:border-[#9B5CFF]/20 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-[#21D4FD]" />
            <h2
              id="guide-modal-title"
              className="font-display font-bold text-lg text-[#090D1F] dark:text-[#F7F8FF]"
            >
              How to Read This Dashboard
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close guide"
            className="p-1.5 rounded-lg text-[#4B5578] dark:text-[#9EA8CC] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-4 text-sm">
          <div className="rounded-xl border border-slate-200 dark:border-[#9B5CFF]/20 p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-[#090D1F] dark:text-[#F7F8FF]">
              <Calculator className="w-4 h-4 text-[#9B5CFF]" />
              <span>1. Attrition Rate vs Exit Distribution</span>
            </div>
            <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC] leading-relaxed">
              <strong>Attrition Rate</strong> measures exit intensity inside a group (e.g., Sales exits divided by total Sales headcount). <strong>Exit Distribution</strong> measures a group&apos;s share of all company departures (e.g., Sales exits divided by total company exits). Both denominators are explicitly shown on every chart.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#9B5CFF]/20 p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-[#090D1F] dark:text-[#F7F8FF]">
              <ShieldAlert className="w-4 h-4 text-[#FFB84D]" />
              <span>2. Associations Do Not Prove Causation</span>
            </div>
            <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC] leading-relaxed">
              Elevated attrition among overtime workers or lower manager ratings highlights statistical associations in historical data. HR should investigate local team workflows and stay-interview feedback before assuming a single root cause. Individual Employee IDs, gender, and age are never used to judge or score employees.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#9B5CFF]/20 p-4 space-y-1.5">
            <div className="font-semibold text-[#090D1F] dark:text-[#F7F8FF]">
              3. Dynamic Filters, Storytelling & Exports
            </div>
            <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC] leading-relaxed">
              Open the <strong>Filters</strong> bar at any time to slice by Department, Job Level, Location, Work Mode, Overtime, Attrition Status, Exit Type, or Reporting Quarter. Every KPI, chart, the <strong>Context–Insight–Action</strong> story on AI Story Desk, and every CSV, Excel, and PDF export updates dynamically to match your selection.
            </p>
          </div>

          <div className="rounded-xl border border-slate-200 dark:border-[#9B5CFF]/20 p-4 space-y-1.5">
            <div className="font-semibold text-[#090D1F] dark:text-[#F7F8FF]">
              4. Uploading Custom HR Files
            </div>
            <p className="text-xs text-[#4B5578] dark:text-[#9EA8CC] leading-relaxed">
              Visit <strong>Data Explorer</strong> to upload your own Excel (.xlsx/.xls) or CSV file. Processing runs 100% locally in your browser via SheetJS—no personal employee data is ever transmitted to external AI services.
            </p>
          </div>
        </div>

        <div className="px-6 py-3.5 border-t border-slate-200 dark:border-[#9B5CFF]/20 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-[#9B5CFF] to-[#21D4FD] text-[#090D1F] cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
}
