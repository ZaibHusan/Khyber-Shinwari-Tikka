import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  ShoppingBag,
  Clock,
  CheckCircle2,
  ArrowRight,
  Plus,
  Layers,
  Tag,
  Users,
  Settings,
  Printer,
  AlertTriangle,
  Wallet,
} from 'lucide-react';
import {
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  STATUS_LABELS,
  formatOrderTime,
  formatPhoneDisplay,
} from '../../utils/orderHelpers';

const WEB_PERIOD_TABS = [
  { key: 'today', label: 'Today' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'last7Days', label: 'Last Week (7d)' },
  { key: 'month', label: 'This Month' },
  { key: 'lastMonth', label: 'Last Month' },
  { key: 'allTime', label: 'All-Time' },
];

export default function WebDashboard({ dash }) {
  const { stats, printCustomerBill } = dash;
  const [periodKey, setPeriodKey] = useState('today');

  const periods = stats?.periods || {};
  const activeBucket = periods[periodKey] || {};
  const todayStats = periods.today || {};
  const lastMonthStats = periods.lastMonth || {};
  const allTimeStats = periods.allTime || {};
  const live = stats?.live || {};
  const recentWebOrders = stats?.recentWebOrders || [];
  const topDishes = stats?.topDishes || [];

  const activeWebCount =
    (live.webPendingCount || 0) +
    (live.webProcessingCount || 0) +
    (live.webOutForDeliveryCount || 0);

  const webAvgOrder =
    activeBucket.webOrders > 0
      ? Math.round((activeBucket.webSales || 0) / activeBucket.webOrders)
      : 0;

  return (
    <div className="dash-web-wrap">
      {/* Quick Navigation Action Strip */}
      <section className="dash-quick-nav">
        <span className="dash-quick-label">Quick Actions:</span>
        <div className="dash-quick-buttons">
          <Link to="/orders" className="dash-quick-btn primary">
            <ShoppingBag size={16} />
            <span>Manage Orders</span>
          </Link>
          <Link to="/products" className="dash-quick-btn">
            <Plus size={16} />
            <span>Menu Items</span>
          </Link>
          <Link to="/categories" className="dash-quick-btn">
            <Layers size={16} />
            <span>Categories</span>
          </Link>
          <Link to="/deals" className="dash-quick-btn">
            <Tag size={16} />
            <span>Deals</span>
          </Link>
          <Link to="/customers" className="dash-quick-btn">
            <Users size={16} />
            <span>Customers</span>
          </Link>
          <Link to="/settings" className="dash-quick-btn">
            <Settings size={16} />
            <span>Settings</span>
          </Link>
        </div>
      </section>

      {live.pendingVerifyCount > 0 && (
        <Link to="/orders" className="dash-verify-banner">
          <AlertTriangle size={16} />
          <span>
            <strong>{live.pendingVerifyCount} online payment(s)</strong> need screenshot / TID
            verification before kitchen processing.
          </span>
          <ArrowRight size={15} />
        </Link>
      )}

      {/* Business Period Filter Pills */}
      <div className="dash-period-bar">
        <div className="dash-cat-pills">
          {WEB_PERIOD_TABS.map((t) => (
            <button
              key={t.key}
              type="button"
              className={`dash-cat-pill ${periodKey === t.key ? 'active' : ''}`}
              onClick={() => setPeriodKey(t.key)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Selected Period KPIs + Connected Overall Snapshot */}
      <section className="dash-stats-grid" aria-label="Web and overall metrics">
        <div className="dash-stat-card is-primary-hisab">
          <div className="dash-stat-top">
            <span className="dash-stat-label">
              {WEB_PERIOD_TABS.find((t) => t.key === periodKey)?.label} Web Sales
            </span>
            <span className="dash-stat-icon-wrap">
              <TrendingUp size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            Rs. {Number(activeBucket.webSales || 0).toLocaleString()}
          </div>
          <div className="dash-stat-footer">
            <span className="dash-stat-subtext">
              {activeBucket.webOrders || 0} web orders · Avg Rs. {webAvgOrder.toLocaleString()}
            </span>
          </div>
        </div>

        <div className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">Overall Total (Web + Local)</span>
            <span className="dash-stat-icon-wrap">
              <Wallet size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            Rs. {Number(activeBucket.totalSales || 0).toLocaleString()}
          </div>
          <div className="dash-hisab-split">
            <span>Web: Rs. {Number(activeBucket.webSales || 0).toLocaleString()}</span>
            <span>Local: Rs. {Number(activeBucket.localSales || 0).toLocaleString()}</span>
          </div>
          <div className="dash-stat-footer">
            <span className="dash-stat-subtext">
              {activeBucket.orderCount || 0} total orders in period
            </span>
          </div>
        </div>

        <div className={`dash-stat-card ${activeWebCount > 0 ? 'alert-card' : ''}`}>
          <div className="dash-stat-top">
            <span className="dash-stat-label">Live Active Web Orders</span>
            <span className={`dash-stat-icon-wrap ${activeWebCount > 0 ? 'alert' : ''}`}>
              <Clock size={18} />
            </span>
          </div>
          <div className="dash-stat-value">{activeWebCount}</div>
          <div className="dash-stat-footer">
            <span className="dash-stat-subtext">
              {live.webPendingCount || 0} pending · {live.webProcessingCount || 0} preparing ·{' '}
              {live.webOutForDeliveryCount || 0} rider
            </span>
          </div>
        </div>

        <div className="dash-stat-card">
          <div className="dash-stat-top">
            <span className="dash-stat-label">All-Time Overall Sales</span>
            <span className="dash-stat-icon-wrap">
              <CheckCircle2 size={18} />
            </span>
          </div>
          <div className="dash-stat-value">
            Rs. {Number(allTimeStats.totalSales || 0).toLocaleString()}
          </div>
          <div className="dash-hisab-split">
            <span>Last Month: Rs. {Number(lastMonthStats.totalSales || 0).toLocaleString()}</span>
            <span>Today: Rs. {Number(todayStats.totalSales || 0).toLocaleString()}</span>
          </div>
          <div className="dash-stat-footer">
            <span className="dash-stat-subtext">
              {allTimeStats.orderCount || 0} lifetime orders
            </span>
          </div>
        </div>
      </section>

      {/* Breakdown Strip */}
      <div className="dash-cash-strip">
        <div className="dash-cash-pill">
          <span>Period Cash / COD:</span>
          <strong>Rs. {Number(activeBucket.cashSales || 0).toLocaleString()}</strong>
        </div>
        <div className="dash-cash-pill">
          <span>Period Easypaisa:</span>
          <strong>Rs. {Number(activeBucket.easypaisaSales || 0).toLocaleString()}</strong>
        </div>
        <div className="dash-cash-pill">
          <span>Period JazzCash:</span>
          <strong>Rs. {Number(activeBucket.jazzcashSales || 0).toLocaleString()}</strong>
        </div>
        <div className="dash-cash-pill">
          <span>Period Bank:</span>
          <strong>Rs. {Number(activeBucket.bankSales || 0).toLocaleString()}</strong>
        </div>
      </div>

      {/* Main Grid: Recent Online Orders & Top Selling Dishes */}
      <div className="dash-content-grid">
        <section className="dash-card dash-orders-card">
          <div className="dash-card-header">
            <div>
              <h2 className="dash-card-title">Recent Website Orders</h2>
              <p className="dash-card-sub">Latest online delivery &amp; pick-up orders</p>
            </div>
            <Link to="/orders" className="dash-view-all">
              <span>Manage all orders</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          {recentWebOrders.length === 0 ? (
            <div className="dash-empty-box">No website orders recorded yet.</div>
          ) : (
            <div className="dash-table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Order ID</th>
                    <th>Customer</th>
                    <th>Type</th>
                    <th>Items</th>
                    <th>Total</th>
                    <th>Status</th>
                    <th>Bill</th>
                  </tr>
                </thead>
                <tbody>
                  {recentWebOrders.map((order) => {
                    const preview = (order.items || [])
                      .map((i) => `${i.qty}x ${i.name}`)
                      .join(', ');
                    return (
                      <tr key={order._id}>
                        <td>
                          <span className="dash-order-id">#{order.orderCode}</span>
                          <small className="dash-order-time">
                            {formatOrderTime(order.createdAt)}
                          </small>
                        </td>
                        <td>
                          <strong className="dash-customer-name">
                            {order.customer?.name || 'Guest'}
                          </strong>
                          <small className="dash-customer-phone">
                            {formatPhoneDisplay(order.customer?.phone)}
                          </small>
                        </td>
                        <td>
                          <span className="dash-type-badge">
                            {ORDER_TYPE_LABELS[order.orderType] || order.orderType}
                          </span>
                        </td>
                        <td>
                          <p className="dash-items-preview" title={preview}>
                            {preview}
                          </p>
                        </td>
                        <td>
                          <strong className="dash-price">
                            Rs. {Number(order.totalAmount || 0).toLocaleString()}
                          </strong>
                          <small className="dash-payment-badge">
                            {PAYMENT_METHOD_LABELS[order.paymentMethod] || order.paymentMethod}
                          </small>
                        </td>
                        <td>
                          <span className={`dash-status-pill status-${order.status}`}>
                            {STATUS_LABELS[order.status] || order.status}
                          </span>
                        </td>
                        <td>
                          <button
                            type="button"
                            className="dash-icon-btn"
                            title="Print Customer Bill"
                            onClick={() => printCustomerBill(order)}
                          >
                            <Printer size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="dash-card dash-popular-card">
          <div className="dash-card-header">
            <div>
              <h2 className="dash-card-title">Top Selling Dishes</h2>
              <p className="dash-card-sub">Highest ordered dishes this month (Web + Local)</p>
            </div>
            <Link to="/products" className="dash-view-all">
              <span>Menu</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          {topDishes.length === 0 ? (
            <div className="dash-empty-box">No dish sales recorded this month yet.</div>
          ) : (
            <div className="dash-popular-list">
              {topDishes.map((dish, idx) => (
                <div key={dish.name} className="dash-popular-row">
                  <span className="dash-rank-badge">0{idx + 1}</span>
                  <div className="dash-popular-info">
                    <h3 className="dash-popular-name">{dish.name}</h3>
                    <p className="dash-popular-meta">
                      <span>{dish.variant || dish.itemType}</span>
                    </p>
                  </div>
                  <div className="dash-popular-stats">
                    <strong className="dash-popular-count">{dish.qtySold} sold</strong>
                    <span className="dash-popular-rev">
                      Rs. {Number(dish.revenue || 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
