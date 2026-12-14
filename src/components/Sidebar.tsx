import {
  BarChart3,
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Database,
  LayoutDashboard,
  Layers,
  Microscope,
  Users,
  X,
} from 'lucide-react';
import { PageId } from '../types/hr';

interface SidebarProps {
  activePage: PageId;
  onSelectPage: (page: PageId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  totalCount: number;
  filteredCount: number;
}

const NAV_GROUPS: {
  groupLabel: string;
  items: { id: PageId; label: string; icon: typeof LayoutDashboard }[];
}[] = [
  {
    groupLabel: 'Analytics',
    items: [
      { id: 'overview', label: 'Overview', icon: LayoutDashboard },
      { id: 'analytics', label: 'Workforce Analytics', icon: BarChart3 },
      { id: 'deep-dive', label: 'Attrition Deep Dive', icon: Microscope },
      { id: 'employee-insights', label: 'Employee Insights', icon: Users },
    ],
  },
  {
    groupLabel: 'Story & Actions',
    items: [
      { id: 'story-desk', label: 'AI Story Desk', icon: BookOpenText },
      { id: 'action-centre', label: 'HR Action Centre', icon: ClipboardCheck },
    ],
  },
  {
    groupLabel: 'Workspace',
    items: [{ id: 'data-explorer', label: 'Data Explorer', icon: Database }],
  },
];

export function Sidebar({
  activePage,
  onSelectPage,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  totalCount,
  filteredCount,
}: SidebarProps) {
  const handleNav = (id: PageId) => {
    onSelectPage(id);
    onCloseMobile();
  };

  const scopePct = totalCount > 0 ? Math.min(100, (filteredCount / totalCount) * 100) : 0;

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-[#070A19]/75 backdrop-blur-sm lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed top-0 left-0 z-50 h-screen flex flex-col border-r border-slate-200/90 dark:border-[#9B5CFF]/20 bg-white/95 dark:bg-[#090D20]/95 backdrop-blur-xl transition-all duration-200 lg:sticky lg:z-30 ${
          collapsed ? 'lg:w-[78px]' : 'lg:w-[264px]'
        } ${mobileOpen ? 'translate-x-0 w-[268px]' : '-translate-x-full lg:translate-x-0'}`}
      >
        {/* Brand Header */}
        <div className="h-16 px-4 flex items-center justify-between border-b border-slate-200/80 dark:border-[#9B5CFF]/15 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('overview')}
            className="flex items-center gap-3 text-left focus-visible:outline-2 focus-visible:outline-[#21D4FD] rounded-xl min-w-0 cursor-pointer"
          >
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#9B5CFF] via-[#21D4FD] to-[#42E6A4] p-[1.5px] shrink-0 shadow-[0_0_18px_-4px_rgba(33,212,253,0.45)]">
              <div className="w-full h-full rounded-[10px] bg-white dark:bg-[#090D20] flex items-center justify-center">
                <Layers className="w-4 h-4 text-[#7C3AED] dark:text-[#21D4FD]" />
              </div>
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <span className="block font-display font-extrabold text-base tracking-tight text-[#090D1F] dark:text-[#F7F8FF] whitespace-nowrap">
                  AttritionLens
                </span>
                <span className="block text-[11px] font-medium text-[#4B5578] dark:text-[#9EA8CC] whitespace-nowrap truncate">
                  HR Attrition Story Desk
                </span>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className="hidden lg:flex p-1.5 rounded-lg text-[#4B5578] dark:text-[#9EA8CC] hover:text-[#090D1F] dark:hover:text-[#F7F8FF] hover:bg-slate-100 dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            {collapsed ? (
              <ChevronRight className="w-4 h-4" />
            ) : (
              <ChevronLeft className="w-4 h-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="lg:hidden p-1.5 rounded-lg text-[#4B5578] dark:text-[#9EA8CC] hover:bg-slate-100 dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Grouped Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5" aria-label="Primary">
          {NAV_GROUPS.map((group) => (
            <div key={group.groupLabel} className="space-y-1">
              {!collapsed && (
                <div className="px-3 pb-1 text-[11px] font-semibold tracking-wide text-[#4B5578]/80 dark:text-[#9EA8CC]/75">
                  {group.groupLabel}
                </div>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const isActive = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNav(item.id)}
                    title={collapsed ? item.label : undefined}
                    className={`group relative w-full min-h-[42px] flex items-center gap-3 px-3 py-2.5 rounded-xl text-[13px] font-semibold transition-all duration-150 whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-[#21D4FD] ${
                      isActive
                        ? 'bg-gradient-to-r from-[#9B5CFF]/18 via-[#21D4FD]/14 to-transparent text-[#090D1F] dark:text-[#F7F8FF] border border-[#9B5CFF]/40 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                        : 'text-[#4B5578] dark:text-[#9EA8CC] hover:text-[#090D1F] dark:hover:text-[#F7F8FF] hover:bg-slate-100/80 dark:hover:bg-white/5 border border-transparent'
                    } ${collapsed ? 'justify-center px-2' : ''}`}
                  >
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-transform duration-150 group-hover:scale-105 ${
                        isActive
                          ? 'text-[#7C3AED] dark:text-[#21D4FD]'
                          : 'text-current'
                      }`}
                    />
                    {!collapsed && <span className="truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        {/* Bottom Selection Summary */}
        <div className="p-3.5 border-t border-slate-200/80 dark:border-[#9B5CFF]/15 shrink-0">
          {!collapsed ? (
            <div className="rounded-xl bg-slate-50/90 dark:bg-[#121732]/90 border border-slate-200 dark:border-[#9B5CFF]/25 px-3.5 py-3 space-y-2">
              <div className="flex items-center justify-between text-[11px] font-medium text-[#4B5578] dark:text-[#9EA8CC]">
                <span>Active Scope</span>
                <span className="font-mono tabular-nums text-[#6B2ED6] dark:text-[#21D4FD]">
                  {scopePct.toFixed(0)}%
                </span>
              </div>
              <div className="text-xs font-bold font-mono tabular-nums text-[#090D1F] dark:text-[#F7F8FF]">
                {filteredCount.toLocaleString()} / {totalCount.toLocaleString()} records
              </div>
              <div className="h-1.5 w-full rounded-full bg-slate-200 dark:bg-[#090D1F] overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#9B5CFF] to-[#21D4FD] transition-all duration-300"
                  style={{ width: `${scopePct}%` }}
                />
              </div>
            </div>
          ) : (
            <div
              title={`${filteredCount} / ${totalCount} records`}
              className="text-center text-[11px] font-mono tabular-nums font-bold text-[#6B2ED6] dark:text-[#21D4FD]"
            >
              {filteredCount}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
