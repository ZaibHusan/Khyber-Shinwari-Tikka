import { useEffect, useState } from 'react';
import { Store, Globe, RefreshCw, AlertCircle, Volume2, VolumeX, PlayCircle } from 'lucide-react';
import Toast from '../../components/Toast/Toast';
import SoundControlModal from '../../components/SoundControlModal/SoundControlModal';
import AdminGuideModal from '../../components/AdminGuideModal/AdminGuideModal';
import { getSoundPrefs } from '../../utils/soundSystem';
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

  const [soundModalOpen, setSoundModalOpen] = useState(false);
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(() => getSoundPrefs().masterEnabled);

  const dash = useDashboard();
  const { loadingStats, statsError, fetchStats, toast, clearToast } = dash;
  const live = dash.stats?.live || {};
  const webAttentionCount = (live.webPendingCount || 0) + (live.pendingVerifyCount || 0);

  return (
    <div className="dash-container">
      <Toast toast={toast} onClose={clearToast} />

      {/* Centered iPhone-style Web | Local Capsule + Guidance & Controls */}
      <div className="dash-mode-bar">
        <div className="dash-mode-left-mini">
          <button
            type="button"
            className="dash-guide-btn"
            onClick={() => setGuideModalOpen(true)}
            title="Watch step-by-step Admin Section Video Guide"
          >
            <span className="dash-guide-btn-icon" aria-hidden="true">
              <PlayCircle size={15} strokeWidth={2.3} />
            </span>
            <span className="dash-guide-btn-label">Guidance: How Admin Works</span>
            <em className="dash-guide-btn-tag">Video</em>
          </button>
        </div>

        <div className="dash-mode-segmented" role="group" aria-label="Dashboard mode">
          {DASHBOARD_MODES.map((m) => {
            const Icon = m.icon;
            const isActive = mode === m.id;
            return (
              <button
                key={m.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setMode(m.id);
                  if (m.id === 'local') dash.setLocalTab('pos');
                }}
                className={`dash-mode-capsule ${isActive ? 'is-active' : ''}`}
              >
                <Icon size={15} strokeWidth={2.2} />
                <span>{m.label}</span>
              </button>
            );
          })}
        </div>

        <div className="dash-mode-right-mini">
          {mode === 'local' && webAttentionCount > 0 && (
            <button
              type="button"
              className="dash-web-alert-chip"
              onClick={() => setMode('web')}
            >
              {webAttentionCount} Web Pending →
            </button>
          )}
          {mode === 'web' && live.localOpenCount > 0 && (
            <button
              type="button"
              className="dash-local-open-chip"
              onClick={() => setMode('local')}
            >
              {live.localOpenCount} Open Table(s) →
            </button>
          )}
          <button
            type="button"
            className="dash-refresh-btn"
            onClick={() => setSoundModalOpen(true)}
            title="Configure Sound & Voice Alerts"
            aria-label="Configure Sound & Voice Alerts"
          >
            {soundEnabled ? <Volume2 size={14} /> : <VolumeX size={14} />}
            <span>{soundEnabled ? 'Sound' : 'Muted'}</span>
          </button>
          <button
            type="button"
            className="dash-refresh-btn"
            onClick={() => fetchStats(false)}
            disabled={loadingStats}
            aria-label="Refresh live dashboard"
          >
            <RefreshCw size={14} className={loadingStats ? 'spin' : ''} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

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

      <SoundControlModal
        isOpen={soundModalOpen}
        onClose={() => setSoundModalOpen(false)}
        onPrefsChange={(next) => setSoundEnabled(Boolean(next?.masterEnabled))}
      />

      {guideModalOpen && (
        <AdminGuideModal
          isOpen={guideModalOpen}
          onClose={() => setGuideModalOpen(false)}
        />
      )}
    </div>
  );
}
