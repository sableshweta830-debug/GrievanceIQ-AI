import React, { useEffect, useState } from 'react';
import {
  FileText,
  Clock,
  CheckCircle2,
  CopyCheck,
  BrainCircuit,
  Lightbulb,
  Database,
  Sparkles
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { api } from '../api/client';
import StatCard from '../components/StatCard';

const COLORS = ['#4f46e5', '#2563eb', '#0ea5e9', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#64748b'];

export default function DashboardPage({ onNavigate, refreshKey }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api.getAnalytics()
      .then(setData)
      .finally(() => setLoading(false));
  }, [refreshKey]);

  if (loading || !data) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="h-32 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 animate-pulse" />
        ))}
      </div>
    );
  }

  const { summary, charts } = data;

  return (
    <div className="space-y-6">
      {/* Live vs Demo Indicator Banner */}
      <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-2xl bg-gradient-to-r from-indigo-50 to-blue-50 dark:from-indigo-950/40 dark:to-blue-950/40 border border-indigo-200/70 dark:border-indigo-900/60">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-xl bg-indigo-600 text-white">
            <Database className="w-4 h-4" />
          </div>
          <div className="text-xs sm:text-sm">
            <span className="font-semibold text-slate-900 dark:text-white">Live SQLite Analytics:</span>{' '}
            <span className="text-slate-600 dark:text-slate-300">
              Showing <strong>{summary.live_complaints}</strong> live user-submitted records &{' '}
              <strong>{summary.demo_complaints}</strong> labeled demo records.
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => onNavigate('submit')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5" /> Submit Live Complaint
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          title="Total Complaints"
          value={summary.total_complaints}
          subtitle={`${summary.live_complaints} live • ${summary.demo_complaints} demo`}
          icon={FileText}
          color="indigo"
        />
        <StatCard
          title="Pending"
          value={summary.pending_complaints}
          subtitle="Awaiting resolution"
          icon={Clock}
          color="amber"
        />
        <StatCard
          title="Resolved"
          value={summary.resolved_complaints}
          subtitle="Closed cases"
          icon={CheckCircle2}
          color="emerald"
        />
        <StatCard
          title="Repeated"
          value={summary.repeated_complaints}
          subtitle="TF-IDF matched"
          icon={CopyCheck}
          color="rose"
        />
        <StatCard
          title="Root Causes"
          value={summary.identified_root_causes}
          subtitle={`${summary.verified_root_causes} verified`}
          icon={BrainCircuit}
          color="violet"
        />
        <StatCard
          title="Preventive Actions"
          value={summary.preventive_actions}
          subtitle={`${summary.implemented_actions} implemented`}
          icon={Lightbulb}
          color="blue"
        />
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Complaints Over Time */}
        <div className="min-w-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
            1. Complaints Over Time
          </h3>
          <p className="text-xs text-slate-500 mb-4">Total vs repeated complaints by date</p>
          <div className="h-64 w-full min-w-0 overflow-hidden">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.complaints_over_time}>
                <defs>
                  <linearGradient id="colorTotal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Area type="monotone" dataKey="total" name="Total" stroke="#4f46e5" fillOpacity={1} fill="url(#colorTotal)" />
                <Area type="monotone" dataKey="repeated" name="Repeated" stroke="#f43f5e" fillOpacity={0.15} fill="#f43f5e" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 2. Department-wise Complaints */}
        <div className="min-w-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
            2. Department-Wise Complaints
          </h3>
          <p className="text-xs text-slate-500 mb-4">Pending vs resolved workload per department</p>
          <div className="h-64 w-full min-w-0 overflow-hidden">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.department_wise.slice(0, 6)} layout="vertical" margin={{ left: 20 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis
                  dataKey="department"
                  type="category"
                  width={135}
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v) => (v.length > 20 ? `${v.slice(0, 19)}…` : v)}
                />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="pending" name="Pending" stackId="a" fill="#f59e0b" radius={[0, 0, 0, 0]} />
                <Bar dataKey="resolved" name="Resolved" stackId="a" fill="#10b981" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* 3. Category Distribution */}
        <div className="min-w-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
            3. Category Distribution
          </h3>
          <p className="text-xs text-slate-500 mb-4">Share of complaints across domains</p>
          <div className="h-64 w-full min-w-0 overflow-hidden">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.category_distribution}
                  dataKey="count"
                  nameKey="category"
                  cx="50%"
                  cy="50%"
                  innerRadius={45}
                  outerRadius={78}
                  paddingAngle={2}
                >
                  {charts.category_distribution.map((_, idx) => (
                    <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 11 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 4. Repeat Complaint Analysis */}
        <div className="min-w-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
            4. Repeat Complaint Analysis
          </h3>
          <p className="text-xs text-slate-500 mb-4">Repeated vs unique issues by category</p>
          <div className="h-64 w-full min-w-0 overflow-hidden">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.repeat_analysis.slice(0, 6)}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                <XAxis dataKey="category" tick={{ fontSize: 10 }} tickFormatter={(v) => v.slice(0, 8)} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="repeated" name="Repeated" fill="#f43f5e" radius={[4, 4, 0, 0]} />
                <Bar dataKey="unique" name="Unique" fill="#6366f1" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* 5. Root-Cause Distribution */}
        <div className="min-w-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
            5. Root-Cause Distribution
          </h3>
          <p className="text-xs text-slate-500 mb-4">Top clustered grievance patterns</p>
          <div className="h-64 w-full min-w-0 overflow-hidden">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.root_cause_distribution.slice(0, 5)} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis
                  dataKey="pattern"
                  type="category"
                  width={120}
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v) => (v.length > 18 ? `${v.slice(0, 17)}…` : v)}
                />
                <Tooltip />
                <Bar dataKey="count" name="Related Complaints" fill="#2563eb" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
