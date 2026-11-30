import React, { useEffect, useState } from 'react';
import { Lightbulb, Check, X, Rocket, Building2 } from 'lucide-react';
import { api } from '../api/client';

const STATUS_STYLE = {
  Pending: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300',
  Approved: 'bg-blue-100 text-blue-800 dark:bg-blue-950 dark:text-blue-300',
  Implemented: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300',
  Rejected: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300',
};

export default function RecommendationsPage({ refreshKey, onToast, onUpdated }) {
  const [recs, setRecs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  const loadRecs = () => {
    setLoading(true);
    api.getRecommendations()
      .then((res) => setRecs(res.recommendations || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadRecs();
  }, [refreshKey]);

  const handleAction = async (id, status) => {
    setBusyId(id);
    try {
      await api.updateRecommendation(id, { status });
      onToast?.(`Recommendation marked as ${status}.`);
      loadRecs();
      onUpdated?.();
    } catch (err) {
      onToast?.(err.message, 'error');
    } finally {
      setBusyId(null);
    }
  };

  if (loading) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading AI preventive recommendations...</div>;
  }

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {recs.map((rec) => (
          <div
            key={rec.id}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-semibold">
                    {rec.category}
                  </span>
                  <span className={`px-2.5 py-0.5 rounded-full font-semibold ${STATUS_STYLE[rec.status] || STATUS_STYLE.Pending}`}>
                    {rec.status}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-medium">
                    {rec.priority} Priority
                  </span>
                </div>
                <Lightbulb className="w-5 h-5 text-indigo-600 shrink-0" />
              </div>

              <h3 className="text-base font-bold text-slate-900 dark:text-white">{rec.action_title}</h3>
              <p className="text-xs text-slate-600 dark:text-slate-400">{rec.problem_summary}</p>

              <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs">
                <div className="font-semibold text-slate-500 mb-1">Suspected Cause</div>
                <div className="text-slate-800 dark:text-slate-200">{rec.suspected_cause}</div>
              </div>

              <div>
                <div className="text-xs font-semibold text-slate-500 mb-1.5">Recommended Preventive Steps</div>
                <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                  {rec.action_steps.map((step, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="w-4 h-4 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 flex items-center justify-center text-[10px] font-bold shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-3">
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Building2 className="w-3.5 h-3.5" /> {rec.department}
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  disabled={busyId === rec.id || rec.status === 'Approved'}
                  onClick={() => handleAction(rec.id, 'Approved')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold disabled:opacity-40 transition-colors"
                >
                  <Check className="w-3.5 h-3.5" /> Approve Recommendation
                </button>
                <button
                  disabled={busyId === rec.id || rec.status === 'Implemented'}
                  onClick={() => handleAction(rec.id, 'Implemented')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-40 transition-colors"
                >
                  <Rocket className="w-3.5 h-3.5" /> Mark as Implemented
                </button>
                <button
                  disabled={busyId === rec.id || rec.status === 'Rejected'}
                  onClick={() => handleAction(rec.id, 'Rejected')}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-rose-200 dark:border-rose-900 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/50 text-xs font-semibold disabled:opacity-40 transition-colors"
                >
                  <X className="w-3.5 h-3.5" /> Reject
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
