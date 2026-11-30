import React from 'react';
import {
  ShieldCheck,
  ArrowRight,
  BrainCircuit,
  CopyCheck,
  Lightbulb,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  FileText,
  Sparkles,
  Sun,
  Moon
} from 'lucide-react';

export default function LandingPage({ onGetStarted, onNavigate, darkMode, onToggleDark }) {
  return (
    <div className="min-h-screen bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Navbar */}
      <header className="sticky top-0 z-30 bg-white/85 dark:bg-slate-950/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 flex items-center justify-center text-white shadow-md shadow-indigo-500/20">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <span className="font-bold text-lg tracking-tight">GrievanceIQ AI</span>
              <span className="hidden sm:inline-block ml-2 text-xs px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-400 font-semibold">
                Enterprise GovTech
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={onToggleDark}
              className="p-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900"
              aria-label="Toggle dark mode"
            >
              {darkMode ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              onClick={() => onNavigate('submit')}
              className="hidden sm:inline-flex px-4 py-2 rounded-xl text-sm font-semibold text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 transition-colors"
            >
              Submit Grievance
            </button>
            <button
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm transition-all"
            >
              Get Started <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden pt-16 pb-20 sm:pt-24 sm:pb-28 bg-gradient-to-b from-indigo-50/70 via-white to-white dark:from-indigo-950/20 dark:via-slate-950 dark:to-slate-950">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-100/80 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 text-xs font-semibold mb-6 border border-indigo-200 dark:border-indigo-800">
            <Sparkles className="w-3.5 h-3.5" />
            AI-Powered Grievance Root-Cause Intelligence & Repeat Prevention
          </div>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 dark:text-white max-w-4xl mx-auto leading-tight">
            Detect the Cause.{' '}
            <span className="bg-gradient-to-r from-indigo-600 to-blue-600 bg-clip-text text-transparent">
              Prevent the Repeat.
            </span>
          </h1>
          <p className="mt-6 text-lg sm:text-xl text-slate-600 dark:text-slate-300 max-w-2xl mx-auto leading-relaxed">
            GrievanceIQ AI transforms reactive complaint portals into a proactive intelligence platform—automatically classifying grievances, detecting duplicate/repeat clusters with TF-IDF similarity, surfacing suspected root causes, and tracking preventive actions.
          </p>

          <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
            <button
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold shadow-lg shadow-indigo-600/25 transition-all"
            >
              Launch Intelligence Dashboard <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('submit')}
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 font-semibold transition-all"
            >
              Register a Complaint
            </button>
          </div>
        </div>
      </section>

      {/* Problem & Solution */}
      <section className="py-16 border-t border-slate-100 dark:border-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid md:grid-cols-2 gap-8">
          <div className="p-8 rounded-2xl bg-rose-50/60 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/50">
            <div className="inline-flex items-center gap-2 text-rose-700 dark:text-rose-400 font-bold text-sm uppercase tracking-wider mb-3">
              <AlertCircle className="w-4 h-4" /> The Problem Statement
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
              Treating Symptoms Instead of Systemic Causes
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
              Traditional grievance portals close tickets one by one without recognizing when dozens of citizens report the exact same water outage, power feeder trip, or medicine stockout. Departments stay trapped in firefighting mode while systemic failures repeat month after month.
            </p>
          </div>

          <div className="p-8 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/25 border border-indigo-200/80 dark:border-indigo-900/50">
            <div className="inline-flex items-center gap-2 text-indigo-700 dark:text-indigo-400 font-bold text-sm uppercase tracking-wider mb-3">
              <CheckCircle2 className="w-4 h-4" /> Our Solution
            </div>
            <h2 className="text-2xl font-bold text-slate-900 dark:text-white mb-3">
              End-to-End Root-Cause & Prevention Loop
            </h2>
            <p className="text-slate-600 dark:text-slate-300 text-sm leading-relaxed">
              GrievanceIQ AI combines NLP classification, TF-IDF cosine similarity repeat detection, location & department pattern clustering, and human-in-the-loop root-cause verification to recommend and monitor preventive interventions.
            </p>
          </div>
        </div>
      </section>

      {/* Key Features */}
      <section className="py-16 bg-slate-50 dark:bg-slate-900/40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Key Platform Capabilities</h2>
            <p className="mt-2 text-slate-600 dark:text-slate-400 text-sm">
              Designed for transparency, statistical rigor, and rapid administrative action.
            </p>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: FileText,
                title: 'AI Classification & Routing',
                desc: 'Rule-assisted NLP extracts category, department, priority, keywords, and sentiment with manual admin override.',
              },
              {
                icon: CopyCheck,
                title: 'Repeat Complaint Detection',
                desc: 'TF-IDF & cosine similarity engine flags matching complaints across locations with configurable thresholds.',
              },
              {
                icon: BrainCircuit,
                title: 'Root-Cause Intelligence',
                desc: 'Clusters recurring complaints into suspected root-cause reports with evidence levels and admin verification.',
              },
              {
                icon: Lightbulb,
                title: 'Preventive Actions & Impact',
                desc: 'Generates actionable recommendations (Approve / Reject / Implement) and monitors before-vs-after trends.',
              },
            ].map((f) => {
              const Icon = f.icon;
              return (
                <div
                  key={f.title}
                  className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div className="w-11 h-11 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center mb-4">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="font-bold text-slate-900 dark:text-white mb-2">{f.title}</h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{f.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-3xl font-bold text-slate-900 dark:text-white">How GrievanceIQ AI Works</h2>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { step: '01', title: 'Register & Classify', desc: 'Citizens submit grievances; NLP classifies category, department, keywords & priority.' },
              { step: '02', title: 'Detect Repeats', desc: 'TF-IDF cosine similarity checks historical complaints & location overlap in real time.' },
              { step: '03', title: 'Diagnose Root Cause', desc: 'Recurring clusters surface as Suspected Root Causes for admin investigation & verification.' },
              { step: '04', title: 'Prevent & Monitor', desc: 'Admins approve/implement preventive actions and track observed complaint trends.' },
            ].map((item) => (
              <div key={item.step} className="relative p-6 rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
                <div className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 mb-2">STEP {item.step}</div>
                <h3 className="font-bold text-slate-900 dark:text-white mb-1.5">{item.title}</h3>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>

          <div className="mt-12 text-center">
            <button
              onClick={onGetStarted}
              className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-700 hover:to-blue-700 text-white font-semibold shadow-lg transition-all"
            >
              Enter GrievanceIQ AI Platform <TrendingUp className="w-4 h-4" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
