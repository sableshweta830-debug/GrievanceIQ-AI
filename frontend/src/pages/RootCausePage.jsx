import React, { useEffect, useState } from 'react';
import {
  BrainCircuit,
  MapPin,
  Building2,
  CheckCircle2,
  HelpCircle,
  SearchCheck,
  XCircle
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip
} from 'recharts';
import { api } from '../api/client';

export default function RootCausePage({ onSelectComplaint, refreshKey, onToast, onUpdated }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  const loadData = () => {
    setLoading(true);
    api.getRootCauseAnalysis()
      .then(setData)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadData();
  }, [refreshKey]);

  const handleVerify = async (rcId, verification_status) => {
    setUpdatingId(rcId);
    try {
      await api.verifyRootCause(rcId, {
        verification_status,
        verification_notes: `Marked as ${verification_status} via Root-Cause Intelligence console.`,
      });
      onToast?.(`Root cause marked as "${verification_status}".`);
      loadData();
      onUpdated?.();
    } catch (err) {
      onToast?.(err.message, 'error');
    } finally {
      setUpdatingId(null);
    }
  };

  if (loading || !data) {
    return <div className="p-8 text-center text-sm text-slate-500">Analyzing complaint clusters...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Note Banner */}
      <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-900 flex items-start gap-3 text-xs sm:text-sm text-indigo-950 dark:text-indigo-200">
        <HelpCircle className="w-5 h-5 text-indigo-600 dark:text-indigo-400 shrink-0 mt-0.5" />
        <div>
          <strong>Evidence-First Root-Cause Intelligence:</strong> Statistical clusters are labeled{' '}
          <span className="px-2 py-0.5 rounded bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 font-semibold">
            Suspected Root Cause
          </span>{' '}
          until an administrator verifies them after field investigation.
        </div>
      </div>

      {/* Location & Department Pattern Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="min-w-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Location-Wise Hotspot Patterns</h3>
          <p className="text-xs text-slate-500 mb-4">Locations with highest grievance concentration</p>
          <div className="h-56 w-full min-w-0 overflow-hidden">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.location_patterns}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                <XAxis dataKey="location" tick={{ fontSize: 10 }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                <Tooltip />
                <Bar dataKey="count" name="Complaints" fill="#4f46e5" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="min-w-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white mb-1">Recurring Pattern Cluster Sizes</h3>
          <p className="text-xs text-slate-500 mb-4">Number of related complaints per identified issue pattern</p>
          <div className="h-56 w-full min-w-0 overflow-hidden">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.reports.slice(0, 6)} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" opacity={0.4} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11 }} />
                <YAxis
                  dataKey="pattern_title"
                  type="category"
                  width={150}
                  tick={{ fontSize: 10 }}
                  tickFormatter={(v) => (v.length > 22 ? `${v.slice(0, 21)}…` : v)}
                />
                <Tooltip />
                <Bar dataKey="related_count" name="Related Complaints" fill="#2563eb" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Root Cause Reports */}
      <div className="space-y-4">
        <h3 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
          <BrainCircuit className="w-5 h-5 text-indigo-600" />
          Generated Root-Cause Reports ({data.reports.length})
        </h3>

        <div className="grid grid-cols-1 gap-4">
          {data.reports.map((rc) => {
            const isVerified = rc.verification_status === 'Verified Root Cause';
            const isDismissed = rc.verification_status === 'Dismissed';
            return (
              <div
                key={rc.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs mb-1">
                      <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-semibold">
                        {rc.category}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full font-semibold ${
                        isVerified
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                          : isDismissed
                          ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                          : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300'
                      }`}>
                        {rc.verification_status}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-semibold">
                        {rc.evidence_level} ({Math.round(rc.confidence_score * 100)}% cohesion)
                      </span>
                    </div>
                    <h4 className="text-lg font-bold text-slate-900 dark:text-white">
                      {rc.pattern_title}
                    </h4>
                  </div>

                  <div className="text-right">
                    <div className="text-2xl font-extrabold text-indigo-600 dark:text-indigo-400">
                      {rc.related_count}
                    </div>
                    <div className="text-[11px] text-slate-500">Related Complaints</div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-1.5">
                    <div className="font-semibold text-slate-500 uppercase">Possible Underlying Cause</div>
                    <p className="text-sm text-slate-800 dark:text-slate-200">{rc.suspected_cause}</p>
                  </div>
                  <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/50 space-y-1.5">
                    <div className="font-semibold text-slate-500 uppercase flex items-center gap-1">
                      <SearchCheck className="w-3.5 h-3.5 text-indigo-600" /> Recommended Investigation
                    </div>
                    <p className="text-sm text-slate-800 dark:text-slate-200">{rc.recommended_investigation}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
                  <div className="flex flex-wrap items-center gap-3 text-slate-600 dark:text-slate-400">
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5" /> {rc.department}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {rc.affected_locations.join(', ')}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {rc.common_keywords.map((kw) => (
                      <span key={kw} className="px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                        #{kw}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    <span className="text-slate-500">Complaints:</span>
                    {rc.related_complaint_ids.slice(0, 5).map((cid) => (
                      <button
                        key={cid}
                        onClick={() => onSelectComplaint(cid)}
                        className="font-mono px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:underline"
                      >
                        {cid}
                      </button>
                    ))}
                    {rc.related_complaint_ids.length > 5 && (
                      <span className="text-slate-400">+{rc.related_complaint_ids.length - 5} more</span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      disabled={updatingId === rc.id || isVerified}
                      onClick={() => handleVerify(rc.id, 'Verified Root Cause')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-40 transition-colors"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Verify Root Cause
                    </button>
                    <button
                      disabled={updatingId === rc.id || isDismissed}
                      onClick={() => handleVerify(rc.id, 'Dismissed')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold disabled:opacity-40 transition-colors"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Dismiss
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
