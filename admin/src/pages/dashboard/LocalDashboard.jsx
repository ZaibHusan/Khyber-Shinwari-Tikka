import { useEffect, useMemo, useState } from 'react';
import { useSelector } from 'react-redux';
import QRCode from 'qrcode';
import {
  Plus,
  Minus,
  Trash2,
  Printer,
  ChefHat,
  Receipt,
  QrCode,
  Search,
  CheckCircle2,
  UtensilsCrossed,
  ShoppingBag,
  X,
  Download,
  Sparkles,
  ExternalLink,
  ListOrdered,
  LayoutGrid,
  Ban,
  ChevronDown,
  ChevronUp,
  RefreshCw,
  MessageCircle,
} from 'lucide-react';
import ConfirmModal from '../../components/ConfirmModal/ConfirmModal';
import { formatOrderTime, buildAdminWhatsAppOrderUrl } from '../../utils/orderHelpers';
import { playSoundEvent } from '../../utils/soundSystem';
import { computeTaxPreview } from '../../utils/taxHelper';

const ACCOUNT_TITLES = {
  easypaisa: 'Easypaisa',
  jazzcash: 'JazzCash',
  bank: 'Bank Transfer',
};

const ORDERS_PER_PAGE = 25;

function OptionPickerModal({ item, onClose, onConfirm }) {
  const [selectedVariantId, setSelectedVariantId] = useState(
    () => item?.variants?.[0]?._id || ''
  );
  const [qty, setQty] = useState(1);

  if (!item) return null;

  const activeVariant =
    item.variants.find((v) => v._id === selectedVariantId) || item.variants[0];

  const unitPrice = Number(activeVariant?.price || 0);

  return (
    <div className="dash-modal-backdrop" onClick={onClose}>
      <div
        className="dash-modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Select size for ${item.title}`}
      >
        <div className="dash-modal-head">
          <div>
            <h3>{item.title}</h3>
            <small>Select portion / size</small>
          </div>
          <button type="button" className="dash-modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="dash-modal-body">
          {item.variants.length > 0 && (
            <div className="dash-opt-group">
              <label>Portion / Size</label>
              <div className="dash-opt-pills">
                {item.variants.map((v) => (
                  <button
                    key={v._id || v.name}
                    type="button"
                    className={`dash-opt-pill ${
                      activeVariant?._id === v._id ? 'active' : ''
                    }`}
                    onClick={() => {
                      playSoundEvent('localQtyChange');
                      setSelectedVariantId(v._id);
                    }}
                  >
                    <span>{v.name}</span>
                    <strong>Rs. {Number(v.price || 0).toLocaleString()}</strong>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="dash-modal-foot">
          <div className="dash-qty-stepper">
            <button
              type="button"
              onClick={() => {
                playSoundEvent('localQtyChange', { isRemove: true });
                setQty((q) => Math.max(1, q - 1));
              }}
            >
              <Minus size={14} />
            </button>
            <span>{qty}</span>
            <button
              type="button"
              onClick={() => {
                playSoundEvent('localQtyChange');
                setQty((q) => q + 1);
              }}
            >
              <Plus size={14} />
            </button>
          </div>
          <button
            type="button"
            className="dash-modal-confirm"
            onClick={() => {
              onConfirm({
                itemType: item.itemType,
                itemId: item.id,
                variantId: item.itemType === 'deal' ? undefined : activeVariant?._id,
                variantName: activeVariant?.name || '',
                spiceLevel: '',
                extras: [],
                title: item.title,
                unitPrice,
                qty,
              });
              onClose();
            }}
          >
            Add · Rs. {(unitPrice * qty).toLocaleString()}
          </button>
        </div>
      </div>
    </div>
  );
}

function TableQrModal({
  table,
  url,
  onClose,
}) {
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    if (!table || !url) return;
    let active = true;
    QRCode.toDataURL(url, {
      margin: 2,
      width: 480,
      color: { dark: '#1D1A17', light: '#FFFFFF' },
    })
      .then((dataUrl) => {
        if (active) setQrDataUrl(dataUrl);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [table, url]);

  if (!table) return null;

  const handleDownloadPng = () => {
    if (!qrDataUrl) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 720;
      canvas.height = 900;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      ctx.strokeStyle = '#E4DCD2';
      ctx.lineWidth = 6;
      ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

      ctx.fillStyle = '#1D1A17';
      ctx.font = '800 22px system-ui, -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(
        'RAEES KHAN KHYBER SHINWARI TIKKA',
        canvas.width / 2,
        86,
        canvas.width - 80
      );

      const pillW = 280;
      const pillH = 54;
      const pillX = (canvas.width - pillW) / 2;
      const pillY = 112;
      ctx.fillStyle = '#C83D2D';
      ctx.beginPath();
      ctx.roundRect(pillX, pillY, pillW, pillH, 27);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 26px system-ui, -apple-system, sans-serif';
      ctx.fillText(table.name, canvas.width / 2, pillY + 36);

      const qrSize = 460;
      const qrX = (canvas.width - qrSize) / 2;
      const qrY = 205;
      ctx.strokeStyle = '#1D1A17';
      ctx.lineWidth = 4;
      ctx.strokeRect(qrX - 18, qrY - 18, qrSize + 36, qrSize + 36);
      ctx.drawImage(img, qrX, qrY, qrSize, qrSize);

      ctx.fillStyle = '#3E3833';
      ctx.font = '700 24px system-ui, -apple-system, sans-serif';
      ctx.fillText('Scan to View Menu & Order', canvas.width / 2, 745);

      ctx.fillStyle = '#7A7269';
      ctx.font = '500 18px system-ui, -apple-system, sans-serif';
      ctx.fillText('Point your phone camera at this QR code', canvas.width / 2, 785);

      const safeName = String(table.name || 'Table').replace(/[^a-z0-9_-]+/gi, '-');
      const link = document.createElement('a');
      link.download = `KST-${safeName}-QR.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };
    img.src = qrDataUrl;
  };

  return (
    <div className="dash-modal-backdrop" onClick={onClose}>
      <div
        className="dash-modal-card dash-qr-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`QR Code for ${table.name}`}
      >
        <div className="dash-modal-head">
          <div>
            <h3>{table.name} · Table QR</h3>
          </div>
          <button type="button" className="dash-modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="dash-qr-preview-body">
          <div className="dash-qr-stand-card">
            <div className="dash-qr-stand-top">
              <span className="dash-qr-brand">RAEES KHAN KHYBER SHINWARI TIKKA</span>
              <strong className="dash-qr-table-pill">{table.name}</strong>
            </div>
            <div className="dash-qr-frame">
              {qrDataUrl && <img src={qrDataUrl} alt={`QR code for ${table.name}`} />}
            </div>
            <span className="dash-qr-scan-hint">
              Scan to View Menu &amp; Order
            </span>
          </div>
        </div>

        <div className="dash-modal-foot dash-qr-simple-foot">
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="dash-btn-soft"
          >
            <ExternalLink size={15} /> Open Page
          </a>
          <button
            type="button"
            className="dash-modal-confirm"
            onClick={handleDownloadPng}
            disabled={!qrDataUrl}
          >
            <Download size={15} /> Download PNG
          </button>
        </div>
      </div>
    </div>
  );
}

function SettleOrderModal({ order, paymentAccounts, kpraConfig, settling, onClose, onConfirm }) {
  const [payMode, setPayMode] = useState(() => {
    const choice = order?.qrPaymentChoice?.method;
    if (choice === 'cash') return 'local';
    if (choice === 'card' || choice === 'online') return 'online';
    return order?.billQrType === 'card' || order?.paymentMethod === 'card' ? 'online' : 'local';
  });
  const [onlineBank, setOnlineBank] = useState(() => {
    const choice = order?.qrPaymentChoice?.method;
    if (choice === 'card') return 'card';
    if (choice === 'online' && order?.qrPaymentChoice?.accountType) {
      return order.qrPaymentChoice.accountType;
    }
    return order?.billQrType && order.billQrType !== '' ? order.billQrType : 'easypaisa';
  });

  if (!order) return null;

  const configuredOnlineTypes = Array.from(
    new Set(paymentAccounts.map((a) => a.type).filter(Boolean))
  );
  const onlinePills = [
    ...(configuredOnlineTypes.length > 0
      ? configuredOnlineTypes.map((type) => ({
          id: type,
          label: ACCOUNT_TITLES[type] || type,
        }))
      : [
          { id: 'easypaisa', label: 'Easypaisa' },
          { id: 'jazzcash', label: 'JazzCash' },
          { id: 'bank', label: 'Bank' },
        ]),
    { id: 'card', label: 'Card (POS)' },
  ];

  const defaultOnlineChoice =
    order?.billQrType && onlinePills.some((p) => p.id === order.billQrType)
      ? order.billQrType
      : onlinePills[0]?.id || 'card';
  const effectiveOnlineChoice = onlinePills.some((p) => p.id === onlineBank)
    ? onlineBank
    : defaultOnlineChoice;

  const matchingAccounts = paymentAccounts.filter((a) => a.type === effectiveOnlineChoice);
  const selectedMethod = payMode === 'local' ? 'cod' : effectiveOnlineChoice;
  const settleTax = computeTaxPreview({
    subtotal: Number(order.subtotal || 0),
    discount: Number(order.discount || 0),
    deliveryFee: Number(order.deliveryFee || 0),
    paymentMethod: selectedMethod,
    orderChannel: order.orderChannel || 'local',
    kpraConfig,
  });

  return (
    <div className="dash-modal-backdrop" onClick={onClose}>
      <div
        className="dash-modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Collect payment for ${order.orderCode}`}
      >
        <div className="dash-modal-head">
          <div>
            <h3>
              Collect Payment · #{order.orderCode} (
              {order.orderType === 'dine_in' && order.tableNumber
                ? order.tableNumber
                : order.customer?.name || 'Walk-In'}
              )
            </h3>
            <small>Select Local (Cash) or Online / Card, then confirm</small>
          </div>
          <button type="button" className="dash-modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="dash-modal-body">
          <div className="dash-settle-total-banner">
            <span>
              Total Bill
              {settleTax.taxAmount > 0 && (
                <small style={{ display: 'block', fontWeight: 600, fontSize: 11.5 }}>
                  Includes KPRA Tax ({settleTax.taxRate}%
                  {settleTax.taxMode === 'inclusive' ? ' incl.' : ''}): Rs.{' '}
                  {settleTax.taxAmount.toLocaleString()}
                </small>
              )}
            </span>
            <strong>
              Rs.{' '}
              {(settleTax.taxAmount > 0
                ? settleTax.totalAmount
                : Number(order.totalAmount || 0)
              ).toLocaleString()}
            </strong>
          </div>

          {order.qrPaymentChoice?.method && (
            <div className="dash-qr-proof-box">
              <div className="dash-qr-proof-head">
                <span>
                  Guest Selected:{' '}
                  <strong style={{ textTransform: 'capitalize' }}>
                    {order.qrPaymentChoice.method}
                    {order.qrPaymentChoice.accountLabel
                      ? ` (${order.qrPaymentChoice.accountLabel})`
                      : ''}
                  </strong>
                </span>
                {order.qrPaymentChoice.transactionId && (
                  <code>TID: {order.qrPaymentChoice.transactionId}</code>
                )}
              </div>
              {order.qrPaymentChoice.proofUrl && (
                <a
                  href={order.qrPaymentChoice.proofUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="dash-qr-proof-thumb-link"
                >
                  <img
                    src={order.qrPaymentChoice.proofUrl}
                    alt="Payment proof"
                    className="dash-qr-proof-thumb"
                  />
                  <span>View Full Payment Screenshot</span>
                </a>
              )}
            </div>
          )}

          <div className="dash-opt-group">
            <label>Payment Type</label>
            <div className="dash-ticket-type-row">
              <button
                type="button"
                className={`dash-ticket-type-btn ${payMode === 'local' ? 'active' : ''}`}
                onClick={() => setPayMode('local')}
              >
                <span>Local (Cash)</span>
              </button>
              <button
                type="button"
                className={`dash-ticket-type-btn ${payMode === 'online' ? 'active' : ''}`}
                onClick={() => setPayMode('online')}
              >
                <span>Online</span>
              </button>
            </div>
          </div>

          {payMode === 'online' && (
            <div className="dash-opt-group">
              <label>Select Online / Card Method</label>
              <div className="dash-pay-pills">
                {onlinePills.map((pm) => (
                  <button
                    key={pm.id}
                    type="button"
                    className={`dash-pay-pill ${effectiveOnlineChoice === pm.id ? 'active' : ''}`}
                    onClick={() => setOnlineBank(pm.id)}
                  >
                    {pm.label}
                  </button>
                ))}
              </div>
              {effectiveOnlineChoice === 'card' ? (
                <div className="dash-cash-info-box" style={{ marginTop: 8 }}>
                  <span>
                    <strong>Card Terminal (POS / EDC):</strong> Customer paid via Debit / Credit Card machine.
                  </span>
                </div>
              ) : (
                matchingAccounts.length > 0 && (
                  <div className="dash-cash-info-box" style={{ marginTop: 8 }}>
                    <span>
                      {matchingAccounts.map((acc) => (
                        <div key={acc._id || acc.accountNumber}>
                          <strong>{acc.bankName || ACCOUNT_TITLES[acc.type]}:</strong>{' '}
                          {acc.accountNumber} ({acc.accountTitle})
                        </div>
                      ))}
                    </span>
                  </div>
                )
              )}
            </div>
          )}
        </div>

        <div className="dash-modal-foot">
          <button type="button" className="dash-btn-soft" onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            disabled={settling}
            className="dash-modal-confirm"
            onClick={() =>
              onConfirm(order, {
                paymentMethod: selectedMethod,
                transactionId: '',
                printAfter: false,
              })
            }
          >
            <CheckCircle2 size={15} />
            {settling ? 'Saving...' : 'Confirm Payment & Free Table'}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function LocalDashboard({ dash }) {
  const settingsData = useSelector((state) => state.settings?.data);
  const adminWaNumber = settingsData?.whatsapp || settingsData?.phone || '03339585884';
  const {
    stats,
    paymentAccounts,
    qrPaymentAccounts,
    activeQrAccount,
    selectBillQrAccount,
    categories,
    tables,
    openOrdersByTable,
    localTab,
    setLocalTab,
    menuFilter,
    setMenuFilter,
    menuSearch,
    setMenuSearch,
    posMenuItems,
    optionTarget,
    setOptionTarget,
    appendTicketEntry,
    addCustomTicketItem,
    handleCatalogClick,
    orderType,
    setOrderType,
    tableNumber,
    setTableNumber,
    editingOrder,
    setEditingOrder,
    ticketItems,
    changeTicketQty,
    clearTicket,
    startNewTableOrder,
    startAddingToOrder,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    kitchenNote,
    setKitchenNote,
    discountInput,
    setDiscountInput,
    ticketSubtotal,
    numericDiscount,
    ticketTaxInfo,
    ticketTotal,
    submittingOrder,
    submitCounterOrder,
    savingTables,
    saveTablesList,
    settlingOrderId,
    settleTarget,
    setSettleTarget,
    settleOpenOrder,
    cancelLocalOrder,
    deleteLocalOrder,
    retryLocalKpra,
    qrModalTable,
    setQrModalTable,
    buildTableUrl,
    pendingTableRequests,
    pendingRequestsByTable,
    reviewRequestTarget,
    resolvingRequestId,
    loadTableRequestIntoPos,
    cancelReviewRequest,
    rejectTableRequest,
    printKitchenSlip,
    printCustomerBill,
    showToast,
  } = dash;

  const [newTableName, setNewTableName] = useState('');
  const [newTableSeats, setNewTableSeats] = useState('4');
  const [showAddTable, setShowAddTable] = useState(false);
  const [showMoreDetails, setShowMoreDetails] = useState(false);
  const [showCustomForm, setShowCustomForm] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customPrice, setCustomPrice] = useState('');
  const [customQty, setCustomQty] = useState('1');
  const [cancelConfirmTarget, setCancelConfirmTarget] = useState(null);
  const [deleteConfirmTarget, setDeleteConfirmTarget] = useState(null);
  const [mobilePosPane, setMobilePosPane] = useState('dishes');

  const ticketQtyCount = useMemo(
    () => (ticketItems || []).reduce((sum, it) => sum + Number(it.qty || 1), 0),
    [ticketItems]
  );

  useEffect(() => {
    if (reviewRequestTarget) {
      const t = setTimeout(() => setMobilePosPane('ticket'), 0);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [reviewRequestTarget]);

  // Local Orders scalable filters (for 20-100+ orders/day)
  const [orderListFilter, setOrderListFilter] = useState('open'); // 'open' | 'today' | 'all'
  const [orderSearch, setOrderSearch] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(ORDERS_PER_PAGE);

  const openLocalOrders = stats?.openLocalOrders || [];
  const recentLocalOrders = useMemo(
    () => stats?.recentLocalOrders || [],
    [stats]
  );

  const freeTablesCount = useMemo(
    () =>
      tables.filter((t) => !openOrdersByTable.get(t.name.trim().toLowerCase())).length,
    [tables, openOrdersByTable]
  );
  const busyTablesCount = Math.max(0, tables.length - freeTablesCount);

  const filteredLocalOrders = useMemo(() => {
    const q = orderSearch.trim().toLowerCase();
    const nowDateStr = new Date().toDateString();

    return recentLocalOrders.filter((order) => {
      const isClosed = order.status === 'delivered' || order.status === 'cancelled';
      if (orderListFilter === 'open' && isClosed) return false;
      if (orderListFilter === 'today') {
        if (!isClosed || new Date(order.createdAt).toDateString() !== nowDateStr) {
          return false;
        }
      }
      if (orderListFilter === 'all' && !isClosed) return false;

      if (q) {
        const matchCode = order.orderCode?.toLowerCase().includes(q);
        const matchTable = order.tableNumber?.toLowerCase().includes(q);
        const matchName = order.customer?.name?.toLowerCase().includes(q);
        const matchPhone = order.customer?.phone?.toLowerCase().includes(q);
        const matchTid = order.paymentProof?.transactionId?.toLowerCase().includes(q);
        return matchCode || matchTable || matchName || matchPhone || matchTid;
      }
      return true;
    });
  }, [recentLocalOrders, orderListFilter, orderSearch]);

  const handleAddTable = async (e) => {
    e.preventDefault();
    const clean = newTableName.trim();
    if (!clean) return;
    if (tables.some((t) => t.name.toLowerCase() === clean.toLowerCase())) {
      showToast('A table with this name already exists.', 'error');
      return;
    }
    const next = [...tables, { name: clean, seats: Number(newTableSeats || 4), isActive: true }];
    await saveTablesList(next, `${clean} added!`);
    setNewTableName('');
    setNewTableSeats('4');
    setShowAddTable(false);
  };

  const handleQuickSetupTables = async () => {
    const defaults = [1, 2, 3, 4, 5, 6].map((num) => ({
      name: `Table ${num}`,
      seats: 4,
      isActive: true,
    }));
    await saveTablesList(defaults, 'Added Tables 1 to 6!');
  };

  const handleRemoveTable = async (t) => {
    const occupied = openOrdersByTable.get(t.name.trim().toLowerCase());
    if (occupied) {
      showToast(`Settle #${occupied.orderCode} before removing ${t.name}.`, 'error');
      return;
    }
    const next = tables.filter((row) => row.name !== t.name);
    await saveTablesList(next, `${t.name} removed.`);
  };

  const handleAddCustomSubmit = (e) => {
    e.preventDefault();
    const ok = addCustomTicketItem({
      name: customName,
      price: customPrice,
      qty: customQty,
    });
    if (ok) {
      setCustomName('');
      setCustomPrice('');
      setCustomQty('1');
      setShowCustomForm(false);
    }
  };

  return (
    <div className="dash-local-wrap">
      {/* Clean 3-Tab Navigation inside Local: Tables & QR | New Order | Local Orders */}
      <nav className="dash-local-tabs" aria-label="Local counter sections">
        <button
          type="button"
          className={`dash-local-tab ${localTab === 'tables' ? 'active' : ''}`}
          onClick={() => setLocalTab('tables')}
        >
          <LayoutGrid size={15} />
          <span>Tables &amp; QR</span>
          <em className="dash-tab-badge">
            {freeTablesCount} Free · {busyTablesCount} Busy
          </em>
          {pendingTableRequests.length > 0 && (
            <em className="dash-tab-badge is-crimson">
              {pendingTableRequests.length} Req
            </em>
          )}
        </button>

        <button
          type="button"
          className={`dash-local-tab ${localTab === 'pos' ? 'active' : ''}`}
          onClick={() => setLocalTab('pos')}
        >
          <UtensilsCrossed size={15} />
          <span>{editingOrder ? `Add Items (#${editingOrder.orderCode})` : 'New Order'}</span>
          {ticketItems.length > 0 && (
            <em className="dash-tab-badge is-crimson">
              {ticketItems.reduce((s, i) => s + i.qty, 0)}
            </em>
          )}
        </button>

        <button
          type="button"
          className={`dash-local-tab ${localTab === 'orders' ? 'active' : ''}`}
          onClick={() => setLocalTab('orders')}
        >
          <ListOrdered size={15} />
          <span>Local Orders</span>
          {openLocalOrders.length > 0 && (
            <em className="dash-tab-badge is-crimson">{openLocalOrders.length} Open</em>
          )}
        </button>
      </nav>

      {/* ==================== TAB 1: TABLES & QR ==================== */}
      {localTab === 'tables' && (
        <section className="dash-card" aria-label="Hotel tables status and QR">
          <div className="dash-card-header">
            <div>
              <h2 className="dash-card-title">Dining Tables &amp; QR Ordering</h2>
              <p className="dash-card-sub">
                Green = Free table · Red = Busy table with live running bill
              </p>
            </div>
            <div className="dash-table-head-actions">
              <a
                href={buildTableUrl('').replace(/\/t\/?$/, '')}
                target="_blank"
                rel="noreferrer"
                className="dash-btn-soft"
                style={{ textDecoration: 'none' }}
              >
                <QrCode size={14} /> Public Tables Page
              </a>
              {tables.length === 0 && (
                <button
                  type="button"
                  disabled={savingTables}
                  className="dash-btn-soft"
                  onClick={handleQuickSetupTables}
                >
                  <Sparkles size={14} /> Quick Add Tables 1-6
                </button>
              )}
              <button
                type="button"
                className="dash-btn-primary-sm"
                onClick={() => setShowAddTable((prev) => !prev)}
              >
                <Plus size={14} /> Add Table
              </button>
            </div>
          </div>

          {showAddTable && (
            <form className="dash-add-table-form" onSubmit={handleAddTable}>
              <input
                type="text"
                className="dash-input"
                value={newTableName}
                onChange={(e) => setNewTableName(e.target.value)}
                placeholder="Table name (e.g. Table 7 or Family Cabin 1)"
                required
              />
              <input
                type="number"
                min="1"
                max="30"
                className="dash-input seats"
                value={newTableSeats}
                onChange={(e) => setNewTableSeats(e.target.value)}
                placeholder="Seats"
              />
              <button type="submit" disabled={savingTables} className="dash-btn-primary-sm">
                {savingTables ? 'Saving...' : 'Save Table'}
              </button>
            </form>
          )}

          {tables.length === 0 ? (
            <div className="dash-empty-box">
              No tables configured yet. Click <strong>Quick Add Tables 1-6</strong> to set up your
              dining area &amp; printable table QR codes.
            </div>
          ) : (
            <div className="dash-tables-grid">
              {tables.map((t) => {
                const activeOrder = openOrdersByTable.get(t.name.trim().toLowerCase());
                const isBusy = Boolean(activeOrder);
                const tableReqs = pendingRequestsByTable.get(String(t._id)) || [];
                const hasRequests = tableReqs.length > 0;
                return (
                  <div
                    key={t._id || t.name}
                    className={`dash-table-tile ${isBusy ? 'occupied' : 'free'} ${
                      hasRequests ? 'has-request' : ''
                    }`}
                  >
                    <div className="dash-table-tile-top">
                      <div>
                        <strong>{t.name}</strong>
                        <small>{t.seats || 4} seats</small>
                      </div>
                      <div className="dash-table-top-badges">
                        <span
                          className="dash-table-code-pill"
                          title="4-digit Table Code (auto-updates when table closes)"
                        >
                          Code: <b>{t.visitCode || '----'}</b>
                        </span>
                        <span className={`dash-table-state ${isBusy ? 'occupied' : 'free'}`}>
                          {isBusy ? 'BUSY' : 'FREE'}
                        </span>
                      </div>
                    </div>

                    {hasRequests && (
                      <button
                        type="button"
                        className="dash-table-req-alert"
                        onClick={() => loadTableRequestIntoPos(tableReqs[0])}
                      >
                        <span>New items requested ({tableReqs.length})</span>
                        <b>Review →</b>
                      </button>
                    )}

                    {isBusy ? (
                      <div className="dash-table-active-info">
                        <div>
                          <span>#{activeOrder.orderCode}</span>
                          <small>
                            {(activeOrder.items || []).reduce((s, i) => s + i.qty, 0)} items ·{' '}
                            {formatOrderTime(activeOrder.createdAt)}
                          </small>
                        </div>
                        <strong>
                          Rs. {Number(activeOrder.totalAmount || 0).toLocaleString()}
                        </strong>
                      </div>
                    ) : (
                      <div className="dash-table-free-note">
                        <strong>Table is Free</strong>
                        <small>Code {t.visitCode || '----'} ready for guest</small>
                      </div>
                    )}

                    <div className="dash-table-tile-actions">
                      {isBusy ? (
                        <>
                          <button
                            type="button"
                            className="dash-tile-btn"
                            onClick={() => startAddingToOrder(activeOrder)}
                          >
                            <Plus size={13} /> Add
                          </button>
                          <button
                            type="button"
                            className="dash-tile-btn"
                            onClick={() => printCustomerBill(activeOrder)}
                            title="Print Bill with QR & Bank details"
                          >
                            <Printer size={13} /> Bill
                          </button>
                          <button
                            type="button"
                            className="dash-tile-btn primary"
                            onClick={() => setSettleTarget(activeOrder)}
                          >
                            <Receipt size={13} /> Pay
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="dash-tile-btn"
                            onClick={() => startNewTableOrder(t.name)}
                          >
                            <Plus size={13} /> New Order
                          </button>
                          <button
                            type="button"
                            className="dash-tile-btn"
                            onClick={() => setQrModalTable(t)}
                          >
                            <QrCode size={13} /> QR
                          </button>
                          <button
                            type="button"
                            className="dash-tile-btn danger"
                            onClick={() => handleRemoveTable(t)}
                            title="Delete table"
                          >
                            <Trash2 size={13} />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ==================== TAB 2: NEW ORDER (COUNTER POS) ==================== */}
      {localTab === 'pos' && (
        <>
          <div className="dash-mobile-pos-switch" role="tablist" aria-label="Mobile POS view">
            <button
              type="button"
              className={`dash-mobile-pos-tab ${mobilePosPane === 'dishes' ? 'active' : ''}`}
              onClick={() => setMobilePosPane('dishes')}
            >
              <UtensilsCrossed size={14} />
              <span>Select Dishes</span>
            </button>
            <button
              type="button"
              className={`dash-mobile-pos-tab ${mobilePosPane === 'ticket' ? 'active' : ''}`}
              onClick={() => setMobilePosPane('ticket')}
            >
              <ShoppingBag size={14} />
              <span>Ticket &amp; Confirm</span>
              {ticketQtyCount > 0 && <em>{ticketQtyCount}</em>}
            </button>
          </div>

          <section className="dash-pos-grid" aria-label="Counter POS order creator">
            {/* Left: Menu Browser */}
            <div
              className={`dash-card dash-pos-catalog ${
                mobilePosPane === 'ticket' ? 'is-mobile-hidden' : ''
              }`}
            >
            <div className="dash-pos-top-controls">
              <div className="dash-pos-title-row">
                <div>
                  <h2 className="dash-card-title">Select Dishes</h2>
                  <p className="dash-card-sub">Tap dishes to add to the bill</p>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                  <div className="dash-search-box">
                    <Search size={15} />
                    <input
                      type="text"
                      value={menuSearch}
                      onChange={(e) => setMenuSearch(e.target.value)}
                      placeholder="Search dish, karahi, drink..."
                    />
                  </div>
                  <button
                    type="button"
                    className="dash-btn-soft"
                    onClick={() => setShowCustomForm((v) => !v)}
                  >
                    <Plus size={14} /> Custom Item
                  </button>
                </div>
              </div>

              {showCustomForm && (
                <form className="dash-add-table-form" onSubmit={handleAddCustomSubmit} style={{ marginTop: 8 }}>
                  <input
                    type="text"
                    className="dash-input"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    placeholder="Custom item / extra charge name"
                    required
                  />
                  <input
                    type="number"
                    min="0"
                    className="dash-input seats"
                    value={customPrice}
                    onChange={(e) => setCustomPrice(e.target.value)}
                    placeholder="Price Rs."
                    required
                  />
                  <input
                    type="number"
                    min="1"
                    className="dash-input seats"
                    value={customQty}
                    onChange={(e) => setCustomQty(e.target.value)}
                    placeholder="Qty"
                  />
                  <button type="submit" className="dash-btn-primary-sm">
                    Add
                  </button>
                </form>
              )}

              <div className="dash-cat-pills">
                <button
                  type="button"
                  className={`dash-cat-pill ${menuFilter === 'all' ? 'active' : ''}`}
                  onClick={() => setMenuFilter('all')}
                >
                  All
                </button>
                <button
                  type="button"
                  className={`dash-cat-pill ${menuFilter === 'deals' ? 'active' : ''}`}
                  onClick={() => setMenuFilter('deals')}
                >
                  Deals
                </button>
                <button
                  type="button"
                  className={`dash-cat-pill ${menuFilter === 'drinks' ? 'active' : ''}`}
                  onClick={() => setMenuFilter('drinks')}
                >
                  Drinks
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat._id}
                    type="button"
                    className={`dash-cat-pill ${menuFilter === cat._id ? 'active' : ''}`}
                    onClick={() => setMenuFilter(cat._id)}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="dash-pos-items-grid">
              {posMenuItems.length === 0 ? (
                <div className="dash-empty-box">No menu items match your search.</div>
              ) : (
                posMenuItems.map((item) => (
                  <button
                    key={`${item.itemType}-${item.id}`}
                    type="button"
                    className="dash-pos-item-card"
                    onClick={() => handleCatalogClick(item)}
                  >
                    {item.image ? (
                      <img src={item.image} alt={item.title} className="dash-pos-item-img" />
                    ) : (
                      <div className="dash-pos-item-img placeholder">
                        <UtensilsCrossed size={20} />
                      </div>
                    )}
                    <div className="dash-pos-item-meta">
                      <strong>{item.title}</strong>
                      <span>
                        {item.variants.length > 1 ? 'From ' : ''}Rs.{' '}
                        {Number(item.price || 0).toLocaleString()}
                      </span>
                    </div>
                    <span className="dash-pos-add-badge">
                      <Plus size={14} strokeWidth={2.8} />
                    </span>
                  </button>
                ))
              )}
            </div>
          </div>

          {/* Right: Active Ticket / Bill */}
          <div
            className={`dash-card dash-pos-ticket ${
              mobilePosPane === 'dishes' ? 'is-mobile-hidden' : ''
            }`}
          >
            <button
              type="button"
              className="dash-mobile-back-dishes"
              onClick={() => setMobilePosPane('dishes')}
            >
              <Plus size={14} /> Add More Dishes from Menu
            </button>
            {reviewRequestTarget ? (
              <div className="dash-qr-review-banner">
                <div>
                  <strong>
                    QR Table Request · {reviewRequestTarget.tableName}
                  </strong>
                  <small>
                    {editingOrder
                      ? `Will add to running Order #${editingOrder.orderCode}`
                      : 'Add/edit items below, then Confirm & Print Kitchen'}
                  </small>
                </div>
                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="dash-cancel-edit-btn"
                    disabled={Boolean(resolvingRequestId)}
                    onClick={() => rejectTableRequest(reviewRequestTarget)}
                  >
                    Reject
                  </button>
                  <button
                    type="button"
                    className="dash-cancel-edit-btn"
                    onClick={cancelReviewRequest}
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : editingOrder ? (
              <div className="dash-editing-banner">
                <div>
                  <strong>
                    Adding to #{editingOrder.orderCode} (
                    {editingOrder.tableNumber || editingOrder.customer?.name})
                  </strong>
                  <small>
                    Current running bill: Rs.{' '}
                    {Number(editingOrder.totalAmount || 0).toLocaleString()}
                  </small>
                </div>
                <button
                  type="button"
                  className="dash-cancel-edit-btn"
                  onClick={() => setEditingOrder(null)}
                >
                  Cancel
                </button>
              </div>
            ) : (
              <>
                <div className="dash-ticket-type-row">
                  <button
                    type="button"
                    className={`dash-ticket-type-btn ${orderType === 'dine_in' ? 'active' : ''}`}
                    onClick={() => setOrderType('dine_in')}
                  >
                    <UtensilsCrossed size={15} />
                    <span>Dine-In (Table)</span>
                  </button>
                  <button
                    type="button"
                    className={`dash-ticket-type-btn ${orderType === 'takeaway' ? 'active' : ''}`}
                    onClick={() => setOrderType('takeaway')}
                  >
                    <ShoppingBag size={15} />
                    <span>Walk-In Takeaway</span>
                  </button>
                </div>

                {orderType === 'dine_in' && (
                  <div className="dash-ticket-table-pick">
                    {tables.length > 0 && (
                      <div className="dash-mini-table-pills">
                        {tables.map((t) => {
                          const occupied = openOrdersByTable.get(t.name.trim().toLowerCase());
                          return (
                            <button
                              key={t._id || t.name}
                              type="button"
                              disabled={Boolean(occupied)}
                              className={`dash-mini-table-pill ${
                                tableNumber === t.name ? 'active' : ''
                              } ${occupied ? 'occupied' : 'free'}`}
                              onClick={() => !occupied && setTableNumber(t.name)}
                              title={occupied ? `${t.name} is busy (#${occupied.orderCode})` : `Select ${t.name}`}
                            >
                              {t.name} · {occupied ? 'Busy' : 'Free'}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    {tables.length === 0 && (
                      <input
                        type="text"
                        className="dash-input"
                        value={tableNumber}
                        onChange={(e) => setTableNumber(e.target.value)}
                        placeholder="Table name/number (e.g. Table 1)"
                      />
                    )}
                  </div>
                )}
              </>
            )}

            {/* Ticket Line Items */}
            <div className="dash-ticket-items">
              {ticketItems.length === 0 ? (
                <div className="dash-ticket-empty">
                  <UtensilsCrossed size={26} strokeWidth={1.6} />
                  <p>No items in ticket</p>
                  <span>Tap dishes on the left to build the order</span>
                </div>
              ) : (
                ticketItems.map((item) => (
                  <div key={item.key} className="dash-ticket-row">
                    <div className="dash-ticket-row-info">
                      <strong>{item.title}</strong>
                      <small>
                        {[
                          item.variantName,
                          item.spiceLevel,
                          ...(item.extras || []).map((e) => `+${e}`),
                        ]
                          .filter(Boolean)
                          .join(' · ') || 'Standard'}
                      </small>
                      <span className="dash-ticket-row-price">
                        Rs. {(item.unitPrice * item.qty).toLocaleString()}
                      </span>
                    </div>

                    <div className="dash-ticket-stepper">
                      <button type="button" onClick={() => changeTicketQty(item.key, -1)}>
                        {item.qty === 1 ? <Trash2 size={13} /> : <Minus size={13} />}
                      </button>
                      <span>{item.qty}</span>
                      <button type="button" onClick={() => changeTicketQty(item.key, 1)}>
                        <Plus size={13} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>

            {!editingOrder && (
              <div className="dash-ticket-fields">
                <button
                  type="button"
                  className="dash-btn-soft"
                  style={{ width: '100%', justifyContent: 'space-between' }}
                  onClick={() => setShowMoreDetails((v) => !v)}
                >
                  <span>More Details (Optional Name, Phone, Note)</span>
                  {showMoreDetails ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>

                {showMoreDetails && (
                  <>
                    <div className="dash-field-2col">
                      <input
                        type="text"
                        className="dash-input"
                        value={customerName}
                        onChange={(e) => setCustomerName(e.target.value)}
                        placeholder="Guest name (optional)"
                      />
                      <input
                        type="tel"
                        className="dash-input"
                        value={customerPhone}
                        onChange={(e) => setCustomerPhone(e.target.value)}
                        placeholder="Phone 03xx (optional)"
                      />
                    </div>
                    <div className="dash-field-2col">
                      <input
                        type="text"
                        className="dash-input"
                        value={kitchenNote}
                        onChange={(e) => setKitchenNote(e.target.value)}
                        placeholder="Kitchen note (optional)"
                      />
                      <input
                        type="number"
                        min="0"
                        className="dash-input"
                        value={discountInput}
                        onChange={(e) => setDiscountInput(e.target.value)}
                        placeholder="Discount Rs. (0)"
                      />
                    </div>
                  </>
                )}

                <div className="dash-opt-group" style={{ marginTop: 4 }}>
                  <label style={{ fontSize: 11.5, color: '#6B6259' }}>
                    Receipt Payment QR
                  </label>
                  {qrPaymentAccounts.length > 0 ? (
                    <div className="dash-pay-pills">
                      {qrPaymentAccounts.map((acc) => {
                        const accKey = String(acc._id || `${acc.type}-${acc.accountNumber}`);
                        const isSelected =
                          activeQrAccount &&
                          String(activeQrAccount._id || activeQrAccount.accountNumber) ===
                            String(acc._id || acc.accountNumber);
                        const label = acc.bankName || ACCOUNT_TITLES[acc.type] || acc.type;
                        return (
                          <button
                            key={accKey}
                            type="button"
                            className={`dash-pay-pill ${isSelected ? 'active' : ''}`}
                            onClick={() => selectBillQrAccount(acc)}
                          >
                            {label}
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div style={{ fontSize: 12, color: '#8A8178', padding: '2px 0' }}>
                      None (No payment QR code saved in Settings)
                    </div>
                  )}
                </div>
              </div>
            )}

            {editingOrder && (
              <div className="dash-ticket-fields">
                <input
                  type="text"
                  className="dash-input"
                  value={kitchenNote}
                  onChange={(e) => setKitchenNote(e.target.value)}
                  placeholder="Note for extra items (optional)"
                />
              </div>
            )}

            <div className="dash-ticket-footer">
              {!editingOrder && ticketTaxInfo?.taxAmount > 0 && (
                <div
                  className="dash-ticket-total-line"
                  style={{ fontSize: 12.5, color: '#6B6259', marginBottom: 4 }}
                >
                  <span>
                    KPRA Tax ({ticketTaxInfo.taxRate}%
                    {ticketTaxInfo.taxMode === 'inclusive' ? ' incl.' : ''})
                  </span>
                  <span>Rs. {ticketTaxInfo.taxAmount.toLocaleString()}</span>
                </div>
              )}
              <div className="dash-ticket-total-line">
                <span>{editingOrder ? 'New Items Total' : 'Total Bill'}</span>
                <strong>Rs. {ticketTotal.toLocaleString()}</strong>
              </div>
              {numericDiscount > 0 && !editingOrder && (
                <small className="dash-discount-note">
                  Subtotal Rs. {ticketSubtotal.toLocaleString()} · Discount -Rs.{' '}
                  {numericDiscount.toLocaleString()}
                </small>
              )}

              <div className="dash-ticket-actions">
                {reviewRequestTarget ? (
                  <>
                    <button
                      type="button"
                      disabled={submittingOrder || ticketItems.length === 0}
                      className="dash-btn-dark"
                      onClick={() => submitCounterOrder({ printAction: 'none' })}
                    >
                      <span>
                        {submittingOrder
                          ? 'Confirming...'
                          : editingOrder
                            ? `Confirm & Add to #${editingOrder.orderCode}`
                            : 'Confirm Order'}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={submittingOrder || ticketItems.length === 0}
                      className="dash-btn-primary"
                      onClick={() => submitCounterOrder({ printAction: 'kot' })}
                    >
                      <ChefHat size={16} />
                      <span>
                        {submittingOrder ? 'Confirming...' : 'Confirm & Print Kitchen'}
                      </span>
                    </button>
                  </>
                ) : editingOrder ? (
                  <>
                    <button
                      type="button"
                      disabled={submittingOrder || ticketItems.length === 0}
                      className="dash-btn-dark"
                      onClick={() => submitCounterOrder({ printAction: 'none' })}
                    >
                      <span>
                        {submittingOrder ? 'Saving...' : `Save to #${editingOrder.orderCode}`}
                      </span>
                    </button>
                    <button
                      type="button"
                      disabled={submittingOrder || ticketItems.length === 0}
                      className="dash-btn-primary"
                      onClick={() => submitCounterOrder({ printAction: 'kot' })}
                    >
                      <ChefHat size={16} />
                      <span>{submittingOrder ? 'Saving...' : 'Save & Print Kitchen'}</span>
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={submittingOrder || ticketItems.length === 0}
                      className="dash-btn-dark"
                      onClick={() => submitCounterOrder({ printAction: 'none' })}
                    >
                      <span>{submittingOrder ? 'Saving...' : 'Place Order'}</span>
                    </button>
                    <button
                      type="button"
                      disabled={submittingOrder || ticketItems.length === 0}
                      className="dash-btn-primary"
                      onClick={() => submitCounterOrder({ printAction: 'kot' })}
                    >
                      <ChefHat size={16} />
                      <span>{submittingOrder ? 'Saving...' : 'Place & Print Kitchen'}</span>
                    </button>
                  </>
                )}
              </div>

              {ticketItems.length > 0 && (
                <button type="button" className="dash-clear-ticket" onClick={clearTicket}>
                  Clear ticket
                </button>
              )}
            </div>
          </div>
          </section>

          {mobilePosPane === 'dishes' && (
            <div className="dash-mobile-pos-dock">
              <div className="dash-mobile-pos-dock-info">
                <strong>
                  {editingOrder
                    ? `Add to #${editingOrder.orderCode}`
                    : orderType === 'dine_in'
                      ? tableNumber || 'Select Table'
                      : 'Walk-In'}
                </strong>
                <span>
                  {ticketQtyCount} item{ticketQtyCount === 1 ? '' : 's'} · Rs.{' '}
                  {Number(ticketTotal || 0).toLocaleString()}
                </span>
              </div>
              <button
                type="button"
                className="dash-mobile-pos-dock-btn"
                onClick={() => setMobilePosPane('ticket')}
              >
                <ShoppingBag size={14} />
                <span>{ticketQtyCount > 0 ? 'Review & Confirm' : 'Open Ticket'}</span>
              </button>
            </div>
          )}
        </>
      )}

      {/* ==================== TAB 3: LOCAL ORDERS (SCALABLE TO 100+/DAY) ==================== */}
      {localTab === 'orders' && (
        <section className="dash-card" aria-label="Local counter orders list">
          <div className="dash-card-header">
            <div>
              <h2 className="dash-card-title">Local Orders &amp; Running Bills</h2>
              <p className="dash-card-sub">
                Manage active dine-in tables &amp; walk-in orders
              </p>
            </div>
            <button
              type="button"
              className="dash-btn-primary-sm"
              onClick={() => setLocalTab('pos')}
            >
              <Plus size={14} /> New Order
            </button>
          </div>

          <div className="dash-orders-filter-row">
            <div className="dash-cat-pills">
              {[
                { key: 'open', label: `Open / Active (${openLocalOrders.length})` },
                { key: 'today', label: 'Today Completed' },
                { key: 'all', label: 'All Completed' },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  className={`dash-cat-pill ${orderListFilter === f.key ? 'active' : ''}`}
                  onClick={() => {
                    setOrderListFilter(f.key);
                    setVisibleLimit(ORDERS_PER_PAGE);
                  }}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="dash-search-box">
              <Search size={15} />
              <input
                type="text"
                value={orderSearch}
                onChange={(e) => setOrderSearch(e.target.value)}
                placeholder="Search #KST, Table, or Guest..."
              />
            </div>
          </div>

          {filteredLocalOrders.length === 0 ? (
            <div className="dash-empty-box">No matching local orders found.</div>
          ) : (
            <>
              <div className="dash-local-orders-grid">
                {filteredLocalOrders.slice(0, visibleLimit).map((order) => {
                  const isDone =
                    order.status === 'delivered' || order.status === 'cancelled';
                  const totalQty = (order.items || []).reduce((s, i) => s + Number(i.qty || 0), 0);
                  const matchedQrAcc =
                    (order.billQrAccountId &&
                      qrPaymentAccounts.find(
                        (a) => String(a._id) === String(order.billQrAccountId)
                      )) ||
                    (order.billQrType &&
                      qrPaymentAccounts.find((a) => a.type === order.billQrType)) ||
                    null;
                  const qrLabel = matchedQrAcc
                    ? matchedQrAcc.bankName || ACCOUNT_TITLES[matchedQrAcc.type] || matchedQrAcc.type
                    : '';
                  const payLabel =
                    order.paymentStatus === 'paid'
                      ? `Paid · ${
                          order.paymentMethod === 'cod'
                            ? 'Cash'
                            : order.paymentMethod === 'card'
                              ? 'Card'
                              : order.paymentMethod === 'jazzcash'
                                ? 'JazzCash'
                                : order.paymentMethod === 'bank'
                                  ? 'Bank'
                                  : 'Easypaisa'
                        }`
                      : qrLabel
                        ? `Unpaid · QR: ${qrLabel}`
                        : 'Unpaid';
                  const hasGuestInfo =
                    (order.customer?.name &&
                      order.customer.name !== order.tableNumber &&
                      order.customer.name !== 'Walk-In Guest') ||
                    order.customer?.phone ||
                    order.customer?.notes;

                  return (
                    <article
                      key={order._id}
                      className={`dash-local-order-card ${!isDone ? 'is-active-order' : ''}`}
                    >
                      <div className="dash-local-order-head">
                        <div>
                          <div className="dash-local-order-badges">
                            <span className="dash-local-order-table">
                              {order.orderType === 'dine_in' && order.tableNumber
                                ? order.tableNumber
                                : 'Walk-In Takeaway'}
                            </span>
                            <span
                              className={`dash-local-pay-pill ${
                                order.paymentStatus === 'paid' ? 'is-paid' : 'is-unpaid'
                              }`}
                            >
                              {payLabel}
                            </span>
                            {order.kpra?.syncStatus === 'synced' && (
                              <span className="dash-local-pay-pill is-paid">
                                KPRA: {order.kpra.invoiceNo}
                              </span>
                            )}
                            {(order.kpra?.syncStatus === 'failed' ||
                              order.kpra?.creditNoteStatus === 'failed') && (
                              <span className="dash-local-pay-pill is-unpaid">
                                KPRA Failed
                              </span>
                            )}
                          </div>
                          <div className="dash-local-order-code">
                            <strong>#{order.orderCode}</strong>
                            <small>
                              {totalQty} item(s) · {formatOrderTime(order.createdAt)}
                            </small>
                          </div>
                        </div>
                        <div className="dash-local-order-price">
                          <strong>Rs. {Number(order.totalAmount || 0).toLocaleString()}</strong>
                          {Number(order.taxAmount || 0) > 0 ? (
                            <small>
                              Tax ({order.taxRate || 0}%): Rs.{' '}
                              {Number(order.taxAmount).toLocaleString()}
                              {order.kpra?.transactionId ? ` · Tx ${order.kpra.transactionId}` : ''}
                            </small>
                          ) : order.status === 'delivered' ? (
                            <small>Tax Paid: External Software</small>
                          ) : null}
                          {Number(order.discount || 0) > 0 && (
                            <small>Disc: -Rs. {Number(order.discount).toLocaleString()}</small>
                          )}
                        </div>
                      </div>

                      {hasGuestInfo && (
                        <div className="dash-local-order-meta-box">
                          {order.customer?.name &&
                            order.customer.name !== order.tableNumber &&
                            order.customer.name !== 'Walk-In Guest' && (
                              <span>
                                <b>Guest:</b> {order.customer.name}
                                {order.customer.phone ? ` (${order.customer.phone})` : ''}
                              </span>
                            )}
                          {order.customer?.notes && (
                            <span>
                              <b>Note:</b> {order.customer.notes}
                            </span>
                          )}
                        </div>
                      )}

                      <ul className="dash-local-order-items">
                        {(order.items || []).map((item, idx) => (
                          <li key={idx}>
                            <span className="dash-local-item-name">
                              <em className="dash-local-qty-badge">{item.qty}x</em>
                              <span>
                                {item.name}
                                {item.variantName ? <small> ({item.variantName})</small> : null}
                              </span>
                            </span>
                            <strong className="dash-local-item-price">
                              Rs. {Number(item.lineTotal || 0).toLocaleString()}
                            </strong>
                          </li>
                        ))}
                      </ul>

                      {order.qrPaymentChoice?.method && (
                        <div className="dash-qr-choice-bar">
                          <span>
                            Guest Choice:{' '}
                            <strong style={{ textTransform: 'capitalize' }}>
                              {order.qrPaymentChoice.method}
                              {order.qrPaymentChoice.accountLabel
                                ? ` (${order.qrPaymentChoice.accountLabel})`
                                : ''}
                            </strong>
                            {order.qrPaymentChoice.transactionId
                              ? ` · TID: ${order.qrPaymentChoice.transactionId}`
                              : ''}
                          </span>
                          {order.qrPaymentChoice.proofUrl && (
                            <a
                              href={order.qrPaymentChoice.proofUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="dash-qr-proof-link"
                            >
                              View Proof
                            </a>
                          )}
                        </div>
                      )}

                      <div className="dash-local-order-actions">
                        <div className="dash-local-order-btns-top">
                          {!isDone && (
                            <button
                              type="button"
                              className="dash-tile-btn"
                              onClick={() => startAddingToOrder(order)}
                            >
                              <Plus size={14} /> Add
                            </button>
                          )}
                          <button
                            type="button"
                            className="dash-tile-btn"
                            onClick={() => printKitchenSlip(order)}
                            title="Print Kitchen Slip"
                          >
                            <ChefHat size={14} /> Kitchen
                          </button>
                          <button
                            type="button"
                            className="dash-tile-btn"
                            onClick={() => printCustomerBill(order)}
                            title="Print Customer Bill with QR & Bank details"
                          >
                            <Printer size={14} /> Print Bill
                          </button>
                          <a
                            href={buildAdminWhatsAppOrderUrl(order, adminWaNumber)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="dash-tile-btn"
                            style={{
                              textDecoration: 'none',
                              color: '#15803d',
                              borderColor: '#86efac',
                              background: '#f0fdf4',
                            }}
                            title="Send order details to Admin WhatsApp"
                          >
                            <MessageCircle size={14} /> WA
                          </a>
                          {(order.kpra?.syncStatus === 'failed' ||
                            order.kpra?.creditNoteStatus === 'failed') && (
                            <button
                              type="button"
                              className="dash-tile-btn"
                              disabled={settlingOrderId === order._id}
                              onClick={() => retryLocalKpra(order)}
                              title="Retry KPRA Fiscal Sync"
                            >
                              <RefreshCw size={14} /> Retry KPRA
                            </button>
                          )}
                          {isDone && (
                            <button
                              type="button"
                              className="dash-tile-btn danger"
                              onClick={() => setDeleteConfirmTarget(order)}
                              title="Delete completed order permanently"
                            >
                              <Trash2 size={14} /> Delete
                            </button>
                          )}
                        </div>
                        {!isDone && (
                          <div className="dash-local-order-btns-bottom">
                            <button
                              type="button"
                              className="dash-tile-btn primary dash-pay-wide-btn"
                              onClick={() => setSettleTarget(order)}
                            >
                              <CheckCircle2 size={15} /> Collect Payment
                            </button>
                            <button
                              type="button"
                              className="dash-tile-btn danger"
                              title="Cancel order"
                              onClick={() => setCancelConfirmTarget(order)}
                            >
                              <Ban size={15} />
                            </button>
                          </div>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>

              {filteredLocalOrders.length > visibleLimit && (
                <button
                  type="button"
                  className="dash-load-more-btn"
                  onClick={() => setVisibleLimit((v) => v + ORDERS_PER_PAGE)}
                >
                  Show More Orders ({filteredLocalOrders.length - visibleLimit} remaining)
                </button>
              )}
            </>
          )}
        </section>
      )}

      <OptionPickerModal
        key={optionTarget?.id || 'none'}
        item={optionTarget}
        onClose={() => setOptionTarget(null)}
        onConfirm={appendTicketEntry}
      />

      <TableQrModal
        table={qrModalTable}
        url={qrModalTable ? buildTableUrl(qrModalTable) : ''}
        onClose={() => setQrModalTable(null)}
      />

      <SettleOrderModal
        key={settleTarget?._id || 'none'}
        order={settleTarget}
        paymentAccounts={paymentAccounts}
        kpraConfig={dash.settings?.kpra}
        settling={Boolean(settlingOrderId)}
        onClose={() => setSettleTarget(null)}
        onConfirm={settleOpenOrder}
      />

      <ConfirmModal
        isOpen={Boolean(cancelConfirmTarget)}
        title="Cancel Order"
        message={
          cancelConfirmTarget
            ? `Are you sure you want to cancel order #${cancelConfirmTarget.orderCode}? This will free the table.`
            : ''
        }
        confirmLabel="Yes, Cancel Order"
        loading={Boolean(settlingOrderId)}
        onConfirm={async () => {
          await cancelLocalOrder(cancelConfirmTarget);
          setCancelConfirmTarget(null);
        }}
        onCancel={() => setCancelConfirmTarget(null)}
      />

      <ConfirmModal
        isOpen={Boolean(deleteConfirmTarget)}
        title="Permanently Delete Order?"
        message={
          deleteConfirmTarget
            ? `Delete #${deleteConfirmTarget.orderCode} (Rs. ${Number(
                deleteConfirmTarget.totalAmount || 0
              ).toLocaleString()})? Its amount will be subtracted from Dashboard earnings and customer trust will be adjusted.`
            : ''
        }
        confirmLabel="Yes, Delete Order"
        loading={Boolean(settlingOrderId)}
        onConfirm={async () => {
          await deleteLocalOrder(deleteConfirmTarget);
          setDeleteConfirmTarget(null);
        }}
        onCancel={() => setDeleteConfirmTarget(null)}
      />
    </div>
  );
}
