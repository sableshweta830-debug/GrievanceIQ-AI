import React, { useEffect, useState } from 'react';
import { Search, Eye, AlertTriangle } from 'lucide-react';
import { api } from '../api/client';

const PRIORITY_BADGE = {
  Critical: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
  High: 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  Medium: 'bg-blue-100 text-blue-700 dark:bg-blue-950 dark:text-blue-300',
  Low: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
};

const STATUS_BADGE = {
  Submitted: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  'Under Review': 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300',
  'In Progress': 'bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300',
  Resolved: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300',
  Reopened: 'bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300',
};

export default function ComplaintsPage({ categories, departments, onSelectComplaint, refreshKey, onToast, onUpdated }) {
  const [complaints, setComplaints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('All');
  const [department, setDepartment] = useState('All');
  const [source, setSource] = useState('all');

  const fetchList = () => {
    setLoading(true);
    api.getComplaints({ search, category, department, source })
      .then((res) => setComplaints(res.complaints || []))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchList();
  }, [category, department, source, refreshKey]);

  const handleQuickStatus = async (id, newStatus) => {
    try {
      await api.updateComplaintStatus(id, { status: newStatus });
      onToast?.(`Updated ${id} to ${newStatus}`);
      fetchList();
      onUpdated?.();
    } catch (err) {
      onToast?.(err.message, 'error');
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 flex flex-wrap items-center gap-3">
        <div className="relative flex-1 min-w-0 w-full sm:min-w-[200px]">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && fetchList()}
            placeholder="Search by ID, title, location, citizen..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-indigo-500"
          />
        </div>

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
        >
          <option value="All">All Categories</option>
          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
        </select>

        <select
          value={department}
          onChange={(e) => setDepartment(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm max-w-[200px]"
        >
          <option value="All">All Departments</option>
          {departments.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
        </select>

        <select
          value={source}
          onChange={(e) => setSource(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
        >
          <option value="all">All Records</option>
          <option value="live">Live Submitted Only</option>
          <option value="demo">Demo Records Only</option>
        </select>

        <button
          onClick={fetchList}
          className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
        >
          Search
        </button>
      </div>

      {/* Table */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                <th className="py-3.5 px-4 font-semibold">Complaint ID</th>
                <th className="py-3.5 px-4 font-semibold">Title & Source</th>
                <th className="py-3.5 px-4 font-semibold">Category / Dept</th>
                <th className="py-3.5 px-4 font-semibold">Location</th>
                <th className="py-3.5 px-4 font-semibold">Priority</th>
                <th className="py-3.5 px-4 font-semibold">Status</th>
                <th className="py-3.5 px-4 font-semibold">Date</th>
                <th className="py-3.5 px-4 font-semibold text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">Loading complaints...</td>
                </tr>
              ) : complaints.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-10 text-center text-slate-500">No complaints match your filters.</td>
                </tr>
              ) : (
                complaints.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400 whitespace-nowrap">
                      {c.id}
                      {c.is_repeat && (
                        <span className="ml-1.5 inline-flex items-center text-amber-600" title="Repeat issue detected">
                          <AlertTriangle className="w-3.5 h-3.5" />
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 max-w-xs">
                      <div className="font-semibold text-slate-900 dark:text-white truncate">{c.title}</div>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-semibold ${
                          c.is_demo
                            ? 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                            : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
                        }`}>
                          {c.is_demo ? 'DEMO' : 'LIVE'}
                        </span>
                        <span className="text-[11px] text-slate-500 truncate">{c.full_name}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800 dark:text-slate-200">{c.category}</div>
                      <div className="text-[11px] text-slate-500 truncate max-w-[160px]">{c.department}</div>
                    </td>
                    <td className="py-3 px-4 text-slate-700 dark:text-slate-300 whitespace-nowrap">{c.location}</td>
                    <td className="py-3 px-4">
                      <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${PRIORITY_BADGE[c.priority] || PRIORITY_BADGE.Medium}`}>
                        {c.priority}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={c.status}
                        onChange={(e) => handleQuickStatus(c.id, e.target.value)}
                        className={`px-2 py-1 rounded-lg text-xs font-semibold border-0 cursor-pointer ${STATUS_BADGE[c.status] || STATUS_BADGE.Submitted}`}
                      >
                        {['Submitted', 'Under Review', 'In Progress', 'Resolved', 'Reopened'].map((s) => (
                          <option key={s} value={s} className="bg-white dark:bg-slate-900 text-slate-900 dark:text-white">
                            {s}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-500 whitespace-nowrap">{c.complaint_date}</td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => onSelectComplaint(c.id)}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 text-xs font-semibold"
                      >
                        <Eye className="w-3.5 h-3.5" /> View
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
