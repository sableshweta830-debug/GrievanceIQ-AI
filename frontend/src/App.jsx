import React, { useEffect, useState } from 'react';
import { api } from './api/client';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Toast from './components/Toast';
import ComplaintDetailModal from './components/ComplaintDetailModal';
import LandingPage from './pages/LandingPage';
import DashboardPage from './pages/DashboardPage';
import SubmitGrievancePage from './pages/SubmitGrievancePage';
import ComplaintsPage from './pages/ComplaintsPage';
import RepeatDetectionPage from './pages/RepeatDetectionPage';
import RootCausePage from './pages/RootCausePage';
import RecommendationsPage from './pages/RecommendationsPage';
import ImpactMonitoringPage from './pages/ImpactMonitoringPage';

export default function App() {
  const [page, setPage] = useState('landing');
  const [darkMode, setDarkMode] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [meta, setMeta] = useState({ categories: [], departments: [] });
  const [refreshKey, setRefreshKey] = useState(0);
  const [selectedComplaintId, setSelectedComplaintId] = useState(null);
  const [toast, setToast] = useState(null);
  const [resetting, setResetting] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    api.getMeta()
      .then(setMeta)
      .catch(() => {
        // Fallback categories if backend is still starting
        setMeta({
          categories: [
            'Water Supply', 'Electricity', 'Healthcare', 'Education',
            'Transportation', 'Infrastructure', 'Banking', 'Sanitation', 'Employment', 'Other'
          ],
          departments: [],
        });
      });
  }, []);

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const triggerRefresh = () => setRefreshKey((k) => k + 1);

  const handleResetDemo = async () => {
    setResetting(true);
    try {
      const res = await api.resetDemo();
      showToast(res.message);
      triggerRefresh();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setResetting(false);
    }
  };

  if (page === 'landing') {
    return (
      <>
        <LandingPage
          onGetStarted={() => setPage('dashboard')}
          onNavigate={(target) => setPage(target)}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((d) => !d)}
        />
        <Toast toast={toast} onClose={() => setToast(null)} />
      </>
    );
  }

  return (
    <div className="min-h-screen w-full flex overflow-x-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <Sidebar
        activePage={page}
        onNavigate={setPage}
        mobileOpen={mobileOpen}
        onClose={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <Header
          activePage={page}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((d) => !d)}
          onOpenMobileMenu={() => setMobileOpen(true)}
          onNavigate={setPage}
          onResetDemo={handleResetDemo}
          resetting={resetting}
        />

        <main className="flex-1 min-w-0 p-4 sm:p-6 max-w-7xl w-full mx-auto">
          {page === 'dashboard' && (
            <DashboardPage onNavigate={setPage} refreshKey={refreshKey} />
          )}
          {page === 'submit' && (
            <SubmitGrievancePage
              categories={meta.categories}
              departments={meta.departments}
              onSubmitted={triggerRefresh}
              onToast={showToast}
            />
          )}
          {page === 'complaints' && (
            <ComplaintsPage
              categories={meta.categories}
              departments={meta.departments}
              onSelectComplaint={setSelectedComplaintId}
              refreshKey={refreshKey}
              onToast={showToast}
              onUpdated={triggerRefresh}
            />
          )}
          {page === 'repeat' && (
            <RepeatDetectionPage
              categories={meta.categories}
              onSelectComplaint={setSelectedComplaintId}
              refreshKey={refreshKey}
            />
          )}
          {page === 'root-cause' && (
            <RootCausePage
              onSelectComplaint={setSelectedComplaintId}
              refreshKey={refreshKey}
              onToast={showToast}
              onUpdated={triggerRefresh}
            />
          )}
          {page === 'recommendations' && (
            <RecommendationsPage
              refreshKey={refreshKey}
              onToast={showToast}
              onUpdated={triggerRefresh}
            />
          )}
          {page === 'impact' && (
            <ImpactMonitoringPage
              categories={meta.categories}
              departments={meta.departments}
              refreshKey={refreshKey}
              onToast={showToast}
            />
          )}
        </main>
      </div>

      <ComplaintDetailModal
        complaintId={selectedComplaintId}
        onClose={() => setSelectedComplaintId(null)}
        categories={meta.categories}
        departments={meta.departments}
        onUpdated={(msg) => {
          showToast(msg);
          triggerRefresh();
        }}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}
