import {
  Search,
  RefreshCw,
  Phone,
  MapPin,
  Ban,
  CheckCircle2,
  Users,
  Repeat,
  ShieldAlert,
  Loader2,
  AlertCircle,
  Clock,
  KeyRound,
  Trash2,
} from 'lucide-react';
import PageHeader from '../../components/PageHeader/PageHeader';
import PageSkeleton from '../../components/PageSkeleton/PageSkeleton';
import ConfirmModal from '../../components/ConfirmModal/ConfirmModal';
import Toast from '../../components/Toast/Toast';
import useCustomers from '../../hooks/useCustomers';
import {
  formatPhoneDisplay,
  formatTelLink,
  formatOrderTime,
} from '../../utils/orderHelpers';
import './Customers.css';

const FILTER_TABS = [
  { key: 'all', label: 'All Customers' },
  { key: 'repeat', label: 'Repeat (2+)' },
  { key: 'blocked', label: 'Blocked' },
];

export default function Customers() {
  const {
    customers,
    allCount,
    repeatCount,
    blockedCount,
    loading,
    updatingPhone,
    error,
    filterTab,
    setFilterTab,
    searchQuery,
    setSearchQuery,
    blockTarget,
    setBlockTarget,
    resetPinTarget,
    setResetPinTarget,
    deleteTarget,
    setDeleteTarget,
    toast,
    clearToast,
    fetchCustomers,
    handleConfirmToggleBlock,
    handleConfirmResetPin,
    handleConfirmDeleteCustomer,
  } = useCustomers();

  const tabCounts = {
    all: allCount,
    repeat: repeatCount,
    blocked: blockedCount,
  };

  return (
    <div className="customers-page">
      <Toast toast={toast} onClose={clearToast} />

      <PageHeader
        tag="CRM & Safety"
        title="Customers"
        subtitle="View every phone number, order totals, repeat guests, and block spam numbers."
        actions={
          <button
            type="button"
            className="cust-refresh-btn"
            onClick={fetchCustomers}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? 'cust-spin' : ''} />
            <span>Refresh</span>
          </button>
        }
      />

      {/* Body with side padding matching Orders page */}
      <div className="cust-body">
        {/* Summary Cards */}
        <div className="cust-stats-grid">
        <div className="cust-stat-card">
          <div className="cust-stat-icon cust-icon-dark">
            <Users size={18} />
          </div>
          <div>
            <span className="cust-stat-value">{allCount}</span>
            <span className="cust-stat-label">Total Customers</span>
          </div>
        </div>

        <div className="cust-stat-card">
          <div className="cust-stat-icon cust-icon-gold">
            <Repeat size={18} />
          </div>
          <div>
            <span className="cust-stat-value">{repeatCount}</span>
            <span className="cust-stat-label">Repeat Guests</span>
          </div>
        </div>

        <div className="cust-stat-card">
          <div className="cust-stat-icon cust-icon-red">
            <ShieldAlert size={18} />
          </div>
          <div>
            <span className="cust-stat-value">{blockedCount}</span>
            <span className="cust-stat-label">Blocked Numbers</span>
          </div>
        </div>
      </div>

      {/* Filter Tabs + Search */}
      <div className="cust-toolbar">
        <div className="cust-tabs">
          {FILTER_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`cust-tab-btn ${filterTab === tab.key ? 'active' : ''}`}
              onClick={() => setFilterTab(tab.key)}
            >
              <span>{tab.label}</span>
              <span className="cust-tab-count">{tabCounts[tab.key] || 0}</span>
            </button>
          ))}
        </div>

        <div className="cust-search-wrap">
          <Search size={16} className="cust-search-icon" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search name, phone, or area..."
            className="cust-search-input"
          />
        </div>
      </div>

      {/* States */}
      {loading && customers.length === 0 ? (
        <PageSkeleton variant="table" count={6} />
      ) : error ? (
        <div className="cust-empty-box cust-error-box">
          <AlertCircle size={28} />
          <p>{error}</p>
          <button type="button" className="cust-retry-btn" onClick={fetchCustomers}>
            Try Again
          </button>
        </div>
      ) : customers.length === 0 ? (
        <div className="cust-empty-box">
          <Users size={30} />
          <p>No customers match this filter.</p>
        </div>
      ) : (
        <div className="cust-list-wrap">
          {/* Desktop Table */}
          <div className="cust-table-card">
            <table className="cust-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Saved Area & Address</th>
                  <th>Orders</th>
                  <th>Total Spent</th>
                  <th>Last Order</th>
                  <th>Status & Action</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => {
                  const isUpdating = updatingPhone === c.phone;
                  return (
                    <tr key={c.phone} className={c.isBlocked ? 'is-blocked' : ''}>
                      <td>
                        <div className="cust-person-cell">
                          <div className="cust-avatar">
                            {(c.name || 'G').trim().charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <div className="cust-name">{c.name || 'Guest'}</div>
                            <a
                              href={formatTelLink(c.phone)}
                              className="cust-phone-link"
                            >
                              <Phone size={12} />
                              <span>{formatPhoneDisplay(c.phone)}</span>
                            </a>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="cust-addr-cell">
                          {c.lastArea ? (
                            <span className="cust-area-pill">
                              <MapPin size={12} />
                              <span>{c.lastArea}</span>
                            </span>
                          ) : (
                            <span className="cust-muted">No area saved</span>
                          )}
                          {c.lastAddress && (
                            <div className="cust-addr-text">{c.lastAddress}</div>
                          )}
                        </div>
                      </td>

                      <td>
                        <div className="cust-orders-cell">
                          <strong>{c.totalOrders || 0} total</strong>
                          <div className="cust-orders-sub">
                            <span className="c-active">
                              {c.activeOrders || 0} active
                            </span>
                            <span>·</span>
                            <span className="c-done">
                              {c.completedOrders || 0} done
                            </span>
                            {(c.cancelledOrders || 0) > 0 && (
                              <>
                                <span>·</span>
                                <span className="c-cancel">
                                  {c.cancelledOrders} cancel
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </td>

                      <td>
                        <span className="cust-spent">
                          Rs. {(c.totalSpent || 0).toLocaleString()}
                        </span>
                      </td>

                      <td>
                        <div className="cust-date-cell">
                          <Clock size={12} />
                          <span>
                            {c.lastOrderAt ? formatOrderTime(c.lastOrderAt) : '—'}
                          </span>
                        </div>
                      </td>

                      <td>
                        <div className="cust-action-cell">
                          {c.isBlocked ? (
                            <span className="cust-badge cust-badge-blocked">
                              Blocked
                            </span>
                          ) : (
                            <span className="cust-badge cust-badge-active">
                              Active
                            </span>
                          )}
                          {c.hasPin && (
                            <button
                              type="button"
                              disabled={isUpdating}
                              className="cust-block-btn cust-reset-pin-btn"
                              onClick={() => setResetPinTarget(c)}
                              title="Clear forgotten 4-digit PIN"
                            >
                              <KeyRound size={13} />
                              <span>Reset PIN</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isUpdating}
                            className={`cust-block-btn ${
                              c.isBlocked ? 'is-unblock' : 'is-block'
                            }`}
                            onClick={() => setBlockTarget(c)}
                          >
                            {isUpdating ? (
                              <Loader2 size={13} className="cust-spin" />
                            ) : c.isBlocked ? (
                              <CheckCircle2 size={13} />
                            ) : (
                              <Ban size={13} />
                            )}
                            <span>{c.isBlocked ? 'Unblock' : 'Block'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isUpdating}
                            className="cust-block-btn cust-delete-btn"
                            onClick={() => setDeleteTarget(c)}
                            title="Delete customer and full details"
                          >
                            <Trash2 size={13} />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="cust-mobile-cards">
            {customers.map((c) => {
              const isUpdating = updatingPhone === c.phone;
              return (
                <div
                  key={c.phone}
                  className={`cust-mobile-card ${c.isBlocked ? 'is-blocked' : ''}`}
                >
                  <div className="cust-mc-top">
                    <div className="cust-person-cell">
                      <div className="cust-avatar">
                        {(c.name || 'G').trim().charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div className="cust-name">{c.name || 'Guest'}</div>
                        <a href={formatTelLink(c.phone)} className="cust-phone-link">
                          <Phone size={12} />
                          <span>{formatPhoneDisplay(c.phone)}</span>
                        </a>
                      </div>
                    </div>

                    {c.isBlocked ? (
                      <span className="cust-badge cust-badge-blocked">Blocked</span>
                    ) : (
                      <span className="cust-badge cust-badge-active">Active</span>
                    )}
                  </div>

                  {(c.lastArea || c.lastAddress) && (
                    <div className="cust-mc-addr">
                      <MapPin size={13} />
                      <span>
                        {[c.lastArea, c.lastAddress].filter(Boolean).join(' — ')}
                      </span>
                    </div>
                  )}

                  <div className="cust-mc-stats">
                    <div>
                      <span>Orders</span>
                      <strong>{c.totalOrders || 0}</strong>
                    </div>
                    <div>
                      <span>Active</span>
                      <strong>{c.activeOrders || 0}</strong>
                    </div>
                    <div>
                      <span>Done</span>
                      <strong>{c.completedOrders || 0}</strong>
                    </div>
                    <div>
                      <span>Spent</span>
                      <strong>Rs. {(c.totalSpent || 0).toLocaleString()}</strong>
                    </div>
                  </div>

                  <div className="cust-mc-footer">
                    <span className="cust-date-cell">
                      <Clock size={12} />
                      <span>
                        {c.lastOrderAt ? formatOrderTime(c.lastOrderAt) : 'No orders'}
                      </span>
                    </span>

                    {c.hasPin && (
                      <button
                        type="button"
                        disabled={isUpdating}
                        className="cust-block-btn cust-reset-pin-btn"
                        onClick={() => setResetPinTarget(c)}
                      >
                        <KeyRound size={13} />
                        <span>Reset PIN</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isUpdating}
                      className={`cust-block-btn ${
                        c.isBlocked ? 'is-unblock' : 'is-block'
                      }`}
                      onClick={() => setBlockTarget(c)}
                    >
                      {isUpdating ? (
                        <Loader2 size={13} className="cust-spin" />
                      ) : c.isBlocked ? (
                        <CheckCircle2 size={13} />
                      ) : (
                        <Ban size={13} />
                      )}
                      <span>{c.isBlocked ? 'Unblock' : 'Block'}</span>
                    </button>

                    <button
                      type="button"
                      disabled={isUpdating}
                      className="cust-block-btn cust-delete-btn"
                      onClick={() => setDeleteTarget(c)}
                      title="Delete customer and full details"
                    >
                      <Trash2 size={13} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      </div>

      <ConfirmModal
        isOpen={Boolean(blockTarget)}
        title={
          blockTarget?.isBlocked
            ? 'Unblock Customer Number?'
            : 'Block Customer Number?'
        }
        message={
          blockTarget?.isBlocked
            ? `Allow ${blockTarget?.name || 'this guest'} (${formatPhoneDisplay(
                blockTarget?.phone
              )}) to place orders again?`
            : `Block ${blockTarget?.name || 'this guest'} (${formatPhoneDisplay(
                blockTarget?.phone
              )}) from placing new orders?`
        }
        confirmLabel={blockTarget?.isBlocked ? 'Unblock' : 'Block Number'}
        cancelLabel="Cancel"
        loading={Boolean(updatingPhone)}
        onConfirm={handleConfirmToggleBlock}
        onCancel={() => setBlockTarget(null)}
      />

      <ConfirmModal
        isOpen={Boolean(resetPinTarget)}
        title="Reset Customer 4-Digit PIN?"
        message={`Clear the forgotten 4-digit PIN for ${resetPinTarget?.name || 'this customer'} (${formatPhoneDisplay(
          resetPinTarget?.phone
        )})? They can set a new PIN on their next visit.`}
        confirmLabel="Yes, Reset PIN"
        cancelLabel="Cancel"
        loading={Boolean(updatingPhone)}
        onConfirm={handleConfirmResetPin}
        onCancel={() => setResetPinTarget(null)}
      />

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Permanently Delete Customer?"
        message={
          deleteTarget
            ? (deleteTarget.totalOrders || 0) > 0
              ? `Delete ${deleteTarget.name || 'Guest'} (${formatPhoneDisplay(
                  deleteTarget.phone
                )}) and all ${deleteTarget.totalOrders} order record(s) (Rs. ${Number(
                  deleteTarget.totalSpent || 0
                ).toLocaleString()})? Their saved address, PIN, devices, and order history will be permanently removed.`
              : `Delete ${deleteTarget.name || 'Guest'} (${formatPhoneDisplay(
                  deleteTarget.phone
                )}) and all saved details (address, PIN, and device history)?`
            : ''
        }
        confirmLabel="Yes, Delete Customer"
        cancelLabel="Cancel"
        loading={Boolean(updatingPhone)}
        onConfirm={handleConfirmDeleteCustomer}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
