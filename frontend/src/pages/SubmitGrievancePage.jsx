import React, { useState } from 'react';
import {
  Send,
  Sparkles,
  AlertTriangle,
  CheckCircle2,
  Upload,
  BrainCircuit
} from 'lucide-react';
import { api } from '../api/client';

const SAMPLE_PROMPTS = [
  {
    label: 'Water Supply Repeat Demo',
    title: 'Water supply has stopped in Vijay Nagar',
    description: 'Tap water supply has completely stopped in Vijay Nagar Sector C since morning. No tanker or update from the board.',
    location: 'Vijay Nagar',
    category: 'Water Supply',
  },
  {
    label: 'Power Outage Repeat Demo',
    title: 'Frequent power outages and transformer sparking in Rajendra Nagar',
    description: 'Electricity feeder keeps tripping every evening in Rajendra Nagar with severe voltage fluctuation.',
    location: 'Rajendra Nagar',
    category: 'Electricity',
  },
  {
    label: 'Hospital Medicine Stockout Demo',
    title: 'Diabetes medicine out of stock at Civil Hospital pharmacy',
    description: 'Essential insulin and BP medicines are unavailable at Civil Hospital pharmacy in Civil Lines.',
    location: 'Civil Lines',
    category: 'Healthcare',
  },
];

export default function SubmitGrievancePage({ categories, departments, onSubmitted, onToast }) {
  const today = new Date().toISOString().split('T')[0];
  const [form, setForm] = useState({
    full_name: '',
    title: '',
    description: '',
    department: '',
    category: '',
    location: '',
    complaint_date: today,
  });
  const [attachment, setAttachment] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [preview, setPreview] = useState(null);
  const [previewLoading, setPreviewLoading] = useState(false);

  const handleAutoAnalyze = async () => {
    if (!form.title.trim() && !form.description.trim()) {
      onToast?.('Enter a title or description first to run AI preview.', 'error');
      return;
    }
    setPreviewLoading(true);
    try {
      const res = await api.analyzePreview({
        title: form.title,
        description: form.description,
        category: form.category || null,
        department: form.department || null,
        location: form.location,
      });
      setPreview(res);
      setForm((prev) => ({
        ...prev,
        category: prev.category || res.classification.ai_category,
        department: prev.department || res.classification.ai_department,
      }));
    } catch (err) {
      onToast?.(err.message, 'error');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const fd = new FormData();
      fd.append('full_name', form.full_name);
      fd.append('title', form.title);
      fd.append('description', form.description);
      fd.append('department', form.department);
      fd.append('category', form.category);
      fd.append('location', form.location);
      fd.append('complaint_date', form.complaint_date);
      if (attachment) fd.append('attachment', attachment);

      const res = await api.createComplaint(fd);
      setResult(res);
      setPreview(null);
      onToast?.(`Complaint ${res.complaint.id} registered & analyzed!`);
      onSubmitted?.();
    } catch (err) {
      onToast?.(err.message, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const applySample = (s) => {
    setForm((prev) => ({
      ...prev,
      full_name: prev.full_name || 'Citizen Demo User',
      title: s.title,
      description: s.description,
      location: s.location,
      category: s.category,
      department: '',
    }));
    setResult(null);
    setPreview(null);
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
      {/* Form */}
      <div className="min-w-0 lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Grievance Registration Form</h2>
            <p className="text-xs text-slate-500">Leave Category/Department blank to let AI auto-classify, or select manually.</p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {SAMPLE_PROMPTS.map((s) => (
              <button
                key={s.label}
                type="button"
                onClick={() => applySample(s)}
                className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-semibold hover:bg-indigo-100 dark:hover:bg-indigo-900/60 transition-colors"
              >
                + {s.label}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Full Name *
              </label>
              <input
                required
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="e.g., Ananya Sharma"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Location / Ward *
              </label>
              <input
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g., Vijay Nagar"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Complaint Title *
            </label>
            <input
              required
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Brief summary of the grievance"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Complaint Description *
            </label>
            <textarea
              required
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Describe the issue, duration, and impact in detail..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Category (Optional — AI Auto)
              </label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="">Auto-detect via AI</option>
                {categories.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Department (Optional — AI Auto)
              </label>
              <select
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              >
                <option value="">Auto-assign via AI</option>
                {departments.map((d) => <option key={d.name} value={d.name}>{d.name}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Date *
              </label>
              <input
                type="date"
                required
                value={form.complaint_date}
                onChange={(e) => setForm({ ...form, complaint_date: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Optional Attachment (Photo / Document)
            </label>
            <label className="flex items-center gap-3 px-4 py-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
              <Upload className="w-4 h-4 text-indigo-600" />
              <span className="text-xs text-slate-600 dark:text-slate-400">
                {attachment ? attachment.name : 'Click to attach supporting evidence (optional)'}
              </span>
              <input
                type="file"
                className="hidden"
                onChange={(e) => setAttachment(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={handleAutoAnalyze}
              disabled={previewLoading}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 text-sm font-semibold hover:bg-indigo-100 transition-colors disabled:opacity-50"
            >
              <BrainCircuit className="w-4 h-4" />
              {previewLoading ? 'Analyzing...' : 'Preview AI Analysis'}
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-colors disabled:opacity-50"
            >
              <Send className="w-4 h-4" />
              {submitting ? 'Submitting...' : 'Submit & Analyze Grievance'}
            </button>
          </div>
        </form>
      </div>

      {/* Live AI Output Panel */}
      <div className="min-w-0 lg:col-span-5 space-y-4">
        {result ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-emerald-200 dark:border-emerald-900 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400 font-bold text-sm">
              <CheckCircle2 className="w-5 h-5" />
              Complaint Registered: <span className="font-mono">{result.complaint.id}</span>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <div>
                <div className="text-slate-500">Category</div>
                <div className="font-bold text-slate-900 dark:text-white">{result.complaint.category}</div>
              </div>
              <div>
                <div className="text-slate-500">Department</div>
                <div className="font-bold text-slate-900 dark:text-white">{result.complaint.department}</div>
              </div>
              <div>
                <div className="text-slate-500">Main Issue</div>
                <div className="font-bold text-slate-900 dark:text-white">{result.complaint.main_issue}</div>
              </div>
              <div>
                <div className="text-slate-500">Priority & Sentiment</div>
                <div className="font-bold text-slate-900 dark:text-white">
                  {result.complaint.priority} • {result.complaint.sentiment}
                </div>
              </div>
              <div className="col-span-2">
                <div className="text-slate-500 mb-1">Extracted Keywords</div>
                <div className="flex flex-wrap gap-1.5">
                  {result.complaint.keywords.map((kw) => (
                    <span key={kw} className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 font-medium">
                      {kw}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {result.repeat_detection.is_repeat_detected ? (
              <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 space-y-2">
                <div className="flex items-center gap-2 text-amber-800 dark:text-amber-300 font-bold text-sm">
                  <AlertTriangle className="w-4 h-4" />
                  Repeated Issue Detected ({result.repeat_detection.similar_count} similar)
                </div>
                <div className="space-y-1.5">
                  {result.repeat_detection.matches.slice(0, 4).map((m) => (
                    <div key={m.id} className="flex items-center justify-between text-xs bg-white/80 dark:bg-slate-900/70 p-2 rounded-lg">
                      <div className="truncate pr-2">
                        <span className="font-mono font-semibold text-indigo-600">{m.id}</span> — {m.title}
                      </div>
                      <span className="font-bold text-amber-700 dark:text-amber-300 shrink-0">
                        {Math.round(m.similarity_score * 100)}%
                      </span>
                    </div>
                  ))}
                </div>
                <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80 italic">
                  {result.repeat_detection.disclaimer}
                </p>
              </div>
            ) : (
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-xs text-emerald-800 dark:text-emerald-300 font-medium">
                No similar complaints found above similarity threshold. Logged as a unique issue.
              </div>
            )}
          </div>
        ) : preview ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-indigo-200 dark:border-indigo-900 p-6 shadow-sm space-y-4">
            <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-sm">
              <Sparkles className="w-4 h-4" /> Live AI Analysis Preview
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <div className="text-slate-500">AI Category</div>
                <div className="font-bold">{preview.classification.ai_category}</div>
              </div>
              <div>
                <div className="text-slate-500">AI Department</div>
                <div className="font-bold">{preview.classification.ai_department}</div>
              </div>
              <div>
                <div className="text-slate-500">Main Issue</div>
                <div className="font-bold">{preview.classification.main_issue}</div>
              </div>
              <div>
                <div className="text-slate-500">Priority</div>
                <div className="font-bold">{preview.classification.priority}</div>
              </div>
            </div>
            {preview.repeat_check.is_repeat_detected && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs">
                <div className="font-bold text-amber-800 dark:text-amber-300 mb-1">
                  Repeated Issue Detected ({preview.repeat_check.similar_count} matches)
                </div>
                {preview.repeat_check.matches.slice(0, 3).map((m) => (
                  <div key={m.id} className="flex justify-between py-0.5">
                    <span className="truncate">{m.id}: {m.title}</span>
                    <span className="font-bold ml-2">{Math.round(m.similarity_score * 100)}%</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <div className="flex items-center gap-2 text-indigo-600 dark:text-indigo-400 font-bold text-sm mb-2">
              <BrainCircuit className="w-5 h-5" /> Real-Time AI Pipeline
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed mb-4">
              Upon submission, GrievanceIQ AI automatically runs:
            </p>
            <ul className="space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 flex items-center justify-center font-bold shrink-0">1</span>
                <span><strong>NLP Classification:</strong> Identifies category, department, main issue, priority & keywords.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 flex items-center justify-center font-bold shrink-0">2</span>
                <span><strong>TF-IDF Repeat Detection:</strong> Compares against all historical complaints using cosine similarity & location context.</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="w-5 h-5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 flex items-center justify-center font-bold shrink-0">3</span>
                <span><strong>Root-Cause Sync:</strong> Updates recurring pattern clusters and preventive recommendations in SQLite.</span>
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
