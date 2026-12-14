import { RotateCcw, X } from 'lucide-react';
import { motion } from 'motion/react';
import { FilterState } from '../types/hr';
import {
  REPORTING_PERIOD_OPTIONS,
  ReportingPeriodOption,
} from '../utils/analytics';

interface FilterPanelProps {
  isOpen: boolean;
  filters: FilterState;
  options: {
    departments: string[];
    jobLevels: string[];
    locations: string[];
    workModes: string[];
    overtimes: string[];
    exitTypes: string[];
  };
  periodOptions?: ReportingPeriodOption[];
  selectedCount: number;
  totalCount: number;
  onChangeFilter: (key: keyof FilterState, value: string) => void;
  onResetFilters: () => void;
}

const FILTER_LABELS: Record<keyof FilterState, string> = {
  department: 'Department',
  jobLevel: 'Job Level',
  location: 'Location',
  workMode: 'Work Mode',
  overtime: 'Overtime',
  attrition: 'Attrition',
  exitType: 'Exit Type',
  reportingPeriod: 'Reporting Period',
};

const SELECT_CLASS =
  'w-full rounded-xl border border-slate-200 dark:border-[#9B5CFF]/25 bg-white dark:bg-[#121730] px-3 py-2 text-xs font-medium text-[#090D1F] dark:text-[#F7F8FF] transition-colors focus:outline-none focus:border-[#21D4FD] focus:ring-2 focus:ring-[#21D4FD]/20';

export function FilterPanel({
  isOpen,
  filters,
  options,
  periodOptions = REPORTING_PERIOD_OPTIONS,
  selectedCount,
  totalCount,
  onChangeFilter,
  onResetFilters,
}: FilterPanelProps) {
  const activeEntries = (Object.keys(filters) as (keyof FilterState)[]).filter(
    (k) => filters[k] !== 'All'
  );

  if (!isOpen && activeEntries.length === 0) {
    return null;
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      aria-label="Workforce Filters"
      className="border-b border-slate-200/80 dark:border-[#9B5CFF]/20 bg-slate-50/90 dark:bg-[#0C1024]/90 backdrop-blur-xl px-4 sm:px-6 lg:px-8 py-4 space-y-3.5"
    >
      {isOpen && (
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 xl:grid-cols-4 gap-3">
          <label className="block space-y-1.5">
            <span className="block text-[11px] font-semibold text-[#4B5578] dark:text-[#9EA8CC]">
              Department
            </span>
            <select
              value={filters.department}
              onChange={(e) => onChangeFilter('department', e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="All">All Departments</option>
              {options.departments.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="block text-[11px] font-semibold text-[#4B5578] dark:text-[#9EA8CC]">
              Job Level
            </span>
            <select
              value={filters.jobLevel}
              onChange={(e) => onChangeFilter('jobLevel', e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="All">All Job Levels</option>
              {options.jobLevels.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="block text-[11px] font-semibold text-[#4B5578] dark:text-[#9EA8CC]">
              Location
            </span>
            <select
              value={filters.location}
              onChange={(e) => onChangeFilter('location', e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="All">All Locations</option>
              {options.locations.map((loc) => (
                <option key={loc} value={loc}>
                  {loc}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="block text-[11px] font-semibold text-[#4B5578] dark:text-[#9EA8CC]">
              Work Mode
            </span>
            <select
              value={filters.workMode}
              onChange={(e) => onChangeFilter('workMode', e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="All">All Modes</option>
              {options.workModes.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="block text-[11px] font-semibold text-[#4B5578] dark:text-[#9EA8CC]">
              Overtime
            </span>
            <select
              value={filters.overtime}
              onChange={(e) => onChangeFilter('overtime', e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="All">All Staff</option>
              {options.overtimes.map((ot) => (
                <option key={ot} value={ot}>
                  {ot === 'Yes' ? 'Overtime: Yes' : ot === 'No' ? 'Overtime: No' : ot}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="block text-[11px] font-semibold text-[#4B5578] dark:text-[#9EA8CC]">
              Attrition Status
            </span>
            <select
              value={filters.attrition}
              onChange={(e) => onChangeFilter('attrition', e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="All">All (Active + Exits)</option>
              <option value="Yes">Exits Only (Yes)</option>
              <option value="No">Active Only (No)</option>
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="block text-[11px] font-semibold text-[#4B5578] dark:text-[#9EA8CC]">
              Exit Type
            </span>
            <select
              value={filters.exitType}
              onChange={(e) => onChangeFilter('exitType', e.target.value)}
              className={SELECT_CLASS}
            >
              <option value="All">All Exit Types</option>
              {options.exitTypes.map((et) => (
                <option key={et} value={et}>
                  {et}
                </option>
              ))}
            </select>
          </label>

          <label className="block space-y-1.5">
            <span className="block text-[11px] font-semibold text-[#4B5578] dark:text-[#9EA8CC]">
              Reporting Period
            </span>
            <select
              value={filters.reportingPeriod}
              onChange={(e) => onChangeFilter('reportingPeriod', e.target.value)}
              className={SELECT_CLASS}
            >
              {periodOptions.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      )}

      {/* Active Filter Chips & Summary Bar */}
      <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-3 pt-0.5">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-mono tabular-nums font-semibold text-[#090D1F] dark:text-[#F7F8FF]">
            Selected: {selectedCount.toLocaleString()} of {totalCount.toLocaleString()} employees
          </span>

          {activeEntries.map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => onChangeFilter(key, 'All')}
              title={`Clear ${FILTER_LABELS[key]} filter`}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-[#9B5CFF]/15 border border-[#9B5CFF]/35 text-[#6B2ED6] dark:text-[#21D4FD] hover:bg-[#FF4FA3]/15 hover:border-[#FF4FA3]/45 hover:text-[#FF4FA3] transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>
                {FILTER_LABELS[key]}: {filters[key]}
              </span>
              <X className="w-3 h-3" />
            </button>
          ))}
        </div>

        {activeEntries.length > 0 && (
          <button
            type="button"
            onClick={onResetFilters}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-[#DB2777] dark:text-[#FF4FA3] border border-[#FF4FA3]/35 bg-[#FF4FA3]/10 hover:bg-[#FF4FA3]/20 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Filters</span>
          </button>
        )}
      </div>
      {filters.reportingPeriod !== 'All' && (
        <div className="max-w-[1440px] mx-auto text-[11px] text-[#4B5578] dark:text-[#9EA8CC]">
          Note: Reporting period isolates exits within the selected quarter by <span className="font-mono">Exit_Date</span> while retaining active staff in the selection denominator.
        </div>
      )}
    </motion.section>
  );
}
