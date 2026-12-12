import { Link } from 'react-router-dom';
import {
  TrendingUp,
  Globe,
  Store,
  Clock,
  ArrowRight,
  AlertTriangle,
  Wallet,
  Smartphone,
  Landmark,
  Banknote,
  CreditCard,
} from 'lucide-react';
import {
  ORDER_TYPE_LABELS,
  STATUS_LABELS,
  formatOrderTime,
} from '../../utils/orderHelpers';

const PERIOD_TABS = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'last7Days', label: 'Last Week' },
  { key: 'month', label: 'This Month' },
  { key: 'lastMonth', label: 'Last Month' },
  { key: 'year', label: 'This Year' },
  { key: 'allTime', label: 'All-Time' },
];

function DashboardSkeleton() {
  return (
    <div className="dash-skel-wrap" aria-label="Loading dashboard data">
      <div className="dash-kpi-grid">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="dash-kpi-card dash-skel-card">
            <div className="dash-skel-line w-40" />
            <div className="dash-skel-line w-65 h-lg" />
            <div className="dash-skel-line w-55" />
          </div>
        ))}
      </div>

      <div className="dash-pay-grid">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="dash-pay-box dash-skel-card">
            <div className="dash-skel-line w-45" />
            <div className="dash-skel-line w-60 h-md" />
          </div>
        ))}
      </div>

      <div className="dash-data-cols">
        <div className="dash-panel dash-skel-card">
          <div className="dash-skel-line w-40" />
          <div className="dash-skel-line w-full h-row" />
          <div className="dash-skel-line w-full h-row" />
          <div className="dash-skel-line w-full h-row" />
        </div>
        <div className="dash-panel dash-skel-card">
          <div className="dash-skel-line w-40" />
          <div className="dash-skel-line w-full h-row" />
          <div className="dash-skel-line w-full h-row" />
          <div className="dash-skel-line w-full h-row" />
        </div>
      </div>
    </div>
  );
}

export default function WebDashboard({ dash }) {
  const { stats, periodKey, loadingStats, loadingPeriod, changePeriod } = dash;

  const isLoading = (loadingStats && !stats) || loadingPeriod;
  const activeStats = stats?.activeStats || stats?.periods?.[periodKey] || {};
  const live = stats?.live || {};
  const recentOrders = stats?.recentOrders || [];
  const topDishes = stats?.topDishes || [];

  const activeWebCount =
    (live.webPendingCount || 0) +
    (live.webProcessingCount || 0) +
    (live.webOutForDeliveryCount || 0);

  return (
    <div className="dash-overview-wrap">
      {live.pendingVerifyCount > 0 && (
        <Link to="/orders" className="dash-verify-banner">
          <AlertTriangle size={15} />
          <span>
            <strong>{live.pendingVerifyCount} online payment(s)</strong> awaiting verification
          </span>
          <ArrowRight size={14} />
        </Link>
      )}

      {/* Period Filter Pills — fetches only the clicked period from backend */}
      <div className="dash-period-bar">
        <div className="dash-cat-pills" role="tablist" aria-label="Sales period">
          {PERIOD_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              role="tab"
              aria-selected={periodKey === t.key}
              className={`dash-cat-pill ${periodKey === t.key ? 'active' : ''}`}
              onClick={() => changePeriod(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <DashboardSkeleton />
      ) : (
        <>
          {/* 4 Core KPI Cards */}
          <section className="dash-kpi-grid" aria-label="Sales summary">
            <div className="dash-kpi-card is-primary">
              <div className="dash-kpi-top">
                <span>Total Revenue</span>
                <Wallet size={16} />
              </div>
              <strong>Rs. {Number(activeStats.totalSales || 0).toLocaleString()}</strong>
              <small>
                {activeStats.orderCount || 0} orders · Avg Rs.{' '}
                {Number(activeStats.avgOrderValue || 0).toLocaleString()}
              </small>
            </div>

            <div className="dash-kpi-card">
              <div className="dash-kpi-top">
                <span>Website Sales</span>
                <Globe size={16} />
              </div>
              <strong>Rs. {Number(activeStats.webSales || 0).toLocaleString()}</strong>
              <small>
                {activeStats.webOrders || 0} web orders ({activeStats.deliveryOrders || 0} delivery)
              </small>
            </div>

            <div className="dash-kpi-card">
              <div className="dash-kpi-top">
                <span>Local Counter Sales</span>
                <Store size={16} />
              </div>
              <strong>Rs. {Number(activeStats.localSales || 0).toLocaleString()}</strong>
              <small>
                {activeStats.localOrders || 0} local orders ({activeStats.dineInOrders || 0} dine-in)
              </small>
            </div>

            <div className={`dash-kpi-card ${activeWebCount > 0 ? 'is-alert' : ''}`}>
              <div className="dash-kpi-top">
                <span>Live Active</span>
                <Clock size={16} />
              </div>
              <strong>{activeWebCount + (live.localOpenCount || 0)}</strong>
              <small>
                {live.webPendingCount || 0} pending · {live.webProcessingCount || 0} prep ·{' '}
                {live.localOpenCount || 0} open tables
              </small>
            </div>
          </section>

          {/* 5 Payment Channel Boxes */}
          <section className="dash-pay-grid" aria-label="Payment breakdown">
            <div className="dash-pay-box">
              <span>
                <Banknote size={14} /> Cash / COD
              </span>
              <strong>Rs. {Number(activeStats.cashSales || 0).toLocaleString()}</strong>
            </div>
            <div className="dash-pay-box">
              <span>
                <CreditCard size={14} /> Card
              </span>
              <strong>Rs. {Number(activeStats.cardSales || 0).toLocaleString()}</strong>
            </div>
            <div className="dash-pay-box">
              <span>
                <Smartphone size={14} /> Easypaisa
              </span>
              <strong>Rs. {Number(activeStats.easypaisaSales || 0).toLocaleString()}</strong>
            </div>
            <div className="dash-pay-box">
              <span>
                <Smartphone size={14} /> JazzCash
              </span>
              <strong>Rs. {Number(activeStats.jazzcashSales || 0).toLocaleString()}</strong>
            </div>
            <div className="dash-pay-box">
              <span>
                <Landmark size={14} /> Bank Transfer
              </span>
              <strong>Rs. {Number(activeStats.bankSales || 0).toLocaleString()}</strong>
            </div>
          </section>

          {/* Bottom 2-Column Data Grid: Latest Orders + Top Dishes */}
          <section className="dash-data-cols">
            <div className="dash-panel">
              <div className="dash-panel-head">
                <h3>Latest Orders</h3>
                <Link to="/orders" className="dash-panel-link">
                  View All <ArrowRight size={13} />
                </Link>
              </div>
              {recentOrders.length === 0 ? (
                <p className="dash-panel-empty">No orders in this period.</p>
              ) : (
                <ul className="dash-compact-list">
                  {recentOrders.slice(0, 4).map((o) => {
                    const isLocal = o.orderChannel === 'local' || o.orderType === 'dine_in';
                    return (
                      <li key={o._id}>
                        <div className="dash-compact-left">
                          <div className="dash-compact-title">
                            <strong>#{o.orderCode}</strong>
                            <span className={`dash-ch-tag ${isLocal ? 'local' : 'web'}`}>
                              {isLocal ? o.tableNumber || 'Local' : 'Web'}
                            </span>
                            <span className={`dash-st-tag status-${o.status}`}>
                              {STATUS_LABELS[o.status] || o.status}
                            </span>
                          </div>
                          <small>
                            {o.customer?.name || ORDER_TYPE_LABELS[o.orderType] || 'Guest'} ·{' '}
                            {formatOrderTime(o.createdAt)}
                          </small>
                        </div>
                        <strong className="dash-compact-amt">
                          Rs. {Number(o.totalAmount || 0).toLocaleString()}
                        </strong>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="dash-panel">
              <div className="dash-panel-head">
                <h3>Top Selling Dishes</h3>
                <span className="dash-panel-icon">
                  <TrendingUp size={15} />
                </span>
              </div>
              {topDishes.length === 0 ? (
                <p className="dash-panel-empty">No sales data in this period.</p>
              ) : (
                <ul className="dash-compact-list">
                  {topDishes.slice(0, 4).map((d, idx) => (
                    <li key={d.name || idx}>
                      <div className="dash-compact-left">
                        <div className="dash-compact-title">
                          <span className="dash-rank-num">#{idx + 1}</span>
                          <strong>{d.name}</strong>
                        </div>
                        <small>{d.qtySold} sold</small>
                      </div>
                      <strong className="dash-compact-amt">
                        Rs. {Number(d.revenue || 0).toLocaleString()}
                      </strong>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
