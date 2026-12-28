import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ExternalLink,
  RefreshCw,
  Users,
  UtensilsCrossed,
} from 'lucide-react';
import { getPublicTablesListApi } from '../api/tableApi';

export default function TablesDirectory() {
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const loadTables = useCallback(async (silent = false) => {
    try {
      if (!silent) setRefreshing(true);
      const res = await getPublicTablesListApi();
      setData(res.data?.data || null);
      setErrorMsg('');
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || 'Could not load tables right now.'
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    const initTimer = setTimeout(() => {
      loadTables(true);
    }, 0);
    const timer = setInterval(() => loadTables(true), 15000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(timer);
    };
  }, [loadTables]);

  const tables = data?.tables || [];
  const freeCount = tables.filter((t) => !t.isBusy).length;
  const busyCount = tables.filter((t) => t.isBusy).length;
  const mainWebsiteUrl = data?.mainWebsiteUrl || 'https://shinwaritikka.com';

  return (
    <div className="qr-page">
      <header className="qr-navbar">
        <div className="qr-navbar-top">
          <div className="qr-brand-wrap">
            <img
              src="/images/logo.png"
              alt="Raees Khan Khyber Shinwari Tikka"
              className="qr-brand-logo"
            />
            <div className="qr-brand-text">
              <strong>Raees Khan Khyber Shinwari Tikka</strong>
              <span className="qr-table-badge">Dine-In Tables</span>
            </div>
          </div>

          <div className="qr-navbar-actions">
            <a
              href={mainWebsiteUrl}
              target="_blank"
              rel="noreferrer"
              className="qr-site-link"
              title="Open Main Website"
            >
              <ExternalLink size={13} />
              <span>Website</span>
            </a>
            <button
              type="button"
              className="qr-refresh-btn"
              onClick={() => loadTables(false)}
              disabled={refreshing}
              aria-label="Refresh tables"
            >
              <RefreshCw size={14} className={refreshing ? 'qr-spin' : ''} />
            </button>
          </div>
        </div>
      </header>

      <main className="qr-main qr-directory-main">
        <div className="qr-dir-hero">
          <div>
            <h1>Raees Khan Khyber Shinwari Tikka — Dining Tables</h1>
            <p>Tap your table to browse the fresh menu or view its live order.</p>
          </div>
          <div className="qr-dir-counts">
            <span className="qr-dir-badge free">{freeCount} Free</span>
            <span className="qr-dir-badge busy">{busyCount} Busy</span>
          </div>
        </div>

        {loading ? (
          <div className="qr-empty-card" style={{ padding: '36px 16px' }}>
            <RefreshCw size={24} className="qr-spin" color="#C83D2D" />
            <p style={{ marginTop: 8 }}>Loading dining tables...</p>
          </div>
        ) : errorMsg ? (
          <div className="qr-empty-card" style={{ padding: '28px 16px' }}>
            <p>{errorMsg}</p>
            <button
              type="button"
              className="qr-add-more-btn"
              style={{ marginTop: 10 }}
              onClick={() => loadTables(false)}
            >
              <RefreshCw size={14} /> Try Again
            </button>
          </div>
        ) : tables.length === 0 ? (
          <div className="qr-empty-card" style={{ padding: '28px 16px' }}>
            <UtensilsCrossed size={24} color="#C83D2D" />
            <p style={{ marginTop: 8 }}>No dining tables configured yet.</p>
          </div>
        ) : (
          <div className="qr-directory-grid">
            {tables.map((t) => (
              <button
                key={t._id}
                type="button"
                className={`qr-dir-card ${t.isBusy ? 'is-busy' : 'is-free'}`}
                onClick={() => navigate(`/t/${t._id}`)}
              >
                <div className="qr-dir-card-top">
                  <strong className="qr-dir-name">{t.name}</strong>
                  <span className={`qr-dir-status ${t.isBusy ? 'busy' : 'free'}`}>
                    {t.isBusy ? 'Busy' : 'Free'}
                  </span>
                </div>
                <div className="qr-dir-card-meta">
                  <span>
                    <Users size={13} /> {t.seats} seats
                  </span>
                  <span className="qr-dir-action">
                    {t.isBusy ? 'View Order' : 'Open Table'} <ArrowRight size={13} />
                  </span>
                </div>
              </button>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}
