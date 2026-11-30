import React from 'react';
import { Menu, Sun, Moon, RotateCcw, PlusCircle } from 'lucide-react';

const PAGE_TITLES = {
  dashboard: {
    title: 'Executive Intelligence Dashboard',
    subtitle: 'Real-time grievance analytics, repeat patterns & preventive action tracking',
  },
  submit: {
    title: 'Register New Grievance',
    subtitle: 'AI-assisted classification, priority scoring & instant repeat detection',
  },
  complaints: {
    title: 'Complaint Management',
    subtitle: 'Search, filter, update resolution status & review AI classifications',
  },
  repeat: {
    title: 'Repeat Complaint Detection Engine',
    subtitle: 'TF-IDF vectorization & cosine similarity clustering across grievances',
  },
  'root-cause': {
    title: 'Root-Cause Intelligence',
    subtitle: 'Clustered issue patterns, suspected root causes & admin verification',
  },
  recommendations: {
    title: 'AI Preventive Recommendations',
    subtitle: 'Actionable preventive interventions generated from recurring patterns',
  },
  impact: {
    title: 'Impact & Outcome Monitoring',
    subtitle: 'Observed before-vs-after complaint trends & response time analysis',
  },
};

export default function Header({
  activePage,
  darkMode,
  onToggleDark,
  onOpenMobileMenu,
  onNavigate,
  onResetDemo,
  resetting,
}) {
  const info = PAGE_TITLES[activePage] || PAGE_TITLES.dashboard;

  return (
    <header className="sticky top-0 z-20 h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3 min-w-0">
        <button
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
          aria-label="Open menu"
        >
          <Menu className="w-5 h-5" />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white truncate">
            {info.title}
          </h1>
          <p className="hidden sm:block text-xs text-slate-500 dark:text-slate-400 truncate">
            {info.subtitle}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        <button
          onClick={() => onNavigate('submit')}
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-sm transition-colors"
        >
          <PlusCircle className="w-3.5 h-3.5" />
          New Complaint
        </button>

        <button
          onClick={onResetDemo}
          disabled={resetting}
          title="Reset demo records without deleting live submitted complaints"
          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-50"
        >
          <RotateCcw className={`w-3.5 h-3.5 ${resetting ? 'animate-spin' : ''}`} />
          <span className="hidden md:inline">Reset Demo</span>
        </button>

        <button
          onClick={onToggleDark}
          className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 transition-colors"
          aria-label="Toggle theme"
        >
          {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
