import { ExternalLink, RefreshCw, UtensilsCrossed, ClipboardList, Wifi, WifiOff } from 'lucide-react';

export default function TableNavbar({
  tableName,
  activeView,
  onChangeView,
  hasTableActivity,
  socketLive,
  refreshing,
  onRefresh,
  mainWebsiteUrl,
}) {
  return (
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
            <span className="qr-table-badge">{tableName || 'Table'}</span>
          </div>
        </div>

        <div className="qr-navbar-actions">
          <span className={`qr-live-pill ${socketLive ? 'online' : ''}`}>
            {socketLive ? <Wifi size={12} /> : <WifiOff size={12} />}
            <span>{socketLive ? 'Live' : 'Sync'}</span>
          </span>
          {mainWebsiteUrl && (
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
          )}
          <button
            type="button"
            className="qr-refresh-btn"
            onClick={onRefresh}
            disabled={refreshing}
            aria-label="Refresh table"
          >
            <RefreshCw size={14} className={refreshing ? 'qr-spin' : ''} />
          </button>
        </div>
      </div>

      <nav className="qr-nav-tabs" aria-label="Table sections">
        <button
          type="button"
          className={`qr-nav-tab ${activeView === 'menu' ? 'active' : ''}`}
          onClick={() => onChangeView('menu')}
        >
          <UtensilsCrossed size={15} />
          <span>Menu</span>
        </button>
        <button
          type="button"
          className={`qr-nav-tab ${activeView === 'table' ? 'active' : ''}`}
          onClick={() => onChangeView('table')}
        >
          <ClipboardList size={15} />
          <span>View Your Table</span>
          {hasTableActivity && <span className="qr-tab-dot" />}
        </button>
      </nav>
    </header>
  );
}
