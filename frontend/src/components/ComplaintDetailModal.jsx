import React, { useEffect, useState } from 'react';
import { X, MapPin, Calendar, Building2, Tag, AlertTriangle, CheckCircle2, Edit3, Clock } from 'lucide-react';
import { api } from '../api/client';

export default function ComplaintDetailModal({ complaintId, onClose, onUpdated, categories = [], departments = [] }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const [note, setNote] = useState('');
  const [editingClass, setEditingClass] = useState(false);
  const [clsForm, setClsForm] = useState({ category: '', department: '', priority: '', main_issue: '' });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!complaintId) return;
    setLoading(true);
    api.getComplaintDetail(complaintId)
      .then((res) => {
        setData(res);
        setStatus(res.complaint.status);
        setClsForm({
          category: res.complaint.category,
          department: res.complaint.department,
          priority: res.complaint.priority,
          main_issue: res.complaint.main_issue || '',
        });
      })
      .finally(() => setLoading(false));
  }, [complaintId]);

  if (!complaintId) return null;

  const handleStatusSave = async () => {
    setSaving(true);
    try {
      await api.updateComplaintStatus(complaintId, { status, note });
      const refreshed = await api.getComplaintDetail(complaintId);
      setData(refreshed);
      setNote('');
      onUpdated?.('Complaint status updated.');
    } finally {
      setSaving(false);
    }
  };

  const handleClassSave = async () => {
    setSaving(true);
    try {
      await api.updateComplaintClassification(complaintId, clsForm);
      const refreshed = await api.getComplaintDetail(complaintId);
      setData(refreshed);
      setEditingClass(false);
      onUpdated?.('Classification updated by admin.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white dark:bg-slate-900 px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
          <div>
            <span className="text-xs font-mono font-semibold text-indigo-600 dark:text-indigo-400">
              {complaintId}
            </span>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              {loading ? 'Loading complaint...' : data?.complaint?.title}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {loading || !data ? (
          <div className="p-8 text-center text-sm text-slate-500">Loading details...</div>
        ) : (
          <div className="p-6 space-y-6">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className={`px-2.5 py-1 rounded-full font-semibold ${
                data.complaint.is_demo
                  ? 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  : 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300'
              }`}>
                {data.complaint.is_demo ? 'Demo Record' : 'Live Submitted'}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300 font-medium">
                <Tag className="w-3.5 h-3.5" /> {data.complaint.category}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-medium">
                <Building2 className="w-3.5 h-3.5" /> {data.complaint.department}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 font-medium">
                <MapPin className="w-3.5 h-3.5" /> {data.complaint.location}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300 font-medium">
                <Calendar className="w-3.5 h-3.5" /> {data.complaint.complaint_date}
              </span>
            </div>

            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800">
              <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase mb-1">
                Submitted by {data.complaint.full_name}
              </div>
              <p className="text-sm text-slate-800 dark:text-slate-200 leading-relaxed">
                {data.complaint.description}
              </p>
              {data.complaint.attachment_name && (
                <div className="mt-2 text-xs text-indigo-600 dark:text-indigo-400">
                  Attachment: {data.complaint.attachment_name}
                </div>
              )}
            </div>

            {/* AI Analysis & Manual Correction */}
            <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-900/60 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-indigo-950 dark:text-indigo-200">
                  AI Classification & Metadata
                </h3>
                <button
                  onClick={() => setEditingClass(!editingClass)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  {editingClass ? 'Cancel Edit' : 'Manual Correction'}
                </button>
              </div>

              {!editingClass ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <div className="text-slate-500">Main Issue</div>
                    <div className="font-semibold text-slate-900 dark:text-white mt-0.5">{data.complaint.main_issue}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Priority</div>
                    <div className="font-semibold text-slate-900 dark:text-white mt-0.5">{data.complaint.priority}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Sentiment</div>
                    <div className="font-semibold text-slate-900 dark:text-white mt-0.5">{data.complaint.sentiment}</div>
                  </div>
                  <div>
                    <div className="text-slate-500">Keywords</div>
                    <div className="flex flex-wrap gap-1 mt-0.5">
                      {data.complaint.keywords.map((kw) => (
                        <span key={kw} className="px-1.5 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-[11px]">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-600 dark:text-slate-300 mb-1">Category</label>
                    <select
                      value={clsForm.category}
                      onChange={(e) => setClsForm({ ...clsForm, category: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-slate-300 mb-1">Department</label>
                    <select
                      value={clsForm.department}
                      onChange={(e) => setClsForm({ ...clsForm, department: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      {departments.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-slate-300 mb-1">Priority</label>
                    <select
                      value={clsForm.priority}
                      onChange={(e) => setClsForm({ ...clsForm, priority: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    >
                      {['Critical', 'High', 'Medium', 'Low'].map((p) => <option key={p} value={p}>{p}</option>)}
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-600 dark:text-slate-300 mb-1">Main Issue</label>
                    <input
                      value={clsForm.main_issue}
                      onChange={(e) => setClsForm({ ...clsForm, main_issue: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800"
                    />
                  </div>
                  <div className="sm:col-span-2 flex justify-end">
                    <button
                      onClick={handleClassSave}
                      disabled={saving}
                      className="px-4 py-2 rounded-lg bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-50"
                    >
                      Save Classification
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Similar Complaints */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  {data.similar_complaints.is_repeat_detected ? (
                    <AlertTriangle className="w-4 h-4 text-amber-500" />
                  ) : (
                    <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  )}
                  Similar Complaints Detected ({data.similar_complaints.similar_count})
                </h3>
              </div>
              {data.similar_complaints.matches.length > 0 ? (
                <div className="space-y-2">
                  {data.similar_complaints.matches.slice(0, 4).map((m) => (
                    <div key={m.id} className="flex items-center justify-between p-3 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/50 text-xs">
                      <div>
                        <span className="font-mono font-semibold text-amber-800 dark:text-amber-300">{m.id}</span>
                        <span className="mx-2 text-slate-400">•</span>
                        <span className="font-medium text-slate-800 dark:text-slate-200">{m.title}</span>
                        <div className="text-slate-500 mt-0.5">{m.location} • {m.department}</div>
                      </div>
                      <span className="px-2 py-1 rounded-lg bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-200 font-bold">
                        {Math.round(m.similarity_score * 100)}% match
                      </span>
                    </div>
                  ))}
                  <p className="text-[11px] text-slate-500 italic">{data.similar_complaints.disclaimer}</p>
                </div>
              ) : (
                <p className="text-xs text-slate-500">No similar complaints above threshold.</p>
              )}
            </div>

            {/* Update Status */}
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">Update Resolution Status</h3>
              <div className="flex flex-col sm:flex-row gap-3">
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value)}
                  className="px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                >
                  {['Submitted', 'Under Review', 'In Progress', 'Resolved', 'Reopened'].map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
                <input
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional admin action note..."
                  className="flex-1 px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
                />
                <button
                  onClick={handleStatusSave}
                  disabled={saving}
                  className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold disabled:opacity-50"
                >
                  Update
                </button>
              </div>
              {data.updates?.length > 0 && (
                <div className="pt-2 space-y-1.5">
                  <div className="text-xs font-semibold text-slate-500">Audit Trail</div>
                  {data.updates.slice(0, 4).map((u) => (
                    <div key={u.id} className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
                      <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="font-semibold text-slate-800 dark:text-slate-200">{u.new_status}</span>
                      <span>— {u.note}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
