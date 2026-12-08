import { useEffect, useState } from 'react';
import { Store, Globe, RefreshCw, AlertCircle } from 'lucide-react';
import Toast from '../../components/Toast/Toast';
import useDashboard from '../../hooks/useDashboard';
import LocalDashboard from './LocalDashboard';
import WebDashboard from './WebDashboard';
import './Dashboard.css';

const MODE_STORAGE_KEY = 'kst_admin_dashboard_mode';

// Web on left, Local on right
const DASHBOARD_MODES = [
  { id: 'web', label: 'Web', icon: Globe },
  { id: 'local', label: 'Local', icon: Store },
];

export default function Dashboard() {
  const [mode, setMode] = useState(() => {
    try {
      const saved = localStorage.getItem(MODE_STORAGE_KEY);
      return saved === 'web' || saved === 'local' ? saved : 'web';
    } catch {
      return 'web';
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(MODE_STORAGE_KEY, mode);
    } catch {
      // ignore storage errors
    }
  }, [mode]);

  const dash = useDashboard();
  const { stats, loadingStats, statsError, fetchStats, toast, clearToast } = dash;

  const todayStats = stats?.periods?.today || {};
  const live = stats?.live || {};
  const webAttentionCount = (live.webPendingCount || 0) + (live.pendingVerifyCount || 0);

  return (
    <div className="dash-container">
      <Toast toast={toast} onClose={clearToast} />

      {/* Centered iPhone-style Web | Local Capsule */}
      <div className="dash-mode-bar">
        <div className="dash-mode-segmented" role="group" aria-label="Dashboard mode">
          {DASHBOARD_MODES.map((m) => {
            const Icon = m.icon;
            const isActive = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => setMode(m.id)}
                className={`dash-mode-capsule ${isActive ? 'is-active' : ''}`}
              >
                <Icon size={15} strokeWidth={2.2} />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Connected Live Summary Header */}
      <header className="dash-header">
        <div className="dash-header-left">
          <div className="dash-live-row">
            <span className="dash-live-pill">
              <span className="dash-live-dot" aria-hidden="true" />
              Connected · Web + Local
            </span>
            {webAttentionCount > 0 && mode === 'local' && (
              <button
                type="button"
                className="dash-web-alert-chip"
                onClick={() => setMode('web')}
              >
                {webAttentionCount} Online Order(s) Pending →
              </button>
            )}
            {live.localOpenCount > 0 && mode === 'web' && (
              <button
                type="button"
                className="dash-local-open-chip"
                onClick={() => setMode('local')}
              >
                {live.localOpenCount} Open Table / Counter Bill(s) →
              </button>
            )}
          </div>
          <h1 className="dash-title">
            {mode === 'web' ? 'Website Online Dashboard' : 'Local Hotel Counter'}
          </h1>
          <p className="dash-subtitle">
            {mode === 'web'
              ? 'Online sales, daily/weekly/monthly reports, and incoming website orders.'
              : 'Manage free/busy tables, QR menu ordering, counter bills, EasyPaisa/Bank receipts, and daily Hisab.'}
          </p>
        </div>

        <div className="dash-header-right">
          <div className="dash-combined-chip">
            <small>Combined Today</small>
            <strong>Rs. {Number(todayStats.totalSales || 0).toLocaleString()}</strong>
          </div>
          <button
            type="button"
            className="dash-refresh-btn"
            onClick={() => fetchStats(false)}
            disabled={loadingStats}
            aria-label="Refresh live dashboard"
          >
            <RefreshCw size={15} className={loadingStats ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </header>

      {statsError && (
        <div className="dash-error-banner" role="alert">
          <AlertCircle size={16} />
          <span>{statsError}</span>
          <button type="button" onClick={() => fetchStats(false)}>
            Retry
          </button>
        </div>
      )}

      {mode === 'web' ? <WebDashboard dash={dash} /> : <LocalDashboard dash={dash} />}
    </div>
  );
}
