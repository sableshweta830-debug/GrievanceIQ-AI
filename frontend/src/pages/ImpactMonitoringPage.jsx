import React, { useEffect, useState } from 'react';
import { TrendingUp, Info, Clock, CopyCheck, CheckCircle2, MessageSquarePlus } from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { api } from '../api/client';
import StatCard from '../components/StatCard';

export default function ImpactMonitoringPage({ categories, departments, refreshKey, onToast }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({
    category: 'Water Supply',
    department: 'Municipal Water Board',
    observed_outcome: 'Observed Reduction (Needs Continued Monitoring)',
    assessment_note: '',
  });
  const [submitting, setSubmitting] = useState(false);

  const loadData = () => {
    setLoading(true);
    api.getImpactMonitoring()
      .then(setData)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [refreshKey]);

  const handleSaveAssessment = async (e) => {
    e.preventDefault();
    if (!form.assessment_note.trim()) return;
    setSubmitting(true);
    try {
      const res = await api.createImpactAssessment(form);
      setData((prev) => ({ ...prev, assessments: res.assessments }));
      setForm((prev) => ({ ...prev, assessment_note: '' }));
      onToast?.('Administrator impact assessment recorded.');
    } catch (err) {
      onToast?.(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !data) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading impact monitoring metrics...</div>;
  }

  const { before_intervention, after_intervention, implemented_actions_count, cutoff_date } = data.comparison;

  return (
    <div className="space-y-6">
      {/* Causality Disclaimer */}
      <div className="p-4 rounded-2xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 flex items-start gap-3 text-xs sm:text-sm text-blue-950 dark:text-blue-200">
        <Info className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
        <div>
          <strong>Observational Monitoring Only:</strong> {data.disclaimer} (Reference cutoff: <strong>{cutoff_date}</strong>)
        </div>
      </div>

      {/* Comparison Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Before Reference Period"
          value={before_intervention.total_complaints}
          subtitle={`${before_intervention.repeated_complaints} repeated complaints`}
          icon={TrendingUp}
          color="amber"
        />
        <StatCard
          title="Recent / Post-Action Period"
          value={after_intervention.total_complaints}
          subtitle={`${after_intervention.repeated_complaints} repeated complaints`}
          icon={CopyCheck}
          color="indigo"
        />
        <StatCard
          title="Avg Response Time"
          value={`${after_intervention.avg_response_hours}h`}
          subtitle={`Prior period: ${before_intervention.avg_response_hours}h`}
          icon={Clock}
          color="blue"
        />
        <StatCard
          title="Implemented Actions"
          value={implemented_actions_count}
          subtitle="Preventive interventions active"
          icon={CheckCircle2}
          color="emerald"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="min-w-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
            Observed Weekly Complaint & Repeat Trend
          </h3>
          <p className="text-xs text-slate-500 mb-4">Total, repeated, and resolved complaints over weekly windows</p>
          <div className="h-64 w-full min-w-0 overflow-hidden">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.trend}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                <XAxis dataKey="period" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line type="monotone" dataKey="total" name="Total" stroke="#4f46e5" strokeWidth={2.5} />
                <Line type="monotone" dataKey="repeated" name="Repeated" stroke="#f43f5e" strokeWidth={2.5} />
                <Line type="monotone" dataKey="resolved" name="Resolved" stroke="#10b981" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="min-w-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">
            Department Response Time (Hours)
          </h3>
          <p className="text-xs text-slate-500 mb-4">Average observed turnaround time across departments</p>
          <div className="h-64 w-full min-w-0 overflow-hidden">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.department_response_times} layout="vertical" margin={{ left: 15 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                <XAxis type="number" tick={{ fontSize: 11 }} />
                <YAxis
                  dataKey="department"
                  type="category"
                  width={140}
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v) => (v.length > 20 ? `${v.slice(0, 19)}…` : v)}
                />
                <Tooltip />
                <Bar dataKey="avg_hours" name="Avg Hours" fill="#0ea5e9" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Admin Assessment Form & Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <form
          onSubmit={handleSaveAssessment}
          className="min-w-0 lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3"
        >
          <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
            <MessageSquarePlus className="w-4 h-4 text-indigo-600" /> Record Administrator Assessment
          </h3>
          <div className="grid grid-cols-2 gap-3 text-xs">
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <select
              value={form.department}
              onChange={(e) => setForm({ ...form, department: e.target.value })}
              className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
            >
              {departments.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
            </select>
          </div>
          <select
            value={form.observed_outcome}
            onChange={(e) => setForm({ ...form, observed_outcome: e.target.value })}
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
          >
            <option>Observed Reduction (Needs Continued Monitoring)</option>
            <option>Confirmed Effective After Field Audit</option>
            <option>No Significant Change Observed</option>
            <option>Inconclusive / Seasonal Variation</option>
          </select>
          <textarea
            required
            rows={3}
            value={form.assessment_note}
            onChange={(e) => setForm({ ...form, assessment_note: e.target.value })}
            placeholder="Document field observations and whether the preventive action addressed the root cause..."
            className="w-full px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs"
          />
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold disabled:opacity-50"
          >
            {submitting ? 'Saving...' : 'Save Assessment'}
          </button>
        </form>

        <div className="min-w-0 lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">Recorded Impact Assessments</h3>
          {data.assessments.length === 0 ? (
            <p className="text-xs text-slate-500">No assessments recorded yet.</p>
          ) : (
            <div className="space-y-3">
              {data.assessments.map((a) => (
                <div key={a.id} className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-bold text-indigo-600 dark:text-indigo-400">
                      {a.category} • {a.department}
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-semibold">
                      {a.observed_outcome}
                    </span>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300">{a.assessment_note}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
