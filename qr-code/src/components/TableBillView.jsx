import { useMemo } from 'react';
import { Banknote, CheckCircle2, Clock, UtensilsCrossed } from 'lucide-react';
import { STATUS_LABELS } from '../utils/tableHelpers';

export default function TableBillView({
  activeOrder,
  pendingRequests = [],
  catalogItems = [],
  onBackToMenu,
  onOpenPayment,
}) {
  const imageByName = useMemo(() => {
    const map = new Map();
    for (const c of catalogItems) {
      if (c.title && c.image) {
        map.set(c.title.trim().toLowerCase(), c.image);
      }
    }
    return map;
  }, [catalogItems]);

  const getDishImage = (name) =>
    imageByName.get(String(name || '').trim().toLowerCase()) || '';

  const hasNothingYet = !activeOrder && pendingRequests.length === 0;

  return (
    <section className="qr-table-view">
      {hasNothingYet && (
        <div className="qr-empty-card" style={{ padding: '32px 18px' }}>
          <button
            type="button"
            className="qr-add-more-btn"
            onClick={onBackToMenu}
          >
            <UtensilsCrossed size={15} /> Open Menu
          </button>
        </div>
      )}

      {/* Waiting for Staff Approval (with dish images, no prices) */}
      {pendingRequests.length > 0 && (
        <div className="qr-card qr-pending-card">
          <div className="qr-card-head">
            <div>
              <span className="qr-tag warn">WAITING FOR STAFF CONFIRMATION</span>
              <h3>Requested Items</h3>
            </div>
            <Clock size={18} color="#B45309" />
          </div>

          {pendingRequests.map((req) => (
            <div key={req._id} className="qr-pending-group">
              <ul className="qr-items-list">
                {(req.items || []).map((it, idx) => {
                  const img = getDishImage(it.name);
                  return (
                    <li key={idx}>
                      <div className="qr-item-with-thumb">
                        {img ? (
                          <img src={img} alt={it.name} className="qr-item-thumb" />
                        ) : (
                          <div className="qr-item-thumb placeholder">KST</div>
                        )}
                        <div>
                          <strong>
                            {it.qty}× {it.name}
                          </strong>
                          {it.variantName && <small>{it.variantName}</small>}
                        </div>
                      </div>
                      <em className="qr-waiting-tag">Pending</em>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}

      {/* Confirmed Dishes & Live Status (with dish images & per-dish prices, no total) */}
      {activeOrder && (
        <div className="qr-card qr-confirmed-card">
          <div className="qr-card-head">
            <div>
              <span className="qr-tag ok">CONFIRMED ORDER</span>
              <h3>Order #{activeOrder.orderCode}</h3>
            </div>
            <span className="qr-status-pill">
              {STATUS_LABELS[activeOrder.status] || activeOrder.status}
            </span>
          </div>

          <ul className="qr-items-list">
            {(activeOrder.items || []).map((it, idx) => {
              const img = getDishImage(it.name);
              const linePrice = Number(
                it.lineTotal ?? Number(it.unitPrice || 0) * Number(it.qty || 1)
              );
              return (
                <li key={idx}>
                  <div className="qr-item-with-thumb">
                    {img ? (
                      <img src={img} alt={it.name} className="qr-item-thumb" />
                    ) : (
                      <div className="qr-item-thumb placeholder">KST</div>
                    )}
                    <div>
                      <strong>
                        {it.qty}× {it.name}
                      </strong>
                      {it.variantName && <small>{it.variantName}</small>}
                    </div>
                  </div>
                  <span className="qr-item-price">
                    Rs. {linePrice.toLocaleString()}
                  </span>
                </li>
              );
            })}
          </ul>

          {activeOrder.qrPaymentChoice?.method && (
            <div className="qr-chosen-pill">
              <CheckCircle2 size={14} />
              <span>
                Payment selected:{' '}
                <strong style={{ textTransform: 'capitalize' }}>
                  {activeOrder.qrPaymentChoice.method}
                </strong>
                {activeOrder.qrPaymentChoice.accountLabel
                  ? ` (${activeOrder.qrPaymentChoice.accountLabel})`
                  : ''}
                {activeOrder.qrPaymentChoice.proofUrl ||
                activeOrder.qrPaymentChoice.transactionId
                  ? ' · Proof sent'
                  : ''}
              </span>
            </div>
          )}

          <div className="qr-bill-actions-row">
            <button
              type="button"
              className="qr-add-more-btn"
              onClick={onBackToMenu}
            >
              <UtensilsCrossed size={15} />
              Add Something New
            </button>

            <button
              type="button"
              className="qr-pay-btn"
              onClick={onOpenPayment}
            >
              <Banknote size={17} />
              {activeOrder.qrPaymentChoice?.method
                ? 'Update Payment / Proof'
                : 'Complete Order & Pay'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
