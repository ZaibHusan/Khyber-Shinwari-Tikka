import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  ShoppingBag,
  Clock,
  CheckCircle2,
  AlertCircle,
  ArrowRight,
  Plus,
  Utensils,
  Layers,
  Tag,
  Eye,
  DollarSign
} from 'lucide-react';
import './Dashboard.css';

const STATS_DATA = [
  {
    id: 'sales',
    label: "Today's Sales",
    value: 'Rs. 142,650',
    change: '+18.2%',
    subtext: 'vs yesterday (Rs. 120,700)',
    icon: DollarSign,
    positive: true
  },
  {
    id: 'orders',
    label: "Today's Orders",
    value: '38',
    change: '+12.5%',
    subtext: '32 delivery · 6 takeaway',
    icon: ShoppingBag,
    positive: true
  },
  {
    id: 'pending',
    label: 'Pending Orders',
    value: '6',
    change: 'Needs attention',
    subtext: '4 new · 2 preparing',
    icon: Clock,
    positive: false,
    alert: true
  },
  {
    id: 'completed',
    label: 'Completed Orders',
    value: '29',
    change: '76% fulfilled',
    subtext: 'Avg. delivery: 38 mins',
    icon: CheckCircle2,
    positive: true
  }
];

const RECENT_ORDERS = [
  {
    id: 'KST-1048',
    customer: 'Usman Tariq',
    phone: '0300-5542190',
    type: 'Delivery',
    items: '1x Shinwari Mutton Karahi (1 KG), 4x Roghani Naan, 1x Mint Lassi',
    total: 4150,
    payment: 'Paid (EasyPaisa)',
    status: 'Preparing',
    time: '12 mins ago'
  },
  {
    id: 'KST-1047',
    customer: 'Hamza Khan',
    phone: '0333-9821455',
    type: 'Takeaway',
    items: '2x Chicken Seekh Kabab, 2x Garlic Naan, 2x Soft Drinks',
    total: 1840,
    payment: 'Cash on Pickup',
    status: 'Ready',
    time: '24 mins ago'
  },
  {
    id: 'KST-1046',
    customer: 'Dr. Ayesha Malik',
    phone: '0321-7788412',
    type: 'Delivery',
    items: '1x Shinwari Family Dera Feast (Bundle), 1x Zeera Raita',
    total: 5590,
    payment: 'Cash on Delivery',
    status: 'Confirmed',
    time: '31 mins ago'
  },
  {
    id: 'KST-1045',
    customer: 'Bilal Ahmed',
    phone: '0345-1234987',
    type: 'Delivery',
    items: '1x Shinwari Chicken Karahi (Half KG), 2x Tandoori Roti',
    total: 1650,
    payment: 'Paid (EasyPaisa)',
    status: 'Completed',
    time: '48 mins ago'
  },
  {
    id: 'KST-1044',
    customer: 'Farhan Zaheer',
    phone: '0312-6655443',
    type: 'Delivery',
    items: '1x Lamb Chops BBQ (Full), 2x Roghani Naan, 1x Mint Margarita',
    total: 2950,
    payment: 'Cash on Delivery',
    status: 'Completed',
    time: '1 hour ago'
  }
];

const POPULAR_ITEMS = [
  {
    id: 1,
    name: 'Shinwari Mutton Karahi',
    portion: '1 KG Portion',
    category: 'Shinwari Karahi',
    ordersToday: 24,
    revenue: 84000,
    image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=300&q=80'
  },
  {
    id: 2,
    name: 'Chicken Shinwari Tikka',
    portion: 'Full Plate (6 pcs)',
    category: 'Charcoal BBQ',
    ordersToday: 19,
    revenue: 22800,
    image: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=300&q=80'
  },
  {
    id: 3,
    name: 'Peshawari Kabuli Pulao',
    portion: 'Single Platter',
    category: 'Rice & Pulao',
    ordersToday: 16,
    revenue: 19200,
    image: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=300&q=80'
  },
  {
    id: 4,
    name: 'Fresh Roghani Naan',
    portion: '1 Piece',
    category: 'Tandoori Breads',
    ordersToday: 58,
    revenue: 5220,
    image: 'https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=300&q=80'
  },
  {
    id: 5,
    name: 'Traditional Sweet Lassi',
    portion: 'Large Glass',
    category: 'Drinks & Add-ons',
    ordersToday: 31,
    revenue: 5580,
    image: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=300&q=80'
  }
];

export default function Dashboard() {
  const [timeFilter, setTimeFilter] = useState('today');

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'Confirmed':
        return 'dash-status-confirmed';
      case 'Preparing':
        return 'dash-status-preparing';
      case 'Ready':
        return 'dash-status-ready';
      case 'Completed':
        return 'dash-status-completed';
      default:
        return 'dash-status-default';
    }
  };

  return (
    <div className="dash-container">
      {/* Header */}
      <header className="dash-header">
        <div className="dash-header-left">
          <span className="dash-tag">Overview & Analytics</span>
          <h1 className="dash-title">Restaurant Dashboard</h1>
          <p className="dash-subtitle">
            Live operations and performance snapshot for Khyber Shinwari Tikka.
          </p>
        </div>

        <div className="dash-header-right">
          <div className="dash-period-toggle">
            <button
              type="button"
              className={`dash-period-btn ${timeFilter === 'today' ? 'active' : ''}`}
              onClick={() => setTimeFilter('today')}
            >
              Today
            </button>
            <button
              type="button"
              className={`dash-period-btn ${timeFilter === 'week' ? 'active' : ''}`}
              onClick={() => setTimeFilter('week')}
            >
              This Week
            </button>
            <button
              type="button"
              className={`dash-period-btn ${timeFilter === 'month' ? 'active' : ''}`}
              onClick={() => setTimeFilter('month')}
            >
              This Month
            </button>
          </div>
        </div>
      </header>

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
            <span>Add Menu Item</span>
          </Link>
          <Link to="/categories" className="dash-quick-btn">
            <Layers size={16} />
            <span>Categories</span>
          </Link>
          <Link to="/deals" className="dash-quick-btn">
            <Tag size={16} />
            <span>Active Deals</span>
          </Link>
        </div>
      </section>

      {/* Summary KPI Cards */}
      <section className="dash-stats-grid">
        {STATS_DATA.map((stat) => {
          const Icon = stat.icon;
          return (
            <div
              key={stat.id}
              className={`dash-stat-card ${stat.alert ? 'alert-card' : ''}`}
            >
              <div className="dash-stat-top">
                <span className="dash-stat-label">{stat.label}</span>
                <span className={`dash-stat-icon-wrap ${stat.alert ? 'alert' : ''}`}>
                  <Icon size={20} />
                </span>
              </div>
              <div className="dash-stat-value">{stat.value}</div>
              <div className="dash-stat-footer">
                <span
                  className={`dash-stat-change ${
                    stat.positive ? 'positive' : stat.alert ? 'alert-text' : ''
                  }`}
                >
                  {stat.change}
                </span>
                <span className="dash-stat-subtext">{stat.subtext}</span>
              </div>
            </div>
          );
        })}
      </section>

      {/* Main Grid: Recent Orders (left) & Popular Products (right) */}
      <div className="dash-content-grid">
        {/* Left Column: Recent Orders */}
        <section className="dash-card dash-orders-card">
          <div className="dash-card-header">
            <div>
              <h2 className="dash-card-title">Recent Customer Orders</h2>
              <p className="dash-card-sub">Latest incoming orders requiring attention</p>
            </div>
            <Link to="/orders" className="dash-view-all">
              <span>View all orders</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="dash-table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Type</th>
                  <th>Items Preview</th>
                  <th>Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {RECENT_ORDERS.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <span className="dash-order-id">#{order.id}</span>
                      <small className="dash-order-time">{order.time}</small>
                    </td>
                    <td>
                      <strong className="dash-customer-name">{order.customer}</strong>
                      <small className="dash-customer-phone">{order.phone}</small>
                    </td>
                    <td>
                      <span className="dash-type-badge">{order.type}</span>
                    </td>
                    <td>
                      <p className="dash-items-preview" title={order.items}>
                        {order.items}
                      </p>
                    </td>
                    <td>
                      <strong className="dash-price">
                        Rs. {order.total.toLocaleString()}
                      </strong>
                      <small className="dash-payment-badge">{order.payment}</small>
                    </td>
                    <td>
                      <span className={`dash-status-pill ${getStatusBadgeClass(order.status)}`}>
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Right Column: Top Selling Items */}
        <section className="dash-card dash-popular-card">
          <div className="dash-card-header">
            <div>
              <h2 className="dash-card-title">Top Selling Dishes</h2>
              <p className="dash-card-sub">Most popular items by volume today</p>
            </div>
            <Link to="/products" className="dash-view-all">
              <span>Menu</span>
              <ArrowRight size={15} />
            </Link>
          </div>

          <div className="dash-popular-list">
            {POPULAR_ITEMS.map((item, index) => (
              <div key={item.id} className="dash-popular-row">
                <span className="dash-rank-badge">0{index + 1}</span>
                <img
                  src={item.image}
                  alt={item.name}
                  className="dash-popular-thumb"
                />
                <div className="dash-popular-info">
                  <h3 className="dash-popular-name">{item.name}</h3>
                  <p className="dash-popular-meta">
                    <span>{item.portion}</span> · <span>{item.category}</span>
                  </p>
                </div>
                <div className="dash-popular-stats">
                  <strong className="dash-popular-count">
                    {item.ordersToday} sold
                  </strong>
                  <span className="dash-popular-rev">
                    Rs. {item.revenue.toLocaleString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Illustrative Notice */}
      <footer className="dash-footer-notice">
        <AlertCircle size={15} color="#C83D2D" />
        <span>
          Illustrative preview for Khyber Shinwari Tikka. Daily figures and order counters reflect sample demo activity for client review.
        </span>
      </footer>
    </div>
  );
}
