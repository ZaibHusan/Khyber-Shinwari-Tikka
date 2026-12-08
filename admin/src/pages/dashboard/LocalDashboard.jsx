import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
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
  TrendingUp,
  Calendar,
  Wallet,
  Copy,
  Sparkles,
  ExternalLink,
  Smartphone,
  ListOrdered,
  LayoutGrid,
  Ban,
  Download,
} from 'lucide-react';
import {
  formatOrderTime,
  ORDER_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  STATUS_LABELS,
} from '../../utils/orderHelpers';
import {
  buildDynamicPaymentQr,
  createPaymentPosterDataUrl,
} from '../../utils/paymentQr';

const ACCOUNT_TITLES = {
  easypaisa: 'Easypaisa',
  jazzcash: 'JazzCash',
  bank: 'Bank Transfer',
};

const ORDERS_PER_PAGE = 25;

// Shared counter payment box for EasyPaisa / JazzCash / Bank + optional QR / TID
function CounterPayAccountBox({
  paymentMethod,
  paymentAccounts,
  amount,
  orderCode = '',
  transactionId,
  onChangeTid,
  onCopy,
  onShowPayQr,
}) {
  if (paymentMethod === 'cod') {
    const firstQrAcc = paymentAccounts.find((a) => a.qrPayload) || paymentAccounts[0];
    return (
      <div className="dash-cash-info-box">
        <span>
          <strong>Cash Mode:</strong> Save KOT to serve first &amp; collect Cash after eating, or click{' '}
          <b>Paid &amp; Print Bill</b> once cash is received.
        </span>
        {firstQrAcc && (
          <button
            type="button"
            className="dash-copy-mini"
            onClick={() => onShowPayQr({ account: firstQrAcc, amount, orderCode })}
          >
            <QrCode size={13} /> QR Option
          </button>
        )}
      </div>
    );
  }
  const matching = paymentAccounts.filter((a) => a.type === paymentMethod);

  return (
    <div className="dash-pay-info-box">
      <div className="dash-pay-info-head">
        <strong>
          <Smartphone size={14} /> Receive {ACCOUNT_TITLES[paymentMethod] || paymentMethod} Payment
        </strong>
        {matching.length > 0 && (
          <button
            type="button"
            className="dash-pay-qr-btn"
            onClick={() => onShowPayQr({ account: matching[0], amount, orderCode })}
          >
            <QrCode size={13} /> Show to Customer
          </button>
        )}
      </div>

      {matching.length === 0 ? (
        <p className="dash-pay-missing">
          No {ACCOUNT_TITLES[paymentMethod]} account added yet.{' '}
          <Link to="/settings">Add in Settings →</Link>
        </p>
      ) : (
        <div className="dash-pay-acc-list">
          {matching.map((acc) => (
            <div key={acc._id || acc.accountNumber} className="dash-pay-acc-row">
              <div>
                <strong>
                  {acc.bankName || ACCOUNT_TITLES[acc.type]}
                  {acc.qrPayload && <em className="dash-qr-ready-tag"> · Dynamic QR</em>}
                </strong>
                <span>{acc.accountNumber}</span>
                <small>Title: {acc.accountTitle}</small>
              </div>
              <div className="dash-pay-row-btns">
                <button
                  type="button"
                  className="dash-copy-mini"
                  onClick={() => onShowPayQr({ account: acc, amount, orderCode })}
                  title="Show payment QR"
                >
                  <QrCode size={13} /> QR
                </button>
                <button
                  type="button"
                  className="dash-copy-mini"
                  onClick={() => onCopy(acc.accountNumber)}
                  title="Copy account number"
                >
                  <Copy size={13} /> Copy
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <input
        type="text"
        className="dash-input"
        value={transactionId}
        onChange={(e) => onChangeTid(e.target.value)}
        placeholder="Transaction ID / Last digits (optional after SMS check)"
      />
    </div>
  );
}

function PayAccountQrModal({ payload, onClose, onCopy }) {
  const [qrUrl, setQrUrl] = useState('');
  const [customAmount, setCustomAmount] = useState(() =>
    payload?.amount ? String(Math.round(Number(payload.amount))) : ''
  );
  const [customNote, setCustomNote] = useState(() => payload?.account?.qrNote || '');

  const account = payload?.account;
  const accountQrPayload = account?.qrPayload || '';
  const orderCode = payload?.orderCode || '';
  const numericAmount = Number(customAmount || 0);

  const dynamicInfo = useMemo(() => {
    if (!accountQrPayload) return null;
    return buildDynamicPaymentQr(accountQrPayload, {
      amount: numericAmount,
      billNumber: orderCode,
    });
  }, [accountQrPayload, numericAmount, orderCode]);

  const encodedText = useMemo(() => {
    if (dynamicInfo?.payload) return dynamicInfo.payload;
    if (!account?.accountNumber) return '';
    return `${account.bankName || ACCOUNT_TITLES[account.type] || account.type}: ${account.accountNumber} (${account.accountTitle}) - Rs. ${numericAmount.toLocaleString()}`;
  }, [dynamicInfo, account, numericAmount]);

  useEffect(() => {
    if (!encodedText) return undefined;
    let active = true;
    QRCode.toDataURL(encodedText, {
      margin: 2,
      width: 224,
      color: { dark: '#141414', light: '#FFFFFF' },
    })
      .then((u) => {
        if (active) setQrUrl(u);
      })
      .catch(() => {
        if (active) setQrUrl('');
      });
    return () => {
      active = false;
    };
  }, [encodedText]);

  const visibleQrUrl = encodedText ? qrUrl : '';

  if (!account) return null;

  const handleDownloadPoster = async () => {
    if (!encodedText) return;
    const pngUrl = await createPaymentPosterDataUrl({
      qrPayloadText: encodedText,
      bankLabel: account.bankName || ACCOUNT_TITLES[account.type],
      accountTitle: account.accountTitle,
      accountNumber: account.accountNumber,
      amount: numericAmount,
      note: customNote.trim(),
      compatHint: dynamicInfo?.compatHint || 'Scan QR or transfer via account details',
    });
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `KST-Pay-${payload?.orderCode || `Rs${numericAmount || 'QR'}`}.png`;
    link.click();
  };

  return (
    <div className="dash-modal-backdrop" onClick={onClose}>
      <div
        className="dash-modal-card dash-qr-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Customer payment details"
      >
        <div className="dash-modal-head">
          <div>
            <h3>{account.bankName || ACCOUNT_TITLES[account.type]}</h3>
            <small>
              {dynamicInfo
                ? dynamicInfo.compatHint
                : 'Show this screen to customer at counter to transfer'}
            </small>
          </div>
          <button type="button" className="dash-modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="dash-qr-preview-body">
          <div className="dash-pay-show-amount">
            Amount to Pay:{' '}
            <strong>
              {numericAmount > 0 ? `Rs. ${numericAmount.toLocaleString()}` : 'Open Amount'}
            </strong>
          </div>

          <div
            className={`dash-qr-mode-pill ${dynamicInfo ? 'is-dynamic' : 'is-fallback'}`}
          >
            {dynamicInfo ? (
              <>
                <CheckCircle2 size={13} />{' '}
                {numericAmount > 0
                  ? `Rs. ${numericAmount.toLocaleString()} auto-fills inside scanner`
                  : 'Dynamic QR ready — enter an amount below'}
              </>
            ) : (
              <>
                Account Details QR only — <Link to="/settings">add base QR in Settings →</Link>
              </>
            )}
          </div>

          {visibleQrUrl && (
            <div className="dash-qr-frame">
              <img src={visibleQrUrl} alt="Payment account details QR" />
            </div>
          )}

          <div className="dash-pay-big-acc">
            <strong>{account.accountNumber}</strong>
            <span>Account Title: {account.accountTitle}</span>
            {payload?.orderCode && (
              <small className="dash-pay-order-ref">Order Ref: #{payload.orderCode}</small>
            )}
          </div>

          {customNote.trim() && (
            <div className="dash-pay-note-callout">{customNote.trim()}</div>
          )}

          <div className="dash-pay-custom-fields">
            <input
              type="number"
              min="0"
              className="dash-input"
              value={customAmount}
              onChange={(e) => setCustomAmount(e.target.value)}
              placeholder="Custom Rs. amount"
            />
            <input
              type="text"
              maxLength={140}
              className="dash-input"
              value={customNote}
              onChange={(e) => setCustomNote(e.target.value)}
              placeholder="Note / personal info shown below QR"
            />
          </div>
        </div>

        <div className="dash-modal-foot">
          <button
            type="button"
            className="dash-btn-soft"
            onClick={() => onCopy(account.accountNumber)}
          >
            <Copy size={14} /> Copy #
          </button>
          <button type="button" className="dash-btn-soft" onClick={handleDownloadPoster}>
            <Download size={14} /> Save PNG
          </button>
          <button type="button" className="dash-modal-confirm" onClick={onClose}>
            Done
          </button>
        </div>
      </div>
    </div>
  );
}

function OptionPickerModal({ item, onClose, onConfirm }) {
  const [selectedVariantId, setSelectedVariantId] = useState(
    () => item?.variants?.[0]?._id || ''
  );
  const [selectedSpice, setSelectedSpice] = useState(
    () => item?.spiceOptions?.[0] || ''
  );
  const [selectedExtras, setSelectedExtras] = useState([]);
  const [qty, setQty] = useState(1);

  if (!item) return null;

  const activeVariant =
    item.variants.find((v) => v._id === selectedVariantId) || item.variants[0];

  const extrasTotal = selectedExtras.reduce((sum, name) => {
    const found = item.extras.find((e) => e.name === name);
    return sum + Number(found?.price || 0);
  }, 0);

  const unitPrice = Number(activeVariant?.price || 0) + extrasTotal;

  const toggleExtra = (name) => {
    setSelectedExtras((prev) =>
      prev.includes(name) ? prev.filter((n) => n !== name) : [...prev, name]
    );
  };

  return (
    <div className="dash-modal-backdrop" onClick={onClose}>
      <div
        className="dash-modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Select options for ${item.title}`}
      >
        <div className="dash-modal-head">
          <div>
            <h3>{item.title}</h3>
            <small>Select portion &amp; options</small>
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
                    onClick={() => setSelectedVariantId(v._id)}
                  >
                    <span>{v.name}</span>
                    <strong>Rs. {Number(v.price || 0).toLocaleString()}</strong>
                  </button>
                ))}
              </div>
            </div>
          )}

          {item.spiceOptions.length > 0 && (
            <div className="dash-opt-group">
              <label>Spice Level</label>
              <div className="dash-opt-pills">
                {item.spiceOptions.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    className={`dash-opt-pill ${selectedSpice === sp ? 'active' : ''}`}
                    onClick={() => setSelectedSpice(sp)}
                  >
                    <span>{sp}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {item.extras.length > 0 && (
            <div className="dash-opt-group">
              <label>Optional Extras</label>
              <div className="dash-opt-pills">
                {item.extras.map((ex) => {
                  const checked = selectedExtras.includes(ex.name);
                  return (
                    <button
                      key={ex.name}
                      type="button"
                      className={`dash-opt-pill ${checked ? 'active' : ''}`}
                      onClick={() => toggleExtra(ex.name)}
                    >
                      <span>+ {ex.name}</span>
                      <strong>Rs. {Number(ex.price || 0).toLocaleString()}</strong>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        <div className="dash-modal-foot">
          <div className="dash-qty-stepper">
            <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))}>
              <Minus size={14} />
            </button>
            <span>{qty}</span>
            <button type="button" onClick={() => setQty((q) => q + 1)}>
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
                spiceLevel: selectedSpice || '',
                extras: selectedExtras,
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
  baseUrl,
  onChangeBaseUrl,
  onClose,
  onPrint,
  onCopy,
}) {
  const [qrDataUrl, setQrDataUrl] = useState('');

  useEffect(() => {
    if (!table || !url) return;
    let active = true;
    QRCode.toDataURL(url, {
      margin: 2,
      width: 240,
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
            <h3>{table.name} — Customer Order QR</h3>
            <small>
              Guest scans this QR on phone → opens your real website menu directly
            </small>
          </div>
          <button type="button" className="dash-modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="dash-qr-preview-body">
          <div className="dash-qr-stand-card">
            <span className="dash-qr-brand">KHYBER SHINWARI TIKKA</span>
            <strong className="dash-qr-table-pill">{table.name}</strong>
            <div className="dash-qr-frame">
              {qrDataUrl && <img src={qrDataUrl} alt={`QR code for ${table.name}`} />}
            </div>
            <span className="dash-qr-scan-hint">
              Scan with Phone Camera to View Menu &amp; Order
            </span>
          </div>

          <div className="dash-qr-url-edit">
            <label>Storefront URL (Use Wi-Fi IP e.g. 192.168.x.x:5173 or Live Domain)</label>
            <input
              type="url"
              className="dash-input"
              value={baseUrl}
              onChange={(e) => onChangeBaseUrl(e.target.value)}
              placeholder="http://192.168.184.1:5173"
            />
          </div>

          <p className="dash-qr-url">{url}</p>
        </div>

        <div className="dash-modal-foot dash-qr-foot-actions">
          <button type="button" className="dash-btn-soft" onClick={() => onCopy(url)}>
            <Copy size={14} /> Copy
          </button>
          <a
            href={url}
            target="_blank"
            rel="noreferrer"
            className="dash-btn-soft"
          >
            <ExternalLink size={14} /> Test Page
          </a>
          <button type="button" className="dash-modal-confirm" onClick={() => onPrint(table.name)}>
            <Printer size={14} /> Print QR Card
          </button>
        </div>
      </div>
    </div>
  );
}

function SettleOrderModal({
  order,
  paymentAccounts,
  settling,
  onClose,
  onConfirm,
  onCopy,
  onShowPayQr,
}) {
  const [method, setMethod] = useState(() => order?.paymentMethod || 'cod');
  const [tid, setTid] = useState(() => order?.paymentProof?.transactionId || '');

  if (!order) return null;

  return (
    <div className="dash-modal-backdrop" onClick={onClose}>
      <div
        className="dash-modal-card"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={`Settle order ${order.orderCode}`}
      >
        <div className="dash-modal-head">
          <div>
            <h3>
              Pay &amp; Close #{order.orderCode} (
              {order.orderType === 'dine_in' && order.tableNumber
                ? order.tableNumber
                : order.customer?.name || 'Walk-In'}
              )
            </h3>
            <small>Select how customer paid, verify if online, then print receipt</small>
          </div>
          <button type="button" className="dash-modal-close" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="dash-modal-body">
          <div className="dash-settle-total-banner">
            <span>Total Bill</span>
            <strong>Rs. {Number(order.totalAmount || 0).toLocaleString()}</strong>
          </div>

          <div className="dash-opt-group">
            <label>Payment Method Received</label>
            <div className="dash-pay-pills">
              {[
                { id: 'cod', label: 'Cash' },
                { id: 'easypaisa', label: 'Easypaisa' },
                { id: 'jazzcash', label: 'JazzCash' },
                { id: 'bank', label: 'Bank' },
              ].map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  className={`dash-pay-pill ${method === pm.id ? 'active' : ''}`}
                  onClick={() => setMethod(pm.id)}
                >
                  {pm.label}
                </button>
              ))}
            </div>
          </div>

          <CounterPayAccountBox
            paymentMethod={method}
            paymentAccounts={paymentAccounts}
            amount={order.totalAmount}
            orderCode={order.orderCode}
            transactionId={tid}
            onChangeTid={setTid}
            onCopy={onCopy}
            onShowPayQr={onShowPayQr}
          />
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
                paymentMethod: method,
                transactionId: tid,
                printAfter: true,
              })
            }
          >
            <Receipt size={15} />
            {settling ? 'Saving...' : 'Confirm Paid & Print Bill'}
          </button>
        </div>
      </div>
    </div>
  );
}

const REPORT_PERIODS = [
  { key: 'today', label: 'Today (Daily)' },
  { key: 'yesterday', label: 'Yesterday' },
  { key: 'last7Days', label: 'Last Week (7d)' },
  { key: 'month', label: 'This Month' },
  { key: 'lastMonth', label: 'Last Month' },
  { key: 'year', label: 'This Year' },
  { key: 'allTime', label: 'All-Time Overall' },
];

export default function LocalDashboard({ dash }) {
  const {
    stats,
    paymentAccounts,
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
    paymentMethod,
    setPaymentMethod,
    transactionId,
    setTransactionId,
    ticketSubtotal,
    numericDiscount,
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
    qrModalTable,
    setQrModalTable,
    qrBaseUrl,
    updateQrBaseUrl,
    buildTableUrl,
    handlePrintTableQr,
    printKitchenSlip,
    printCustomerBill,
    showToast,
  } = dash;

  const [newTableName, setNewTableName] = useState('');
  const [newTableSeats, setNewTableSeats] = useState('4');
  const [showAddTable, setShowAddTable] = useState(false);
  const [payQrModalData, setPayQrModalData] = useState(null);

  // Local Orders scalable filters (for 20-100+ orders/day)
  const [orderListFilter, setOrderListFilter] = useState('open'); // 'open' | 'today' | 'all'
  const [orderSearch, setOrderSearch] = useState('');
  const [visibleLimit, setVisibleLimit] = useState(ORDERS_PER_PAGE);

  const periods = stats?.periods || {};
  const todayStats = periods.today || {};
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
      if (
        orderListFilter === 'today' &&
        new Date(order.createdAt).toDateString() !== nowDateStr
      ) {
        return false;
      }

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

  const copyText = async (val) => {
    try {
      await navigator.clipboard.writeText(val);
      showToast('Copied to clipboard!');
    } catch {
      showToast('Copy not supported here.', 'error');
    }
  };

  return (
    <div className="dash-local-wrap">
      {/* Clean 4-Tab Navigation inside Local so Screen Never Feels Confusing */}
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

        <button
          type="button"
          className={`dash-local-tab ${localTab === 'sales' ? 'active' : ''}`}
          onClick={() => setLocalTab('sales')}
        >
          <TrendingUp size={15} />
          <span>Sales &amp; Hisab</span>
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
              <div className="dash-table-legend">
                <span className="dash-leg free">{freeTablesCount} Free</span>
                <span className="dash-leg busy">{busyTablesCount} Busy</span>
              </div>
              {tables.length === 0 && (
                <button
                  type="button"
                  disabled={savingTables}
                  className="dash-btn-soft"
                  onClick={handleQuickSetupTables}
                >
                  <Sparkles size={14} /> Quick Add Tables 1–6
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
              No tables configured yet. Click <strong>Quick Add Tables 1–6</strong> to set up your
              dining area &amp; printable table QR codes.
            </div>
          ) : (
            <div className="dash-tables-grid">
              {tables.map((t) => {
                const activeOrder = openOrdersByTable.get(t.name.trim().toLowerCase());
                const isBusy = Boolean(activeOrder);
                return (
                  <div
                    key={t._id || t.name}
                    className={`dash-table-tile ${isBusy ? 'occupied' : 'free'}`}
                  >
                    <div className="dash-table-tile-top">
                      <div>
                        <strong>{t.name}</strong>
                        <small>{t.seats || 4} seats</small>
                      </div>
                      <span className={`dash-table-state ${isBusy ? 'occupied' : 'free'}`}>
                        {isBusy ? 'BUSY' : 'FREE'}
                      </span>
                    </div>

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
                      <div className="dash-table-free-note">Available · Ready for guests</div>
                    )}

                    <div className="dash-table-tile-actions">
                      {isBusy ? (
                        <>
                          <button
                            type="button"
                            className="dash-tile-btn"
                            onClick={() => startAddingToOrder(activeOrder)}
                          >
                            <Plus size={13} /> Add Items
                          </button>
                          <button
                            type="button"
                            className="dash-tile-btn"
                            onClick={() => printKitchenSlip(activeOrder)}
                            title="Print KOT"
                          >
                            <ChefHat size={13} />
                          </button>
                          <button
                            type="button"
                            className="dash-tile-btn"
                            onClick={() => printCustomerBill(activeOrder)}
                            title="Print Bill with Cash / QR"
                          >
                            <Printer size={13} /> Bill
                          </button>
                          {paymentAccounts.length > 0 && (
                            <button
                              type="button"
                              className="dash-tile-btn"
                              onClick={() =>
                                setPayQrModalData({
                                  account:
                                    paymentAccounts.find((a) => a.qrPayload) ||
                                    paymentAccounts[0],
                                  amount: activeOrder.totalAmount,
                                  orderCode: activeOrder.orderCode,
                                })
                              }
                              title="Show table payment QR"
                            >
                              <QrCode size={13} />
                            </button>
                          )}
                          <button
                            type="button"
                            className="dash-tile-btn primary"
                            onClick={() => setSettleTarget(activeOrder)}
                          >
                            <Receipt size={13} /> Pay &amp; Bill
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            className="dash-tile-btn primary"
                            onClick={() => startNewTableOrder(t.name)}
                          >
                            <UtensilsCrossed size={13} /> New Order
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
        <section className="dash-pos-grid" aria-label="Counter POS order creator">
          {/* Left: Menu Browser */}
          <div className="dash-card dash-pos-catalog">
            <div className="dash-pos-top-controls">
              <div className="dash-pos-title-row">
                <div>
                  <h2 className="dash-card-title">Select Dishes</h2>
                  <p className="dash-card-sub">Tap dishes to add to the bill</p>
                </div>

                <div className="dash-search-box">
                  <Search size={15} />
                  <input
                    type="text"
                    value={menuSearch}
                    onChange={(e) => setMenuSearch(e.target.value)}
                    placeholder="Search dish, karahi, drink..."
                  />
                </div>
              </div>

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
          <div className="dash-card dash-pos-ticket">
            {editingOrder ? (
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
                              className={`dash-mini-table-pill ${
                                tableNumber === t.name ? 'active' : ''
                              } ${occupied ? 'occupied' : 'free'}`}
                              onClick={() => setTableNumber(t.name)}
                            >
                              {t.name} · {occupied ? 'Busy' : 'Free'}
                            </button>
                          );
                        })}
                      </div>
                    )}
                    <input
                      type="text"
                      className="dash-input"
                      value={tableNumber}
                      onChange={(e) => setTableNumber(e.target.value)}
                      placeholder="Table name/number (e.g. Table 1)"
                    />
                  </div>
                )}
              </>
            )}

            {/* Ticket Line Items */}
            <div className="dash-ticket-items">
              {ticketItems.length === 0 ? (
                <div className="dash-ticket-empty">
                  <ChefHat size={26} strokeWidth={1.6} />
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

                <div className="dash-pay-pills">
                  {[
                    { id: 'cod', label: 'Cash' },
                    { id: 'easypaisa', label: 'Easypaisa' },
                    { id: 'jazzcash', label: 'JazzCash' },
                    { id: 'bank', label: 'Bank' },
                  ].map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      className={`dash-pay-pill ${paymentMethod === pm.id ? 'active' : ''}`}
                      onClick={() => setPaymentMethod(pm.id)}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>

                <CounterPayAccountBox
                  paymentMethod={paymentMethod}
                  paymentAccounts={paymentAccounts}
                  amount={ticketTotal}
                  transactionId={transactionId}
                  onChangeTid={setTransactionId}
                  onCopy={copyText}
                  onShowPayQr={setPayQrModalData}
                />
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
                {editingOrder ? (
                  <button
                    type="button"
                    disabled={submittingOrder || ticketItems.length === 0}
                    className="dash-btn-primary"
                    onClick={() => submitCounterOrder({ printAction: 'kot' })}
                  >
                    <ChefHat size={16} />
                    <span>{submittingOrder ? 'Adding...' : 'Add Items & Print KOT'}</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      disabled={submittingOrder || ticketItems.length === 0}
                      className="dash-btn-dark"
                      onClick={() =>
                        submitCounterOrder({ settleImmediately: false, printAction: 'kot' })
                      }
                    >
                      <ChefHat size={16} />
                      <span>Save &amp; Print KOT</span>
                    </button>
                    <button
                      type="button"
                      disabled={submittingOrder || ticketItems.length === 0}
                      className="dash-btn-primary"
                      onClick={() =>
                        submitCounterOrder({ settleImmediately: true, printAction: 'bill' })
                      }
                    >
                      <Receipt size={16} />
                      <span>Paid &amp; Print Bill</span>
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
      )}

      {/* ==================== TAB 3: LOCAL ORDERS (SCALABLE TO 100+/DAY) ==================== */}
      {localTab === 'orders' && (
        <section className="dash-card" aria-label="Local counter orders list">
          <div className="dash-card-header">
            <div>
              <h2 className="dash-card-title">Local Orders &amp; Running Bills</h2>
              <p className="dash-card-sub">
                Search by order #, table, guest, or Transaction ID — handles busy days cleanly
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
                { key: 'today', label: 'Today Only' },
                { key: 'all', label: `All Recent (${recentLocalOrders.length})` },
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
                placeholder="Search #KST, Table, Guest, or TID..."
              />
            </div>
          </div>

          {filteredLocalOrders.length === 0 ? (
            <div className="dash-empty-box">No matching local orders found.</div>
          ) : (
            <>
              <div className="dash-table-wrap">
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Bill</th>
                      <th>Table / Guest</th>
                      <th>Items</th>
                      <th>Amount &amp; Pay</th>
                      <th>Status</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredLocalOrders.slice(0, visibleLimit).map((order) => {
                      const isDone =
                        order.status === 'delivered' || order.status === 'cancelled';
                      const itemsSummary = (order.items || [])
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
                              {order.orderType === 'dine_in' && order.tableNumber
                                ? order.tableNumber
                                : order.customer?.name || 'Walk-In Guest'}
                            </strong>
                            <small className="dash-customer-phone">
                              {ORDER_TYPE_LABELS[order.orderType] || 'Local'}
                            </small>
                          </td>
                          <td>
                            <p className="dash-items-preview" title={itemsSummary}>
                              {itemsSummary}
                            </p>
                          </td>
                          <td>
                            <strong className="dash-price">
                              Rs. {Number(order.totalAmount || 0).toLocaleString()}
                            </strong>
                            <small className="dash-payment-badge">
                              {order.paymentMethod === 'cod'
                                ? 'Cash'
                                : PAYMENT_METHOD_LABELS[order.paymentMethod] ||
                                  order.paymentMethod}{' '}
                              · {order.paymentStatus === 'paid' ? 'Paid' : 'Unpaid'}
                            </small>
                          </td>
                          <td>
                            <span className={`dash-status-pill status-${order.status}`}>
                              {STATUS_LABELS[order.status] || order.status}
                            </span>
                          </td>
                          <td>
                            <div className="dash-row-actions">
                              <button
                                type="button"
                                className="dash-icon-btn"
                                title="Print KOT"
                                onClick={() => printKitchenSlip(order)}
                              >
                                <ChefHat size={14} />
                              </button>
                              <button
                                type="button"
                                className="dash-icon-btn"
                                title="Print Customer Bill (with QR & Cash info)"
                                onClick={() => printCustomerBill(order)}
                              >
                                <Printer size={14} />
                              </button>
                              {!isDone &&
                                order.paymentStatus !== 'paid' &&
                                paymentAccounts.length > 0 && (
                                  <button
                                    type="button"
                                    className="dash-icon-btn"
                                    title="Show Dynamic Payment QR"
                                    onClick={() =>
                                      setPayQrModalData({
                                        account:
                                          paymentAccounts.find(
                                            (a) => a.type === order.paymentMethod && a.qrPayload
                                          ) ||
                                          paymentAccounts.find((a) => a.qrPayload) ||
                                          paymentAccounts[0],
                                        amount: order.totalAmount,
                                        orderCode: order.orderCode,
                                      })
                                    }
                                  >
                                    <QrCode size={14} />
                                  </button>
                                )}
                              {!isDone && (
                                <>
                                  <button
                                    type="button"
                                    className="dash-icon-btn"
                                    title="Add more items"
                                    onClick={() => startAddingToOrder(order)}
                                  >
                                    <Plus size={14} />
                                  </button>
                                  <button
                                    type="button"
                                    className="dash-settle-mini-btn"
                                    onClick={() => setSettleTarget(order)}
                                  >
                                    <CheckCircle2 size={13} /> Pay &amp; Bill
                                  </button>
                                  <button
                                    type="button"
                                    className="dash-icon-btn danger"
                                    title="Cancel order"
                                    onClick={() => cancelLocalOrder(order)}
                                  >
                                    <Ban size={13} />
                                  </button>
                                </>
                              )}
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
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

      {/* ==================== TAB 4: VALUABLE SALES & HISAB REPORTS ==================== */}
      {localTab === 'sales' && (
        <div className="dash-sales-tab">
          {/* Today Payment Counter Summary */}
          <div className="dash-cash-strip">
            <div className="dash-cash-pill">
              <span>Today Cash:</span>
              <strong>Rs. {Number(todayStats.cashSales || 0).toLocaleString()}</strong>
            </div>
            <div className="dash-cash-pill">
              <span>Today Easypaisa:</span>
              <strong>Rs. {Number(todayStats.easypaisaSales || 0).toLocaleString()}</strong>
            </div>
            <div className="dash-cash-pill">
              <span>Today JazzCash:</span>
              <strong>Rs. {Number(todayStats.jazzcashSales || 0).toLocaleString()}</strong>
            </div>
            <div className="dash-cash-pill">
              <span>Today Bank Transfer:</span>
              <strong>Rs. {Number(todayStats.bankSales || 0).toLocaleString()}</strong>
            </div>
          </div>

          <section className="dash-report-grid" aria-label="Business sales reports">
            {REPORT_PERIODS.map((p) => {
              const bucket = periods[p.key] || {};
              return (
                <div
                  key={p.key}
                  className={`dash-stat-card ${
                    p.key === 'today' || p.key === 'allTime' ? 'is-primary-hisab' : ''
                  }`}
                >
                  <div className="dash-stat-top">
                    <span className="dash-stat-label">{p.label}</span>
                    <span className="dash-stat-icon-wrap">
                      {p.key === 'allTime' ? <Wallet size={17} /> : <Calendar size={17} />}
                    </span>
                  </div>
                  <div className="dash-stat-value">
                    Rs. {Number(bucket.totalSales || 0).toLocaleString()}
                  </div>
                  <div className="dash-hisab-split">
                    <span>Local: Rs. {Number(bucket.localSales || 0).toLocaleString()}</span>
                    <span>Web: Rs. {Number(bucket.webSales || 0).toLocaleString()}</span>
                  </div>
                  <div className="dash-stat-footer">
                    <span className="dash-stat-subtext">
                      {bucket.orderCount || 0} orders · Avg Rs.{' '}
                      {Number(bucket.avgOrderValue || 0).toLocaleString()}
                    </span>
                  </div>
                </div>
              );
            })}
          </section>
        </div>
      )}

      <OptionPickerModal
        key={optionTarget?.id || 'none'}
        item={optionTarget}
        onClose={() => setOptionTarget(null)}
        onConfirm={appendTicketEntry}
      />

      <TableQrModal
        table={qrModalTable}
        url={qrModalTable ? buildTableUrl(qrModalTable.name) : ''}
        baseUrl={qrBaseUrl}
        onChangeBaseUrl={updateQrBaseUrl}
        onClose={() => setQrModalTable(null)}
        onPrint={handlePrintTableQr}
        onCopy={copyText}
      />

      <SettleOrderModal
        key={settleTarget?._id || 'none'}
        order={settleTarget}
        paymentAccounts={paymentAccounts}
        settling={Boolean(settlingOrderId)}
        onClose={() => setSettleTarget(null)}
        onConfirm={settleOpenOrder}
        onCopy={copyText}
        onShowPayQr={setPayQrModalData}
      />

      <PayAccountQrModal
        key={
          payQrModalData?.account
            ? `${payQrModalData.account._id || payQrModalData.account.accountNumber}-${payQrModalData.amount}-${payQrModalData.orderCode || ''}`
            : 'closed'
        }
        payload={payQrModalData}
        onClose={() => setPayQrModalData(null)}
        onCopy={copyText}
      />
    </div>
  );
}
