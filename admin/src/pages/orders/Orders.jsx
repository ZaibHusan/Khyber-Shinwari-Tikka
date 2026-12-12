import {
  Search,
  RefreshCw,
  Phone,
  MapPin,
  MessageCircle,
  Printer,
  ChefHat,
  Receipt,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  ShieldCheck,
  Ban,
  Eye,
  X,
  ArrowRight,
  Clock,
  ShoppingBag,
  AlertCircle,
  Lock,
  Trash2,
} from 'lucide-react';
import PageHeader from '../../components/PageHeader/PageHeader';
import PageSkeleton from '../../components/PageSkeleton/PageSkeleton';
import ConfirmModal from '../../components/ConfirmModal/ConfirmModal';
import Toast from '../../components/Toast/Toast';
import useOrders from '../../hooks/useOrders';
import {
  STATUS_LABELS,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  formatPaymentMethodLabel,
  formatPhoneDisplay,
  formatTelLink,
  buildWhatsAppUrl,
  buildSmsUrl,
  formatOrderTime,
  getNextStepConfig,
  needsPaymentVerification,
} from '../../utils/orderHelpers';
import './Orders.css';

// Unified 5-Tab Workflow: Pending -> Processing (Confirmed + Preparing) -> On the Way -> Delivered -> Cancelled
const STATUS_TABS = [
  { key: 'pending', label: 'Pending' },
  { key: 'processing', label: 'Processing' },
  { key: 'out_for_delivery', label: 'On the Way' },
  { key: 'delivered', label: 'Delivered' },
  { key: 'cancelled', label: 'Cancelled' },
];

const QUICK_CANCEL_REASONS = [
  'Customer did not answer call',
  'Fake / invalid address',
  'Payment proof invalid',
  'Customer requested cancel',
];

export default function Orders() {
  const {
    orders,
    filteredOrders,
    statusCounts,
    loading,
    updatingId,
    error,
    statusFilter,
    setStatusFilter,
    orderTypeFilter,
    setOrderTypeFilter,
    searchQuery,
    setSearchQuery,
    selectedOrder,
    setSelectedOrderId,
    cancelTarget,
    setCancelTarget,
    cancelReason,
    setCancelReason,
    handleConfirmCancel,
    blockTarget,
    setBlockTarget,
    handleConfirmToggleBlock,
    deleteTarget,
    setDeleteTarget,
    handleConfirmDeleteOrder,
    codConfirmTarget,
    setCodConfirmTarget,
    handleConfirmNewCod,
    handleSmartNextStep,
    proofLightboxUrl,
    setProofLightboxUrl,
    toast,
    clearToast,
    fetchOrders,
    handleVerifyPayment,
    handlePrintKitchen,
    handlePrintBill,
    handleMarkRefunded,
    handleRetryKpra,
  } = useOrders();

  const pendingCount = statusCounts.pending || 0;
  const processingCount =
    (statusCounts.confirmed || 0) + (statusCounts.preparing || 0);
  const verifyPendingCount = orders.filter((o) =>
    needsPaymentVerification(o)
  ).length;

  const getTabCount = (tabKey) => {
    if (tabKey === 'all') return orders.length;
    if (tabKey === 'processing') return processingCount;
    return statusCounts[tabKey] || 0;
  };

  return (
    <div className="ord-container">
      <PageHeader
        tag="Live Orders Queue"
        title="Orders"
        subtitle="Pending → Processing → On the Way → Delivered. Tap an action to move each order quickly."
        actions={
          <div className="ord-header-actions">
            {verifyPendingCount > 0 && (
              <button
                type="button"
                className="ord-verify-alert-pill"
                onClick={() => setStatusFilter('pending')}
              >
                <Lock size={13} />
                <span>{verifyPendingCount} Verify Payment</span>
              </button>
            )}
            {pendingCount > 0 && (
              <button
                type="button"
                className="ord-pending-pill"
                onClick={() => setStatusFilter('pending')}
              >
                {pendingCount} Pending
              </button>
            )}
            <button
              type="button"
              className="ord-refresh-btn"
              onClick={() => fetchOrders(false)}
              disabled={loading}
            >
              <RefreshCw size={16} className={loading ? 'ord-spin' : ''} />
              <span>Refresh</span>
            </button>
          </div>
        }
      />

      {/* Horizontal Swipeable Status Tabs */}
      <div className="ord-tabs-scroll">
        <div className="ord-tabs-row">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab.key}
              type="button"
              className={`ord-tab-btn ${statusFilter === tab.key ? 'active' : ''}`}
              onClick={() => setStatusFilter(tab.key)}
            >
              <span>{tab.label}</span>
              <span className="ord-tab-count">{getTabCount(tab.key)}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Search + Order Type Filter */}
      <section className="ord-toolbar">
        <div className="ord-search-wrap">
          <Search size={17} className="ord-search-icon" />
          <input
            type="text"
            className="ord-search-input"
            placeholder="Search #KST, Phone, Name, Area, Table, or TID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button
              type="button"
              className="ord-clear-btn"
              onClick={() => setSearchQuery('')}
            >
              <X size={16} />
            </button>
          )}
        </div>

        <select
          className="ord-type-select"
          value={orderTypeFilter}
          onChange={(e) => setOrderTypeFilter(e.target.value)}
        >
          <option value="all">All Order Types</option>
          <option value="delivery">Delivery Only</option>
          <option value="takeaway">Takeaway Only</option>
          <option value="dine_in">Dine-In / Table QR</option>
        </select>
      </section>

      {/* Orders List */}
      {loading && orders.length === 0 ? (
        <PageSkeleton variant="orders" count={6} />
      ) : error ? (
        <div className="ord-state-box">
          <AlertCircle size={28} color="#C83D2D" />
          <h3>Could not load orders</h3>
          <p className="ord-error-text">{error}</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="ord-state-box">
          <ShoppingBag size={30} color="#77716A" />
          <h3>No orders found</h3>
          <p>Try clearing your filter or refreshing when new orders arrive.</p>
        </div>
      ) : (
        <section className="ord-grid">
          {filteredOrders.map((order) => {
            const nextStep = getNextStepConfig(order);
            const telLink = formatTelLink(order.customer?.phone);
            const waLink = buildWhatsAppUrl(order);
            const isBusy = updatingId === order._id;

            return (
              <article
                key={order._id}
                className={`ord-card status-${order.status}`}
              >
                {/* Card Top: Code, Type, Status */}
                <div className="ord-card-head">
                  <div>
                    <div className="ord-code-row">
                      <strong className="ord-code">#{order.orderCode}</strong>
                      <span className="ord-type-pill">
                        {order.orderType === 'dine_in' && order.tableNumber
                          ? order.tableNumber
                          : ORDER_TYPE_LABELS[order.orderType]}
                      </span>
                    </div>
                    <span className="ord-time">
                      <Clock size={12} />
                      {formatOrderTime(order.createdAt)}
                    </span>
                  </div>

                  <span className={`ord-status-pill ${order.status}`}>
                    {STATUS_LABELS[order.status] || order.status}
                  </span>
                </div>

                {/* Customer Phone & Address */}
                <div className="ord-customer-box">
                  <div className="ord-cust-top">
                    <strong className="ord-cust-name">
                      {order.customer?.name}
                    </strong>
                    {telLink ? (
                      <a href={telLink} className="ord-phone-link">
                        <Phone size={13} />
                        <span>{formatPhoneDisplay(order.customer?.phone)}</span>
                      </a>
                    ) : (
                      <span className="ord-phone-text">
                        {formatPhoneDisplay(order.customer?.phone)}
                      </span>
                    )}
                  </div>

                  {order.orderType === 'delivery' ? (
                    <div className="ord-address-line">
                      <MapPin size={14} className="ord-pin-icon" />
                      <span>
                        <b>{order.customer?.area}:</b> {order.customer?.address}
                      </span>
                    </div>
                  ) : (
                    <div className="ord-address-line">
                      <MapPin size={14} className="ord-pin-icon" />
                      <span>
                        {order.orderType === 'dine_in'
                          ? `Dine-In · ${order.tableNumber || 'Table'}`
                          : 'Self Pickup (Takeaway)'}
                      </span>
                    </div>
                  )}

                  <div className="ord-badges-row">
                    {order.isCustomerBlocked ? (
                      <span className="ord-mini-badge blocked">
                        <Ban size={11} /> Blocked
                      </span>
                    ) : order.isNewCustomer ? (
                      <span className="ord-mini-badge new-cust">
                        <AlertTriangle size={11} /> New COD
                      </span>
                    ) : order.orderChannel !== 'local' && order.deviceVerified === false ? (
                      <span className="ord-mini-badge new-cust" title="Returning phone ordered from a new/unverified device — call to confirm">
                        <AlertTriangle size={11} /> New Device · Call
                      </span>
                    ) : (
                      <span className="ord-mini-badge trusted">
                        <ShieldCheck size={11} /> Trusted
                      </span>
                    )}
                    {order.addressChanged && (
                      <span className="ord-mini-badge new-cust">
                        <AlertTriangle size={11} /> Address Changed
                      </span>
                    )}

                    <span
                      className={`ord-mini-badge pay-${order.paymentStatus}`}
                    >
                      {formatPaymentMethodLabel(
                        order.paymentMethod,
                        order.orderType,
                        order.orderChannel
                      )}{' '}
                      · {PAYMENT_STATUS_LABELS[order.paymentStatus]}
                    </span>

                    {order.paymentProof?.transactionId && (
                      <span className="ord-mini-badge tid">
                        TID: {order.paymentProof.transactionId}
                      </span>
                    )}

                    {order.kpra?.syncStatus === 'synced' && (
                      <span className="ord-mini-badge kpra-ok">
                        Tax Rs. {Number(order.taxAmount || 0).toLocaleString()} · KPRA{' '}
                        {order.kpra.transactionId || order.kpra.invoiceNo}
                        {order.kpra.creditNoteStatus === 'synced' ? ' · CN' : ''}
                      </span>
                    )}

                    {order.kpra?.applicable &&
                      order.kpra?.syncStatus === 'pending' && (
                        <span className="ord-mini-badge kpra-none">
                          Tax Rs. {Number(order.taxAmount || 0).toLocaleString()} · KPRA Pending
                        </span>
                      )}

                    {order.status === 'delivered' &&
                      !order.kpra?.applicable &&
                      !(order.taxAmount > 0) && (
                        <span className="ord-mini-badge kpra-none">
                          Tax Paid: External Software
                        </span>
                      )}

                    {(order.kpra?.syncStatus === 'failed' ||
                      order.kpra?.creditNoteStatus === 'failed') && (
                      <span className="ord-mini-badge kpra-fail">
                        KPRA Sync Failed
                      </span>
                    )}

                    {order.refundStatus === 'refund_pending' && (
                      <span className="ord-mini-badge refund-pend">
                        Refund Pending
                      </span>
                    )}

                    {order.refundStatus === 'refunded' && (
                      <span className="ord-mini-badge refund-done">
                        Refunded
                      </span>
                    )}
                  </div>

                  {order.customer?.notes && (
                    <div className="ord-card-note" title={order.customer.notes}>
                      <b>Note:</b> {order.customer.notes}
                    </div>
                  )}

                  {order.status === 'cancelled' && order.cancelReason && (
                    <div className="ord-card-cancel-note">
                      <b>Cancelled:</b> {order.cancelReason}
                    </div>
                  )}
                </div>

                {/* Items & Total */}
                <div className="ord-items-preview">
                  <div className="ord-items-text">
                    {order.items?.slice(0, 2).map((it, idx) => (
                      <div key={idx}>
                        <b>{it.qty}x</b> {it.name}
                        {it.variantName ? ` (${it.variantName})` : ''}
                      </div>
                    ))}
                    {order.items?.length > 2 && (
                      <span className="ord-more-items">
                        +{order.items.length - 2} more item(s)
                      </span>
                    )}
                  </div>
                  <div className="ord-total-col">
                    <span>Total</span>
                    <strong>
                      Rs. {Number(order.totalAmount || 0).toLocaleString()}
                    </strong>
                  </div>
                </div>

                {/* Clean 1-Tap Action Footer */}
                <div className="ord-card-actions">
                  {nextStep && (
                    <button
                      type="button"
                      className={`ord-primary-btn ${
                        nextStep.requiresPaymentFirst ? 'verify-lock' : ''
                      }`}
                      disabled={isBusy}
                      onClick={() => handleSmartNextStep(order)}
                    >
                      {nextStep.requiresPaymentFirst && <Lock size={14} />}
                      <span>
                        {isBusy ? 'Updating...' : nextStep.buttonLabel}
                      </span>
                      <ArrowRight size={15} />
                    </button>
                  )}

                  <div className="ord-secondary-actions">
                    <button
                      type="button"
                      className="ord-icon-btn"
                      onClick={() => handlePrintKitchen(order)}
                      title="Print Kitchen Slip (KOT)"
                    >
                      <ChefHat size={15} />
                      <span>KOT</span>
                    </button>
                    <button
                      type="button"
                      className="ord-icon-btn"
                      onClick={() => handlePrintBill(order)}
                      title="Print Customer Delivery Bill"
                    >
                      <Receipt size={15} />
                      <span>Bill</span>
                    </button>
                    {waLink && (
                      <a
                        href={waLink}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ord-icon-btn wa"
                        title="Message customer on WhatsApp"
                      >
                        <MessageCircle size={15} />
                        <span>WA</span>
                      </a>
                    )}
                    <button
                      type="button"
                      className="ord-icon-btn details"
                      onClick={() => setSelectedOrderId(order._id)}
                    >
                      <Eye size={15} />
                      <span>Details</span>
                    </button>
                    {(order.status === 'delivered' || order.status === 'cancelled') && (
                      <button
                        type="button"
                        className="ord-icon-btn delete"
                        disabled={isBusy}
                        onClick={() => setDeleteTarget(order)}
                        title="Delete order permanently"
                      >
                        <Trash2 size={15} />
                        <span>Delete</span>
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Order Detail Bottom Sheet / Modal */}
      {selectedOrder && (
        <div
          className="ord-modal-backdrop"
          onClick={() => setSelectedOrderId(null)}
        >
          <div
            className="ord-modal-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ord-modal-head">
              <div>
                <span className="ord-modal-tag">
                  {ORDER_TYPE_LABELS[selectedOrder.orderType]}
                  {selectedOrder.tableNumber
                    ? ` · ${selectedOrder.tableNumber}`
                    : ''}{' '}
                  · {formatOrderTime(selectedOrder.createdAt)}
                </span>
                <h2>Order #{selectedOrder.orderCode}</h2>
              </div>
              <button
                type="button"
                className="ord-modal-close"
                onClick={() => setSelectedOrderId(null)}
              >
                <X size={18} />
              </button>
            </div>

            <div className="ord-modal-scroll">
              {/* Customer Contact & Address Section */}
              <div className="ord-detail-section">
                <div className="ord-detail-sec-head">
                  <strong>Customer Contact &amp; Address</strong>
                  {selectedOrder.isNewCustomer ? (
                    <span className="ord-mini-badge new-cust">
                      New Customer
                    </span>
                  ) : selectedOrder.orderChannel !== 'local' && selectedOrder.deviceVerified === false ? (
                    <span className="ord-mini-badge new-cust">
                      New / Unverified Device — Call to Confirm
                    </span>
                  ) : (
                    <span className="ord-mini-badge trusted">
                      Trusted (Verified Device)
                    </span>
                  )}
                </div>

                <div className="ord-detail-cust-info">
                  <div>
                    <span className="ord-detail-label">Name:</span>{' '}
                    <b>{selectedOrder.customer?.name}</b>
                  </div>
                  <div>
                    <span className="ord-detail-label">Phone:</span>{' '}
                    <b>{formatPhoneDisplay(selectedOrder.customer?.phone)}</b>
                  </div>
                  {selectedOrder.orderType === 'delivery' && (
                    <div>
                      <span className="ord-detail-label">Address:</span>{' '}
                      <b>
                        {selectedOrder.customer?.area} —{' '}
                        {selectedOrder.customer?.address}
                      </b>
                    </div>
                  )}
                  {selectedOrder.customer?.notes && (
                    <div className="ord-note-callout">
                      <b>Customer Note:</b> {selectedOrder.customer.notes}
                    </div>
                  )}
                  {selectedOrder.status === 'cancelled' &&
                    selectedOrder.cancelReason && (
                      <div className="ord-cancel-callout">
                        <b>Cancel Reason:</b> {selectedOrder.cancelReason}
                      </div>
                    )}
                </div>

                {/* 1-Tap Contact Strip (Call / WhatsApp / SMS / Block) */}
                <div className="ord-contact-strip">
                  {formatTelLink(selectedOrder.customer?.phone) && (
                    <a
                      href={formatTelLink(selectedOrder.customer?.phone)}
                      className="ord-contact-btn call"
                    >
                      <Phone size={15} />
                      <span>Call</span>
                    </a>
                  )}
                  {buildWhatsAppUrl(selectedOrder) && (
                    <a
                      href={buildWhatsAppUrl(selectedOrder)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="ord-contact-btn wa"
                    >
                      <MessageCircle size={15} />
                      <span>WhatsApp</span>
                    </a>
                  )}
                  {buildSmsUrl(selectedOrder) && (
                    <a
                      href={buildSmsUrl(selectedOrder)}
                      className="ord-contact-btn sms"
                    >
                      <span>SMS</span>
                    </a>
                  )}
                  <button
                    type="button"
                    className={`ord-contact-btn ${
                      selectedOrder.isCustomerBlocked ? 'unblock' : 'block'
                    }`}
                    onClick={() => setBlockTarget(selectedOrder)}
                    disabled={updatingId === selectedOrder._id}
                  >
                    <Ban size={15} />
                    <span>
                      {selectedOrder.isCustomerBlocked ? 'Unblock' : 'Block'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Payment & Verification Proof */}
              <div className="ord-detail-section">
                <div className="ord-detail-sec-head">
                  <strong>
                    Payment:{' '}
                    {formatPaymentMethodLabel(
                      selectedOrder.paymentMethod,
                      selectedOrder.orderType,
                      selectedOrder.orderChannel
                    ) || PAYMENT_METHOD_LABELS[selectedOrder.paymentMethod]}
                  </strong>
                  <span
                    className={`ord-mini-badge pay-${selectedOrder.paymentStatus}`}
                  >
                    {PAYMENT_STATUS_LABELS[selectedOrder.paymentStatus]}
                  </span>
                </div>

                {selectedOrder.paymentProof?.transactionId && (
                  <p className="ord-tid-line">
                    Transaction ID (TID):{' '}
                    <b>{selectedOrder.paymentProof.transactionId}</b>
                  </p>
                )}

                {selectedOrder.paymentProof?.url && (
                  <div className="ord-proof-wrap">
                    <img
                      src={selectedOrder.paymentProof.url}
                      alt="Payment proof"
                      className="ord-proof-img"
                      onClick={() =>
                        setProofLightboxUrl(selectedOrder.paymentProof.url)
                      }
                    />
                    <span className="ord-proof-hint">Tap photo to enlarge</span>
                  </div>
                )}

                {needsPaymentVerification(selectedOrder) && (
                  <div className="ord-pay-lock-banner">
                    <Lock size={15} />
                    <span>
                      {selectedOrder.paymentStatus === 'rejected'
                        ? 'Payment proof was rejected. Re-verify if valid, or cancel order.'
                        : 'Verify screenshot / TID and mark Paid below before processing this order.'}
                    </span>
                  </div>
                )}

                {selectedOrder.orderChannel !== 'local' &&
                  selectedOrder.paymentMethod !== 'cod' &&
                  selectedOrder.paymentStatus !== 'paid' && (
                    <div className="ord-verify-row">
                      <button
                        type="button"
                        className="ord-verify-btn approve"
                        disabled={updatingId === selectedOrder._id}
                        onClick={() => handleVerifyPayment(selectedOrder, 'paid')}
                      >
                        <CheckCircle2 size={15} />
                        <span>Verify &amp; Mark Paid</span>
                      </button>
                      <button
                        type="button"
                        className="ord-verify-btn reject"
                        disabled={updatingId === selectedOrder._id}
                        onClick={() =>
                          handleVerifyPayment(selectedOrder, 'rejected')
                        }
                      >
                        <XCircle size={15} />
                        <span>Reject Proof</span>
                      </button>
                    </div>
                  )}
              </div>

              {/* Ordered Items & Bill Summary */}
              <div className="ord-detail-section">
                <strong>Items ({selectedOrder.items?.length || 0})</strong>
                <div className="ord-detail-items">
                  {selectedOrder.items?.map((item, idx) => (
                    <div key={idx} className="ord-detail-item-row">
                      <div>
                        <div className="ord-detail-item-title">
                          <b>{item.qty}x</b> {item.name}
                          {item.variantName ? ` (${item.variantName})` : ''}
                        </div>
                        {item.spiceLevel && (
                          <div className="ord-detail-item-sub">
                            Spice: {item.spiceLevel}
                          </div>
                        )}
                        {item.extras?.length > 0 && (
                          <div className="ord-detail-item-sub">
                            Extras:{' '}
                            {item.extras
                              .map((ex) => `${ex.name} (Rs. ${ex.price})`)
                              .join(', ')}
                          </div>
                        )}
                      </div>
                      <strong className="ord-detail-item-price">
                        Rs. {Number(item.lineTotal || 0).toLocaleString()}
                      </strong>
                    </div>
                  ))}
                </div>

                <div className="ord-bill-totals">
                  <div>
                    <span>Subtotal</span>
                    <span>
                      Rs. {Number(selectedOrder.subtotal || 0).toLocaleString()}
                    </span>
                  </div>
                  {selectedOrder.deliveryFee > 0 && (
                    <div>
                      <span>Delivery Fee</span>
                      <span>
                        Rs.{' '}
                        {Number(selectedOrder.deliveryFee).toLocaleString()}
                      </span>
                    </div>
                  )}
                  {selectedOrder.taxAmount > 0 && (
                    <div>
                      <span>
                        Tax ({selectedOrder.taxRate || 0}%
                        {selectedOrder.taxMode === 'inclusive' ? ' incl.' : ''})
                      </span>
                      <span>
                        Rs. {Number(selectedOrder.taxAmount).toLocaleString()}
                      </span>
                    </div>
                  )}
                  {selectedOrder.discount > 0 && (
                    <div className="ord-discount-line">
                      <span>Discount</span>
                      <span>
                        - Rs. {Number(selectedOrder.discount).toLocaleString()}
                      </span>
                    </div>
                  )}
                  <div className="grand">
                    <span>Grand Total</span>
                    <span>
                      Rs.{' '}
                      {Number(selectedOrder.totalAmount || 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              </div>

              {/* KPRA Fiscal & Refund Status */}
              {(selectedOrder.status === 'delivered' ||
                selectedOrder.taxAmount > 0 ||
                (selectedOrder.kpra?.syncStatus &&
                  selectedOrder.kpra.syncStatus !== 'not_applicable') ||
                (selectedOrder.refundStatus &&
                  selectedOrder.refundStatus !== 'none')) && (
                <div className="ord-detail-section ord-kpra-box">
                  <strong>Tax &amp; KPRA Details</strong>
                  {selectedOrder.kpra?.applicable ||
                  selectedOrder.taxAmount > 0 ||
                  (selectedOrder.kpra?.syncStatus &&
                    selectedOrder.kpra.syncStatus !== 'not_applicable') ? (
                    <div className="ord-kpra-meta">
                      <div>
                        <span>Tax Paid:</span>{' '}
                        <b>
                          Rs. {Number(selectedOrder.taxAmount || 0).toLocaleString()} (
                          {selectedOrder.taxRate || 0}%)
                        </b>
                        {selectedOrder.taxableAmount > 0 &&
                          ` on Taxable Rs. ${Number(selectedOrder.taxableAmount).toLocaleString()}`}
                      </div>
                      <div>
                        <span>KPRA Status:</span>{' '}
                        <b className={`ord-kpra-state ${selectedOrder.kpra?.syncStatus || 'pending'}`}>
                          {(selectedOrder.kpra?.syncStatus || 'pending').toUpperCase()}
                        </b>
                        {selectedOrder.kpra?.posId ? ` · POS: ${selectedOrder.kpra.posId}` : ''}
                      </div>
                      {selectedOrder.kpra?.invoiceNo && (
                        <div>
                          <span>KPRA Invoice #:</span> <code>{selectedOrder.kpra.invoiceNo}</code>
                        </div>
                      )}
                      {selectedOrder.kpra?.transactionId && (
                        <div>
                          <span>KPRA Tax / Tx ID:</span>{' '}
                          <code>{selectedOrder.kpra.transactionId}</code>
                        </div>
                      )}
                      {selectedOrder.kpra?.syncedAt && (
                        <div>
                          <span>Synced At:</span>{' '}
                          <span>{formatOrderTime(selectedOrder.kpra.syncedAt)}</span>
                        </div>
                      )}
                      {selectedOrder.kpra?.qrUrl && (
                        <div>
                          <span>Verification:</span>{' '}
                          <a
                            href={selectedOrder.kpra.qrUrl}
                            target="_blank"
                            rel="noreferrer"
                            style={{ color: '#C83D2D', fontWeight: 700 }}
                          >
                            Verify on KPRA
                          </a>
                        </div>
                      )}
                      {selectedOrder.kpra?.creditNoteStatus &&
                        selectedOrder.kpra.creditNoteStatus !== 'none' && (
                            <div>
                              <span>Credit Note:</span>{' '}
                              <b>{selectedOrder.kpra.creditNoteStatus.toUpperCase()}</b>
                              {selectedOrder.kpra.creditNoteNo
                                ? ` (${selectedOrder.kpra.creditNoteNo})`
                                : ''}
                            </div>
                          )}
                        {selectedOrder.kpra.lastError && (
                          <div className="ord-kpra-err">
                            Error: {selectedOrder.kpra.lastError}
                          </div>
                        )}
                        {(selectedOrder.kpra.syncStatus === 'failed' ||
                          selectedOrder.kpra.creditNoteStatus === 'failed') && (
                          <button
                            type="button"
                            className="ord-kpra-retry-btn"
                            disabled={updatingId === selectedOrder._id}
                            onClick={() => handleRetryKpra(selectedOrder)}
                          >
                            <RefreshCw size={14} />
                            <span>
                              {updatingId === selectedOrder._id ? 'Retrying...' : 'Retry KPRA Sync'}
                            </span>
                          </button>
                        )}
                      </div>
                    ) : (
                      <div className="ord-kpra-meta">
                        <div>
                          <span>Tax Status:</span>{' '}
                          <b>Tax Paid Through External Software</b>
                        </div>
                        <div style={{ fontSize: 11.5, color: '#77716A' }}>
                          In-app KPRA system was OFF for this order, so tax is recorded in the restaurant&apos;s external tax software.
                        </div>
                      </div>
                    )}

                  {selectedOrder.refundStatus &&
                    selectedOrder.refundStatus !== 'none' && (
                      <div className="ord-refund-meta">
                        <div>
                          <span>Refund Status:</span>{' '}
                          <b className={`ord-refund-state ${selectedOrder.refundStatus}`}>
                            {selectedOrder.refundStatus === 'refund_pending'
                              ? 'Refund Pending'
                              : 'Refunded'}
                          </b>
                          {selectedOrder.refundAmount > 0 &&
                            ` · Rs. ${Number(selectedOrder.refundAmount).toLocaleString()}`}
                        </div>
                        {selectedOrder.status === 'cancelled' &&
                          selectedOrder.refundStatus === 'refund_pending' && (
                            <button
                              type="button"
                              className="ord-refund-btn"
                              disabled={updatingId === selectedOrder._id}
                              onClick={() => handleMarkRefunded(selectedOrder)}
                            >
                              <CheckCircle2 size={14} />
                              <span>
                                {updatingId === selectedOrder._id
                                  ? 'Updating...'
                                  : 'Mark as Refunded'}
                              </span>
                            </button>
                          )}
                      </div>
                    )}
                </div>
              )}

              {/* Print Actions (80mm Thermal Receipts) */}
              <div className="ord-print-row">
                <button
                  type="button"
                  className="ord-print-btn kitchen"
                  onClick={() => handlePrintKitchen(selectedOrder)}
                >
                  <Printer size={16} />
                  <span>Print Kitchen Slip (KOT)</span>
                </button>
                <button
                  type="button"
                  className="ord-print-btn bill"
                  onClick={() => handlePrintBill(selectedOrder)}
                >
                  <Printer size={16} />
                  <span>Print Customer Bill</span>
                </button>
              </div>

              {/* Order Timeline */}
              {selectedOrder.statusHistory?.length > 0 && (
                <div className="ord-detail-section">
                  <strong>Order Timeline</strong>
                  <div className="ord-history-list">
                    {selectedOrder.statusHistory.map((step, i) => (
                      <div key={i} className="ord-history-row">
                        <span className="ord-history-status">
                          {STATUS_LABELS[step.status] || step.status}
                        </span>
                        <span className="ord-history-time">
                          {formatOrderTime(step.at)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Sticky Modal Footer */}
            <div className="ord-modal-footer">
              {(selectedOrder.status === 'delivered' ||
                selectedOrder.status === 'cancelled') && (
                <button
                  type="button"
                  className="ord-footer-delete-btn"
                  disabled={updatingId === selectedOrder._id}
                  onClick={() => setDeleteTarget(selectedOrder)}
                  title="Delete order permanently"
                >
                  <Trash2 size={15} />
                  <span>Delete</span>
                </button>
              )}
              {selectedOrder.status !== 'delivered' &&
                selectedOrder.status !== 'cancelled' && (
                  <button
                    type="button"
                    className="ord-footer-cancel-btn"
                    disabled={updatingId === selectedOrder._id}
                    onClick={() => setCancelTarget(selectedOrder)}
                  >
                    Cancel Order
                  </button>
                )}

              {getNextStepConfig(selectedOrder) ? (
                <button
                  type="button"
                  className={`ord-footer-next-btn ${
                    getNextStepConfig(selectedOrder).requiresPaymentFirst
                      ? 'locked'
                      : ''
                  }`}
                  disabled={
                    updatingId === selectedOrder._id ||
                    getNextStepConfig(selectedOrder).requiresPaymentFirst
                  }
                  onClick={() => handleSmartNextStep(selectedOrder)}
                >
                  {getNextStepConfig(selectedOrder).requiresPaymentFirst && (
                    <Lock size={15} />
                  )}
                  <span>
                    {updatingId === selectedOrder._id
                      ? 'Updating...'
                      : getNextStepConfig(selectedOrder).buttonLabel}
                  </span>
                  {!getNextStepConfig(selectedOrder).requiresPaymentFirst && (
                    <ArrowRight size={16} />
                  )}
                </button>
              ) : (
                <button
                  type="button"
                  className="ord-footer-close-btn"
                  onClick={() => setSelectedOrderId(null)}
                >
                  Close
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Cancel Order Reason Modal */}
      {cancelTarget && (
        <div
          className="ord-modal-backdrop"
          onClick={() => {
            setCancelTarget(null);
            setCancelReason('');
          }}
        >
          <div
            className="ord-cancel-dialog"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="ord-modal-head">
              <div>
                <span className="ord-modal-tag">Cancel Order</span>
                <h2>Cancel #{cancelTarget.orderCode}?</h2>
              </div>
              <button
                type="button"
                className="ord-modal-close"
                onClick={() => {
                  setCancelTarget(null);
                  setCancelReason('');
                }}
              >
                <X size={18} />
              </button>
            </div>

            <div className="ord-cancel-body">
              <label>Quick Reason (Optional)</label>
              <div className="ord-reason-chips">
                {QUICK_CANCEL_REASONS.map((r) => (
                  <button
                    key={r}
                    type="button"
                    className={`ord-reason-chip ${
                      cancelReason === r ? 'active' : ''
                    }`}
                    onClick={() => setCancelReason(r)}
                  >
                    {r}
                  </button>
                ))}
              </div>
              <input
                type="text"
                className="ord-cancel-input"
                placeholder="Or type custom reason..."
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
              />
            </div>

            <div className="ord-modal-footer">
              <button
                type="button"
                className="ord-footer-close-btn"
                onClick={() => {
                  setCancelTarget(null);
                  setCancelReason('');
                }}
              >
                Keep Order
              </button>
              <button
                type="button"
                className="ord-footer-cancel-btn solid"
                onClick={handleConfirmCancel}
              >
                Confirm Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* New COD Customer Verification Confirmation */}
      <ConfirmModal
        isOpen={Boolean(codConfirmTarget)}
        title="Verify First-Time COD Customer"
        message={
          codConfirmTarget
            ? `${codConfirmTarget.customer?.name} (${formatPhoneDisplay(
                codConfirmTarget.customer?.phone
              )}) is a new COD customer for Rs. ${Number(
                codConfirmTarget.totalAmount || 0
              ).toLocaleString()}. Confirm and start processing?`
            : ''
        }
        confirmLabel="Yes, Process Order"
        cancelLabel="Not Yet"
        loading={updatingId === codConfirmTarget?._id}
        onCancel={() => setCodConfirmTarget(null)}
        onConfirm={handleConfirmNewCod}
      />

      {/* Block / Unblock Phone Confirmation */}
      <ConfirmModal
        isOpen={Boolean(blockTarget)}
        title={
          blockTarget?.isCustomerBlocked
            ? 'Unblock Phone Number'
            : 'Block Fake / Spam Number'
        }
        message={
          blockTarget?.isCustomerBlocked
            ? `Allow ${formatPhoneDisplay(
                blockTarget?.customer?.phone
              )} to place orders again?`
            : `Block ${formatPhoneDisplay(
                blockTarget?.customer?.phone
              )} from placing any future orders?`
        }
        confirmLabel={
          blockTarget?.isCustomerBlocked ? 'Unblock Number' : 'Block Number'
        }
        loading={updatingId === blockTarget?._id}
        onCancel={() => setBlockTarget(null)}
        onConfirm={handleConfirmToggleBlock}
      />

      {/* Delete Order Confirmation */}
      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        title="Permanently Delete Order?"
        message={
          deleteTarget
            ? `Delete #${deleteTarget.orderCode} (Rs. ${Number(
                deleteTarget.totalAmount || 0
              ).toLocaleString()})? Its amount will be subtracted from Dashboard totals and the customer's completed order count will be adjusted.`
            : ''
        }
        confirmLabel="Yes, Delete Order"
        loading={updatingId === deleteTarget?._id}
        onCancel={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDeleteOrder}
      />

      {/* Fullscreen Payment Proof Lightbox */}
      {proofLightboxUrl && (
        <div
          className="ord-lightbox"
          onClick={() => setProofLightboxUrl('')}
        >
          <button
            type="button"
            className="ord-lightbox-close"
            onClick={() => setProofLightboxUrl('')}
          >
            <X size={22} />
          </button>
          <img src={proofLightboxUrl} alt="Payment proof full view" />
        </div>
      )}

      <Toast toast={toast} onClose={clearToast} />
    </div>
  );
}
