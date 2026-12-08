import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Banknote, CheckCircle2, Download, QrCode } from 'lucide-react';
import {
  buildDynamicPaymentQr,
  createPaymentPosterDataUrl,
} from '../../utils/paymentQr';

export default function OrderPaymentQrCard({
  order,
  paymentAccounts = [],
  busy = false,
  onSettlePayment,
}) {
  const qrAccounts = useMemo(
    () => paymentAccounts.filter((a) => a.isActive !== false && a.qrPayload),
    [paymentAccounts]
  );

  const defaultAccountKey = useMemo(() => {
    const matched =
      qrAccounts.find((a) => a.type === order?.paymentMethod) || qrAccounts[0];
    return matched ? String(matched._id || matched.accountNumber) : '';
  }, [qrAccounts, order?.paymentMethod]);

  const [selectedKey, setSelectedKey] = useState(defaultAccountKey);
  const [qrImgUrl, setQrImgUrl] = useState('');

  const activeAccount = useMemo(
    () =>
      qrAccounts.find((a) => String(a._id || a.accountNumber) === selectedKey) ||
      qrAccounts.find((a) => String(a._id || a.accountNumber) === defaultAccountKey) ||
      null,
    [qrAccounts, selectedKey, defaultAccountKey]
  );

  const activePayload = activeAccount?.qrPayload || '';
  const totalAmount = Number(order?.totalAmount || 0);
  const orderCode = order?.orderCode || '';

  const dynamicInfo = useMemo(() => {
    if (!activePayload || totalAmount <= 0) return null;
    return buildDynamicPaymentQr(activePayload, {
      amount: totalAmount,
      billNumber: orderCode,
    });
  }, [activePayload, totalAmount, orderCode]);

  const qrString = dynamicInfo?.payload || '';

  useEffect(() => {
    if (!qrString) return undefined;
    let active = true;
    QRCode.toDataURL(qrString, {
      width: 184,
      margin: 2,
      color: { dark: '#141414', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrImgUrl(url);
      })
      .catch(() => {
        if (active) setQrImgUrl('');
      });

    return () => {
      active = false;
    };
  }, [qrString]);

  if (!order || order.paymentStatus === 'paid' || order.status === 'cancelled') {
    return null;
  }

  const visibleQrUrl = qrString ? qrImgUrl : '';

  const handleDownloadPoster = async () => {
    if (!qrString || !activeAccount) return;
    const url = await createPaymentPosterDataUrl({
      qrPayloadText: qrString,
      bankLabel: activeAccount.bankName || activeAccount.type,
      accountTitle: activeAccount.accountTitle,
      accountNumber: activeAccount.accountNumber,
      amount: totalAmount,
      note: activeAccount.qrNote || `Order #${order.orderCode}`,
      compatHint: dynamicInfo?.compatHint || '',
    });
    const link = document.createElement('a');
    link.href = url;
    link.download = `KST-${order.orderCode}-Rs${Math.round(totalAmount)}.png`;
    link.click();
  };

  return (
    <div className="ord-qr-collect-card">
      {order.paymentMethod === 'cod' && (
        <div className="ord-cash-meal-banner">
          <Banknote size={15} />
          <span>
            {order.orderType === 'dine_in'
              ? 'Customer paying Cash after eating — collect Cash or let them scan the bill QR below.'
              : order.orderType === 'takeaway'
                ? 'Customer paying Cash at pickup — or let them scan QR below.'
                : 'Cash on Delivery — collect Cash or let customer scan QR below.'}
          </span>
        </div>
      )}

      {qrAccounts.length > 0 && activeAccount && (
        <div className="ord-qr-preview-box">
          <div className="ord-qr-head-row">
            <strong>
              <QrCode size={14} /> Receive via QR · Rs. {totalAmount.toLocaleString()}
            </strong>
            {qrAccounts.length > 1 && (
              <div className="ord-qr-acc-pills">
                {qrAccounts.map((acc) => {
                  const key = String(acc._id || acc.accountNumber);
                  const isCurrent =
                    key === String(activeAccount._id || activeAccount.accountNumber);
                  return (
                    <button
                      key={key}
                      type="button"
                      className={`ord-qr-acc-pill ${isCurrent ? 'active' : ''}`}
                      onClick={() => setSelectedKey(key)}
                    >
                      {acc.bankName || acc.type}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {visibleQrUrl && (
            <div className="ord-qr-img-row">
              <img
                src={visibleQrUrl}
                alt={`Payment QR for #${order.orderCode}`}
                className="ord-qr-img"
              />
              <div className="ord-qr-meta">
                <b>{activeAccount.bankName || activeAccount.type}</b>
                <span>{activeAccount.accountTitle}</span>
                <code>{activeAccount.accountNumber}</code>
                <small>{dynamicInfo?.compatHint}</small>
                {activeAccount.qrNote && (
                  <p className="ord-qr-note">{activeAccount.qrNote}</p>
                )}
                <button
                  type="button"
                  className="ord-qr-dl-btn"
                  onClick={handleDownloadPoster}
                >
                  <Download size={13} /> Save QR PNG
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      <div className="ord-settle-quick-row">
        <button
          type="button"
          className="ord-verify-btn cash"
          disabled={busy}
          onClick={() =>
            onSettlePayment(order, { paymentStatus: 'paid', paymentMethod: 'cod' })
          }
        >
          <Banknote size={15} />
          <span>Mark Cash Paid (Rs. {totalAmount.toLocaleString()})</span>
        </button>

        {activeAccount && order.paymentMethod === 'cod' && (
          <button
            type="button"
            className="ord-verify-btn approve"
            disabled={busy}
            onClick={() =>
              onSettlePayment(order, {
                paymentStatus: 'paid',
                paymentMethod: activeAccount.type,
              })
            }
          >
            <CheckCircle2 size={15} />
            <span>Paid via {activeAccount.bankName || activeAccount.type}</span>
          </button>
        )}
      </div>
    </div>
  );
}
