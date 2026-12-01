import React, { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, AlertTriangle, Info, MapPin, CopyCheck } from 'lucide-react';
import { api } from '../api/client';

export default function RepeatDetectionPage({ categories, onSelectComplaint, refreshKey }) {
  const [threshold, setThreshold] = useState(0.30);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [queryText, setQueryText] = useState('');
  const [queryLocation, setQueryLocation] = useState('');
  const [queryCategory, setQueryCategory] = useState('');
  const [queryResult, setQueryResult] = useState(null);

  const loadFlagged = (th = threshold) => {
    setLoading(true);
    api.getRepeatDetection({ threshold: th })
      .then(setData)
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadFlagged(threshold);
  }, [refreshKey]);

  const handleTestQuery = async (e) => {
    e.preventDefault();
    if (!queryText.trim()) return;
    const res = await api.getRepeatDetection({
      query_text: queryText,
      location: queryLocation,
      category: queryCategory,
      threshold,
    });
    setQueryResult(res);
  };

  return (
    <div className="space-y-6">
      {/* Disclaimer & Threshold Control */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <CopyCheck className="w-5 h-5 text-indigo-600" />
              TF-IDF & Cosine Similarity Repeat Engine
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Adjust similarity threshold to inspect how complaints cluster across text, category, department, and location.
            </p>
          </div>
          <div className="flex items-center gap-3 w-full sm:w-auto bg-slate-50 dark:bg-slate-800/70 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700">
            <SlidersHorizontal className="w-4 h-4 text-indigo-600" />
            <span className="text-xs font-semibold">Threshold: {Math.round(threshold * 100)}%</span>
            <input
              type="range"
              min="0.15"
              max="0.75"
              step="0.05"
              value={threshold}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                setThreshold(v);
                loadFlagged(v);
              }}
              className="accent-indigo-600 cursor-pointer"
            />
          </div>
        </div>

        <div className="flex items-start gap-2.5 p-3 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-900 text-xs text-blue-900 dark:text-blue-200">
          <Info className="w-4 h-4 shrink-0 mt-0.5 text-blue-600 dark:text-blue-400" />
          <span>
            <strong>Important Analytical Note:</strong> Text and location similarity flags potential repeat complaints, but similarity does not automatically prove the complaints share the exact same underlying root cause.
          </span>
        </div>

        {/* Interactive Similarity Tester */}
        <form onSubmit={handleTestQuery} className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2">
          <input
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder='Test a complaint phrase, e.g. "Water supply has stopped in Vijay Nagar"'
            className="sm:col-span-6 px-3.5 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          />
          <input
            value={queryLocation}
            onChange={(e) => setQueryLocation(e.target.value)}
            placeholder="Location (optional)"
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          />
          <select
            value={queryCategory}
            onChange={(e) => setQueryCategory(e.target.value)}
            className="sm:col-span-2 px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
          >
            <option value="">Auto Category</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <button
            type="submit"
            className="sm:col-span-2 inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
          >
            <Search className="w-4 h-4" /> Check Similarity
          </button>
        </form>

        {queryResult && (
          <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-800 space-y-2">
            <div className="flex items-center justify-between text-sm font-bold text-amber-900 dark:text-amber-200">
              <span>
                {queryResult.detection.is_repeat_detected
                  ? `Repeated Issue Detected (${queryResult.detection.similar_count} matching complaints)`
                  : 'No matching complaints found above threshold'}
              </span>
              {queryResult.detection.max_similarity > 0 && (
                <span>Max Score: {Math.round(queryResult.detection.max_similarity * 100)}%</span>
              )}
            </div>
            <div className="grid sm:grid-cols-2 gap-2">
              {queryResult.detection.matches.map((m) => (
                <button
                  key={m.id}
                  onClick={() => onSelectComplaint(m.id)}
                  className="text-left p-2.5 rounded-lg bg-white dark:bg-slate-900 border border-amber-200/70 dark:border-slate-700 hover:border-indigo-400 transition-colors text-xs flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="font-mono font-semibold text-indigo-600">{m.id}</div>
                    <div className="font-medium text-slate-900 dark:text-white truncate">{m.title}</div>
                    <div className="text-slate-500">{m.location} • {m.category}</div>
                  </div>
                  <span className="px-2 py-1 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 font-bold shrink-0">
                    {Math.round(m.similarity_score * 100)}%
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Flagged Complaints List */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900 dark:text-white">
            Complaints with Detected Repeat Matches ({data?.total_flagged ?? 0})
          </h3>
        </div>

        {loading ? (
          <div className="p-8 text-center text-sm text-slate-500">Computing TF-IDF similarity matrix...</div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data?.flagged_complaints?.map(({ complaint, similar_count, max_similarity, top_matches }) => (
              <div
                key={complaint.id}
                className="min-w-0 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-xs">
                      <span className="font-mono font-bold text-indigo-600 dark:text-indigo-400">{complaint.id}</span>
                      <span className="px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-semibold inline-flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> {similar_count} similar
                      </span>
                    </div>
                    <button
                      onClick={() => onSelectComplaint(complaint.id)}
                      className="mt-1 text-left font-bold text-sm text-slate-900 dark:text-white hover:text-indigo-600 transition-colors"
                    >
                      {complaint.title}
                    </button>
                  </div>
                  <span className="px-2.5 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-xs font-bold shrink-0">
                    {Math.round(max_similarity * 100)}% peak
                  </span>
                </div>

                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5" /> {complaint.location}</span>
                  <span>• {complaint.category}</span>
                </div>

                <div className="space-y-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
                  {top_matches.map((m) => (
                    <div key={m.id} className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-300">
                      <button
                        onClick={() => onSelectComplaint(m.id)}
                        className="truncate hover:text-indigo-600 text-left pr-2"
                      >
                        <span className="font-mono text-indigo-600 dark:text-indigo-400">{m.id}</span>: {m.title}
                      </button>
                      <span className="font-semibold text-slate-800 dark:text-slate-200 shrink-0">
                        {Math.round(m.similarity_score * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
