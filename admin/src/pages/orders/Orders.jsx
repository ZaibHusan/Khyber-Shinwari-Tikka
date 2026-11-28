import React, { useState, useMemo } from 'react';
import {
  Search,
  Filter,
  Eye,
  CheckCircle2,
  Clock,
  Printer,
  X,
  Phone,
  MapPin,
  Calendar,
  AlertCircle,
  ChevronDown,
  ShoppingBag
} from 'lucide-react';
import './Orders.css';

const INITIAL_ORDERS = [
  {
    id: 'KST-1048',
    customer: 'Usman Tariq',
    phone: '0300-5542190',
    address: 'House 42, Street 7, Sector F-11/2, Islamabad',
    date: '10 Nov 2026',
    time: '08:42 PM',
    type: 'Delivery',
    paymentStatus: 'Paid (EasyPaisa)',
    paymentMethod: 'EasyPaisa Wallet',
    orderStatus: 'Preparing',
    notes: 'Please keep it mild spicy. Deliver before 09:30 PM.',
    items: [
      {
        id: 1,
        name: 'Shinwari Mutton Karahi',
        variant: '1 KG Portion',
        variantPrice: 3500,
        quantity: 1,
        extras: [
          { name: 'Extra Bone Marrow (Nalli)', price: 350 },
          { name: 'Desi Ghee Tadka', price: 200 }
        ],
        drinks: [{ name: 'Traditional Sweet Lassi', price: 180 }]
      },
      {
        id: 2,
        name: 'Fresh Roghani Naan',
        variant: 'Standard',
        variantPrice: 90,
        quantity: 4,
        extras: [],
        drinks: []
      }
    ],
    deliveryFee: 150,
    discount: 0
  },
  {
    id: 'KST-1047',
    customer: 'Hamza Khan',
    phone: '0333-9821455',
    address: 'Table #04 (Dine-in / Hall A)',
    date: '10 Nov 2026',
    time: '08:35 PM',
    type: 'Dine-in',
    paymentStatus: 'Cash on Counter',
    paymentMethod: 'Cash',
    orderStatus: 'Ready',
    notes: 'Extra green chilies and lemon on the side.',
    items: [
      {
        id: 3,
        name: 'Chicken Seekh Kabab',
        variant: 'Full Plate (4 skewers)',
        variantPrice: 850,
        quantity: 2,
        extras: [{ name: 'Fresh Mint Sauce / Raita', price: 70 }],
        drinks: [{ name: 'Coca-Cola 500ml', price: 100 }]
      },
      {
        id: 4,
        name: 'Garlic Butter Naan',
        variant: 'Standard',
        variantPrice: 110,
        quantity: 2,
        extras: [],
        drinks: []
      }
    ],
    deliveryFee: 0,
    discount: 0
  },
  {
    id: 'KST-1046',
    customer: 'Dr. Ayesha Malik',
    phone: '0321-7788412',
    address: 'Apartment 301, Executive Heights, E-11, Islamabad',
    date: '10 Nov 2026',
    time: '08:20 PM',
    type: 'Delivery',
    paymentStatus: 'Cash on Delivery',
    paymentMethod: 'Cash on Delivery',
    orderStatus: 'Confirmed',
    notes: 'Please ring the bell twice.',
    items: [
      {
        id: 5,
        name: 'Shinwari Family Dera Feast',
        variant: 'Family Deal Bundle',
        variantPrice: 5490,
        quantity: 1,
        extras: [{ name: 'Special Zeera Raita Bowl', price: 100 }],
        drinks: [{ name: '1.5L Soft Drink (Sprite)', price: 220 }]
      }
    ],
    deliveryFee: 150,
    discount: 250
  },
  {
    id: 'KST-1045',
    customer: 'Bilal Ahmed',
    phone: '0345-1234987',
    address: 'Self Pickup / Counter',
    date: '10 Nov 2026',
    time: '08:05 PM',
    type: 'Takeaway',
    paymentStatus: 'Paid (EasyPaisa)',
    paymentMethod: 'EasyPaisa',
    orderStatus: 'Completed',
    notes: 'Packing in thermal containers requested.',
    items: [
      {
        id: 6,
        name: 'Shinwari Chicken Karahi',
        variant: 'Half KG Portion',
        variantPrice: 1450,
        quantity: 1,
        extras: [{ name: 'Ginger & Green Chili Garnish', price: 50 }],
        drinks: []
      },
      {
        id: 7,
        name: 'Tandoori Roti',
        variant: 'Standard',
        variantPrice: 40,
        quantity: 3,
        extras: [],
        drinks: []
      }
    ],
    deliveryFee: 0,
    discount: 0
  },
  {
    id: 'KST-1044',
    customer: 'Farhan Zaheer',
    phone: '0312-6655443',
    address: 'Plaza 14, Commercial Market, Rawalpindi',
    date: '10 Nov 2026',
    time: '07:45 PM',
    type: 'Delivery',
    paymentStatus: 'Paid (Card on Delivery)',
    paymentMethod: 'POS Card',
    orderStatus: 'Completed',
    notes: 'Call before reaching.',
    items: [
      {
        id: 8,
        name: 'Lamb Chops BBQ',
        variant: 'Full Order (6 Ribs)',
        variantPrice: 2400,
        quantity: 1,
        extras: [{ name: 'Extra BBQ Glaze', price: 120 }],
        drinks: [{ name: 'Mint Margarita', price: 220 }]
      },
      {
        id: 9,
        name: 'Fresh Roghani Naan',
        variant: 'Standard',
        variantPrice: 90,
        quantity: 2,
        extras: [],
        drinks: []
      }
    ],
    deliveryFee: 180,
    discount: 0
  },
  {
    id: 'KST-1043',
    customer: 'Kamran Siddiqui',
    phone: '0301-4433221',
    address: 'Street 19, G-10/4, Islamabad',
    date: '10 Nov 2026',
    time: '07:15 PM',
    type: 'Delivery',
    paymentStatus: 'Pending',
    paymentMethod: 'Cash on Delivery',
    orderStatus: 'New/Pending',
    notes: 'Customer placed online order via mobile app.',
    items: [
      {
        id: 10,
        name: 'Peshawari Kabuli Pulao',
        variant: 'Double Platter with Beef Boti',
        variantPrice: 1950,
        quantity: 1,
        extras: [{ name: 'Sweet Raisins & Carrot Topping', price: 90 }],
        drinks: [{ name: 'Namkeen Lassi Glass', price: 150 }]
      }
    ],
    deliveryFee: 150,
    discount: 0
  },
  {
    id: 'KST-1042',
    customer: 'Waqas Munir',
    phone: '0334-1122334',
    address: 'Office 2B, Blue Area, Islamabad',
    date: '10 Nov 2026',
    time: '06:50 PM',
    type: 'Delivery',
    paymentStatus: 'Cancelled',
    paymentMethod: 'Cash on Delivery',
    orderStatus: 'Cancelled',
    notes: 'Customer cancelled due to change of dinner plans.',
    items: [
      {
        id: 11,
        name: 'Shinwari Mutton Karahi',
        variant: 'Half KG Portion',
        variantPrice: 1850,
        quantity: 1,
        extras: [],
        drinks: []
      }
    ],
    deliveryFee: 150,
    discount: 0
  }
];

const STATUS_TABS = [
  'All',
  'New/Pending',
  'Confirmed',
  'Preparing',
  'Ready',
  'Completed',
  'Cancelled'
];

export default function Orders() {
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [activeTab, setActiveTab] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [selectedOrder, setSelectedOrder] = useState(null);

  // Filtered orders
  const filteredOrders = useMemo(() => {
    return orders.filter((order) => {
      const matchesTab =
        activeTab === 'All'
          ? true
          : activeTab === 'New/Pending'
          ? order.orderStatus === 'New/Pending'
          : order.orderStatus === activeTab;

      const matchesType =
        typeFilter === 'All' ? true : order.type === typeFilter;

      const query = searchQuery.trim().toLowerCase();
      const matchesSearch =
        !query ||
        order.id.toLowerCase().includes(query) ||
        order.customer.toLowerCase().includes(query) ||
        order.phone.toLowerCase().includes(query);

      return matchesTab && matchesType && matchesSearch;
    });
  }, [orders, activeTab, typeFilter, searchQuery]);

  // Order Counts
  const getTabCount = (tab) => {
    if (tab === 'All') return orders.length;
    return orders.filter((o) => o.orderStatus === tab).length;
  };

  // Status Updater
  const handleUpdateStatus = (orderId, newStatus) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, orderStatus: newStatus } : o))
    );
    if (selectedOrder && selectedOrder.id === orderId) {
      setSelectedOrder((prev) => ({ ...prev, orderStatus: newStatus }));
    }
  };

  const calculateOrderTotal = (order) => {
    const itemsTotal = order.items.reduce((sum, item) => {
      const extrasSum = item.extras.reduce((es, e) => es + e.price, 0);
      const drinksSum = item.drinks.reduce((ds, d) => ds + d.price, 0);
      return sum + (item.variantPrice + extrasSum + drinksSum) * item.quantity;
    }, 0);
    return itemsTotal + order.deliveryFee - order.discount;
  };

  const getStatusBadgeClass = (status) => {
    switch (status) {
      case 'New/Pending':
        return 'ord-status-pending';
      case 'Confirmed':
        return 'ord-status-confirmed';
      case 'Preparing':
        return 'ord-status-preparing';
      case 'Ready':
        return 'ord-status-ready';
      case 'Completed':
        return 'ord-status-completed';
      case 'Cancelled':
        return 'ord-status-cancelled';
      default:
        return 'ord-status-default';
    }
  };

  return (
    <div className="orders-container">
      {/* Page Header */}
      <header className="orders-header">
        <div>
          <span className="orders-tag">Order Management</span>
          <h1 className="orders-title">Customer Orders</h1>
          <p className="orders-subtitle">
            Live queue of incoming takeaway, dine-in, and delivery orders.
          </p>
        </div>
      </header>

      {/* Status Filter Tabs */}
      <section className="orders-tabs-scroll">
        <div className="orders-tabs">
          {STATUS_TABS.map((tab) => {
            const count = getTabCount(tab);
            return (
              <button
                key={tab}
                type="button"
                className={`orders-tab-btn ${activeTab === tab ? 'active' : ''}`}
                onClick={() => setActiveTab(tab)}
              >
                <span>{tab}</span>
                <span className="orders-tab-count">{count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Search and Filters Bar */}
      <section className="orders-filter-bar">
        <div className="orders-search-wrap">
          <Search size={18} className="orders-search-icon" />
          <input
            type="text"
            className="orders-search-input"
            placeholder="Search by customer name, phone, or order ID (e.g. 1048)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="orders-clear-search"
              onClick={() => setSearchQuery('')}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <div className="orders-type-filter">
          <span className="orders-type-label">Type:</span>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="orders-select"
          >
            <option value="All">All Types</option>
            <option value="Delivery">Delivery</option>
            <option value="Dine-in">Dine-in</option>
            <option value="Takeaway">Takeaway</option>
          </select>
        </div>
      </section>

      {/* Orders Table */}
      <section className="orders-table-card">
        {filteredOrders.length === 0 ? (
          <div className="orders-empty-state">
            <ShoppingBag size={48} color="#C83D2D" />
            <h3>No orders found</h3>
            <p>No orders match your active filter or search query.</p>
          </div>
        ) : (
          <div className="orders-table-wrap">
            <table className="orders-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Date & Time</th>
                  <th>Type</th>
                  <th>Order Summary</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredOrders.map((order) => {
                  const finalTotal = calculateOrderTotal(order);
                  return (
                    <tr key={order.id}>
                      <td>
                        <span className="order-id-badge">#{order.id}</span>
                      </td>
                      <td>
                        <strong className="order-cust-name">{order.customer}</strong>
                        <span className="order-cust-phone">{order.phone}</span>
                      </td>
                      <td>
                        <span className="order-date-text">{order.date}</span>
                        <small className="order-time-text">{order.time}</small>
                      </td>
                      <td>
                        <span className={`order-type-chip ${order.type.toLowerCase()}`}>
                          {order.type}
                        </span>
                      </td>
                      <td>
                        <div className="order-summary-box">
                          {order.items.map((item, idx) => (
                            <span key={idx} className="order-summary-line">
                              {item.quantity}x {item.name} ({item.variant})
                            </span>
                          ))}
                        </div>
                      </td>
                      <td>
                        <strong className="order-total-amount">
                          Rs. {finalTotal.toLocaleString()}
                        </strong>
                      </td>
                      <td>
                        <span className="order-payment-badge">
                          {order.paymentStatus}
                        </span>
                      </td>
                      <td>
                        <select
                          className={`order-status-dropdown ${getStatusBadgeClass(order.orderStatus)}`}
                          value={order.orderStatus}
                          onChange={(e) => handleUpdateStatus(order.id, e.target.value)}
                        >
                          <option value="New/Pending">New/Pending</option>
                          <option value="Confirmed">Confirmed</option>
                          <option value="Preparing">Preparing</option>
                          <option value="Ready">Ready</option>
                          <option value="Completed">Completed</option>
                          <option value="Cancelled">Cancelled</option>
                        </select>
                      </td>
                      <td>
                        <button
                          type="button"
                          className="order-view-btn"
                          onClick={() => setSelectedOrder(order)}
                          aria-label={`View details for order #${order.id}`}
                        >
                          <Eye size={16} />
                          <span>Details</span>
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

      {/* Illustrative Note */}
      <footer className="orders-notice">
        <AlertCircle size={15} color="#C83D2D" />
        <span>
          Illustrative order queue for client presentation. Status dropdowns update the order state dynamically in memory.
        </span>
      </footer>

      {/* Order Details Drawer / Modal */}
      {selectedOrder && (
        <div className="orders-modal-backdrop" onClick={() => setSelectedOrder(null)}>
          <aside
            className="orders-modal-drawer"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label={`Details for order #${selectedOrder.id}`}
          >
            <div className="ord-modal-head">
              <div>
                <span className="ord-modal-tag">Order Details</span>
                <h2 className="ord-modal-id">#{selectedOrder.id}</h2>
                <span className="ord-modal-time">
                  Placed on {selectedOrder.date} at {selectedOrder.time}
                </span>
              </div>
              <button
                type="button"
                className="ord-modal-close"
                onClick={() => setSelectedOrder(null)}
              >
                <X size={20} />
              </button>
            </div>

            <div className="ord-modal-body">
              {/* Customer Box */}
              <div className="ord-detail-card">
                <h3 className="ord-section-title">Customer & Fulfillment</h3>
                <div className="ord-grid-two">
                  <div className="ord-meta-group">
                    <span className="ord-meta-label">Customer Name</span>
                    <strong className="ord-meta-val">{selectedOrder.customer}</strong>
                  </div>
                  <div className="ord-meta-group">
                    <span className="ord-meta-label">Phone Number</span>
                    <span className="ord-meta-val">{selectedOrder.phone}</span>
                  </div>
                  <div className="ord-meta-group">
                    <span className="ord-meta-label">Fulfillment Type</span>
                    <span className="ord-meta-chip">{selectedOrder.type}</span>
                  </div>
                  <div className="ord-meta-group">
                    <span className="ord-meta-label">Payment Mode</span>
                    <span className="ord-meta-val">{selectedOrder.paymentStatus}</span>
                  </div>
                </div>

                <div className="ord-address-box">
                  <MapPin size={16} color="#C83D2D" />
                  <div>
                    <span className="ord-meta-label">Delivery Destination</span>
                    <p className="ord-address-text">{selectedOrder.address}</p>
                  </div>
                </div>

                {selectedOrder.notes && (
                  <div className="ord-notes-box">
                    <strong>Special Instructions:</strong> {selectedOrder.notes}
                  </div>
                )}
              </div>

              {/* Items Breakdown with Variants & Extras */}
              <div className="ord-detail-card">
                <h3 className="ord-section-title">Itemized Menu Breakdown</h3>
                <div className="ord-items-list">
                  {selectedOrder.items.map((item, idx) => (
                    <div key={idx} className="ord-item-row">
                      <div className="ord-item-left">
                        <div className="ord-item-head">
                          <strong className="ord-item-name">
                            {item.quantity}x {item.name}
                          </strong>
                          <span className="ord-item-base-price">
                            Rs. {(item.variantPrice * item.quantity).toLocaleString()}
                          </span>
                        </div>
                        <div className="ord-variant-tag">
                          <span>Portion/Variant:</span> {item.variant}
                        </div>

                        {/* Modifiers / Extras */}
                        {item.extras.length > 0 && (
                          <div className="ord-extras-box">
                            <span className="ord-extras-title">Selected Extras / Modifiers:</span>
                            <ul>
                              {item.extras.map((extra, eIdx) => (
                                <li key={eIdx}>
                                  + {extra.name} (+Rs. {extra.price})
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {/* Suggested Drinks */}
                        {item.drinks.length > 0 && (
                          <div className="ord-drinks-box">
                            <span className="ord-drinks-title">Linked Drinks / Sides:</span>
                            <ul>
                              {item.drinks.map((drink, dIdx) => (
                                <li key={dIdx}>
                                  + {drink.name} (+Rs. {drink.price})
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Totals Calculation */}
                <div className="ord-bill-summary">
                  <div className="ord-bill-row">
                    <span>Items Subtotal</span>
                    <span>
                      Rs.{' '}
                      {selectedOrder.items
                        .reduce((s, it) => {
                          const ex = it.extras.reduce((es, e) => es + e.price, 0);
                          const dr = it.drinks.reduce((ds, d) => ds + d.price, 0);
                          return s + (it.variantPrice + ex + dr) * it.quantity;
                        }, 0)
                        .toLocaleString()}
                    </span>
                  </div>
                  {selectedOrder.deliveryFee > 0 && (
                    <div className="ord-bill-row">
                      <span>Delivery Fee</span>
                      <span>Rs. {selectedOrder.deliveryFee}</span>
                    </div>
                  )}
                  {selectedOrder.discount > 0 && (
                    <div className="ord-bill-row discount">
                      <span>Promotional Discount</span>
                      <span>- Rs. {selectedOrder.discount}</span>
                    </div>
                  )}
                  <div className="ord-bill-row grand-total">
                    <strong>Grand Total</strong>
                    <strong>Rs. {calculateOrderTotal(selectedOrder).toLocaleString()}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Actions */}
            <footer className="ord-modal-foot">
              <div className="ord-status-actions">
                <span className="ord-action-label">Change Status:</span>
                <div className="ord-action-buttons">
                  <button
                    type="button"
                    className={`ord-btn-status ${selectedOrder.orderStatus === 'Confirmed' ? 'active' : ''}`}
                    onClick={() => handleUpdateStatus(selectedOrder.id, 'Confirmed')}
                  >
                    Confirm
                  </button>
                  <button
                    type="button"
                    className={`ord-btn-status ${selectedOrder.orderStatus === 'Preparing' ? 'active' : ''}`}
                    onClick={() => handleUpdateStatus(selectedOrder.id, 'Preparing')}
                  >
                    Preparing
                  </button>
                  <button
                    type="button"
                    className={`ord-btn-status ${selectedOrder.orderStatus === 'Ready' ? 'active' : ''}`}
                    onClick={() => handleUpdateStatus(selectedOrder.id, 'Ready')}
                  >
                    Ready
                  </button>
                  <button
                    type="button"
                    className={`ord-btn-status ${selectedOrder.orderStatus === 'Completed' ? 'active' : ''}`}
                    onClick={() => handleUpdateStatus(selectedOrder.id, 'Completed')}
                  >
                    Completed
                  </button>
                  <button
                    type="button"
                    className="ord-btn-status cancel"
                    onClick={() => handleUpdateStatus(selectedOrder.id, 'Cancelled')}
                  >
                    Cancel
                  </button>
                </div>
              </div>

              <div className="ord-foot-buttons">
                <button
                  type="button"
                  className="ord-print-btn"
                  onClick={() => alert(`Printing Kitchen Order Ticket (KOT) for Order #${selectedOrder.id}...`)}
                >
                  <Printer size={16} />
                  <span>Print KOT Slip</span>
                </button>
                <button
                  type="button"
                  className="ord-close-btn"
                  onClick={() => setSelectedOrder(null)}
                >
                  Done
                </button>
              </div>
            </footer>
          </aside>
        </div>
      )}
    </div>
  );
}
