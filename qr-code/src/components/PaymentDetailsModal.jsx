import { useEffect, useMemo, useState } from 'react';
import {
  Banknote,
  Check,
  Copy,
  CreditCard,
  Download,
  Lock,
  Smartphone,
  Upload,
  X,
} from 'lucide-react';
import { ACCOUNT_TITLES } from '../utils/tableHelpers';
import {
  buildDynamicPaymentQr,
  createBrandedPaymentQrPng,
  generateQrDataUrl,
} from '../utils/paymentQr';
import { submitTablePaymentChoiceApi } from '../api/tableApi';
import PinBoxInput from './PinBoxInput';

export default function PaymentDetailsModal({
  tableId,
  activeOrder,
  paymentAccounts,
  tableCode = '',
  hasSavedCode = false,
  onChangeCode,
  onClose,
  onCopied,
  onSubmitted,
}) {
  const [method, setMethod] = useState(
    () => activeOrder?.qrPaymentChoice?.method || 'online'
  );
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [qrUrl, setQrUrl] = useState('');
  const [transactionId, setTransactionId] = useState(
    () => activeOrder?.qrPaymentChoice?.transactionId || ''
  );
  const [proofFile, setProofFile] = useState(null);
  const [localCode, setLocalCode] = useState(tableCode);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const accounts = useMemo(
    () => (Array.isArray(paymentAccounts) ? paymentAccounts : []),
    [paymentAccounts]
  );

  const defaultIndex = useMemo(() => {
    if (!activeOrder || accounts.length === 0) return 0;
    const byId = accounts.findIndex(
      (a) =>
        activeOrder.billQrAccountId &&
        String(a._id) === String(activeOrder.billQrAccountId)
    );
    if (byId >= 0) return byId;
    const byType = accounts.findIndex(
      (a) => activeOrder.billQrType && a.type === activeOrder.billQrType && a.qrPayload
    );
    if (byType >= 0) return byType;
    const anyQr = accounts.findIndex((a) => String(a.qrPayload || '').trim() !== '');
    return anyQr >= 0 ? anyQr : 0;
  }, [activeOrder, accounts]);

  const activeAcc = accounts[selectedIdx] || accounts[defaultIndex] || null;
  const amount = Number(activeOrder?.totalAmount || 0);

  const dynamicInfo = useMemo(() => {
    if (!activeAcc?.qrPayload) return null;
    return buildDynamicPaymentQr(activeAcc.qrPayload, {
      amount,
      billNumber: activeOrder?.orderCode,
    });
  }, [activeAcc, amount, activeOrder?.orderCode]);

  useEffect(() => {
    if (!dynamicInfo?.payload) return undefined;
    let mounted = true;
    generateQrDataUrl(dynamicInfo.payload, 240)
      .then((url) => {
        if (mounted) setQrUrl(url);
      })
      .catch(() => {
        if (mounted) setQrUrl('');
      });
    return () => {
      mounted = false;
    };
  }, [dynamicInfo]);

  const effectiveQrUrl = dynamicInfo?.payload ? qrUrl : '';

  if (!activeOrder) return null;

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(String(text));
      onCopied('Account number copied!');
    } catch {
      onCopied('Could not copy automatically.');
    }
  };

  const handleDownloadPng = async () => {
    if (!effectiveQrUrl) return;
    let downloadHref = effectiveQrUrl;
    if (dynamicInfo?.payload) {
      try {
        downloadHref = await createBrandedPaymentQrPng({
          qrPayloadText: dynamicInfo.payload,
          storeName: 'Raees Khan Khyber Shinwari Tikka',
          bankLabel:
            activeAcc?.bankName || ACCOUNT_TITLES[activeAcc?.type] || activeAcc?.type || 'Online',
          accountTitle: activeAcc?.accountTitle || '',
          accountNumber: activeAcc?.accountNumber || '',
          amount: Number(dynamicInfo.amount || amount),
          orderCode: activeOrder.orderCode,
          compatHint: dynamicInfo.compatHint || '',
        });
      } catch {
        downloadHref = effectiveQrUrl;
      }
    }
    const a = document.createElement('a');
    a.href = downloadHref;
    a.download = `KST-${activeOrder.orderCode}-Payment-QR.png`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  const handleSubmitChoice = async () => {
    const cleanCode = String(localCode || tableCode || '').trim();
    if (cleanCode.length !== 4) {
      setErrorMsg('Please enter the 4-digit table code from your waiter.');
      return;
    }

    setSaving(true);
    setErrorMsg('');
    try {
      const formData = new FormData();
      formData.append('code', cleanCode);
      formData.append('method', method);
      if (method === 'online' && activeAcc) {
        formData.append('accountType', activeAcc.type || '');
        formData.append(
          'accountLabel',
          activeAcc.bankName || ACCOUNT_TITLES[activeAcc.type] || activeAcc.type || ''
        );
        if (transactionId.trim()) {
          formData.append('transactionId', transactionId.trim());
        }
        if (proofFile) {
          formData.append('paymentScreenshot', proofFile);
        }
      }

      await submitTablePaymentChoiceApi(tableId, formData);
      if (onChangeCode && cleanCode !== tableCode) {
        onChangeCode(cleanCode);
      }
      onSubmitted?.();
    } catch (err) {
      setErrorMsg(err?.response?.data?.message || 'Could not send payment choice.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="qr-backdrop" onClick={onClose}>
      <div
        className="qr-modal-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Pay Bill"
      >
        <div className="qr-sheet-head">
          <div>
            <h3>Pay Bill · #{activeOrder.orderCode}</h3>
            <small>Select how you would like to pay</small>
          </div>
          <button type="button" className="qr-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="qr-sheet-body">
          {/* 3 Simple Payment Method Options */}
          <div className="qr-pay-method-tabs">
            <button
              type="button"
              className={`qr-pay-method-btn ${method === 'cash' ? 'active' : ''}`}
              onClick={() => {
                setMethod('cash');
                setErrorMsg('');
              }}
            >
              <Banknote size={16} />
              <span>Cash</span>
            </button>
            <button
              type="button"
              className={`qr-pay-method-btn ${method === 'card' ? 'active' : ''}`}
              onClick={() => {
                setMethod('card');
                setErrorMsg('');
              }}
            >
              <CreditCard size={16} />
              <span>Card</span>
            </button>
            <button
              type="button"
              className={`qr-pay-method-btn ${method === 'online' ? 'active' : ''}`}
              onClick={() => {
                setMethod('online');
                setErrorMsg('');
              }}
            >
              <Smartphone size={16} />
              <span>Online</span>
            </button>
          </div>

          {/* Total Bill Shown Once Method is Selected */}
          <div className="qr-pay-total-banner">
            <span>Total Bill Amount</span>
            <strong>Rs. {amount.toLocaleString()}</strong>
          </div>

          {/* Compact Receipt / Items Summary */}
          {(activeOrder.items || []).length > 0 && (
            <div className="qr-pay-receipt-box">
              <div className="qr-pay-receipt-brand">
                Raees Khan Khyber Shinwari Tikka
              </div>
              <div className="qr-pay-receipt-head">
                <span>Order #{activeOrder.orderCode}</span>
                <span>{(activeOrder.items || []).reduce((s, i) => s + Number(i.qty || 1), 0)} item(s)</span>
              </div>
              <ul className="qr-pay-receipt-list">
                {(activeOrder.items || []).map((it, idx) => {
                  const linePrice = Number(
                    it.lineTotal ?? Number(it.unitPrice || 0) * Number(it.qty || 1)
                  );
                  return (
                    <li key={idx}>
                      <span>
                        {it.qty}× {it.name}
                        {it.variantName ? ` (${it.variantName})` : ''}
                      </span>
                      <strong>Rs. {linePrice.toLocaleString()}</strong>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}

          {method === 'cash' && (
            <div className="qr-pay-info-box">
              <Banknote size={22} color="#15803d" />
              <div>
                <strong>Pay with Cash</strong>
                <p>Our waiter will come to your table to collect the cash payment.</p>
              </div>
            </div>
          )}

          {method === 'card' && (
            <div className="qr-pay-info-box">
              <CreditCard size={22} color="#1d4ed8" />
              <div>
                <strong>Pay by Card</strong>
                <p>
                  Please wait for the waiter — they will bring the card machine to your
                  table.
                </p>
              </div>
            </div>
          )}

          {method === 'online' && (
            <>
              {accounts.length > 1 && (
                <div className="qr-chip-row">
                  {accounts.map((acc, idx) => (
                    <button
                      key={acc._id || acc.accountNumber}
                      type="button"
                      className={`qr-chip-btn ${
                        (selectedIdx < accounts.length ? selectedIdx : defaultIndex) === idx
                          ? 'active'
                          : ''
                      }`}
                      onClick={() => setSelectedIdx(idx)}
                    >
                      {acc.bankName || ACCOUNT_TITLES[acc.type] || acc.type}
                    </button>
                  ))}
                </div>
              )}

              {activeAcc ? (
                <div className="qr-pay-acc-card">
                  <div className="qr-pay-acc-head">
                    <strong>
                      {activeAcc.bankName || ACCOUNT_TITLES[activeAcc.type] || activeAcc.type}
                    </strong>
                    <span>{activeAcc.accountTitle}</span>
                  </div>

                  <div className="qr-pay-num-box">
                    <code>{activeAcc.accountNumber}</code>
                    <button
                      type="button"
                      className="qr-mini-btn"
                      onClick={() => handleCopy(activeAcc.accountNumber)}
                    >
                      <Copy size={13} /> Copy Number
                    </button>
                  </div>

                  {effectiveQrUrl && (
                    <div className="qr-pay-qr-wrap">
                      <span className="qr-pay-qr-brand">
                        Raees Khan Khyber Shinwari Tikka
                      </span>
                      <img src={effectiveQrUrl} alt="Raees Khan Khyber Shinwari Tikka Payment QR Code" />
                      {dynamicInfo?.isDynamic && (
                        <small style={{ color: '#15803d', fontWeight: 700 }}>
                          Amount-locked QR: Rs. {Number(dynamicInfo.amount || amount).toLocaleString()}
                        </small>
                      )}
                      {dynamicInfo?.compatHint && <small>{dynamicInfo.compatHint}</small>}
                      <button
                        type="button"
                        className="qr-mini-btn dark"
                        onClick={handleDownloadPng}
                      >
                        <Download size={13} /> Download QR (PNG)
                      </button>
                    </div>
                  )}

                  {activeAcc.qrNote && <p className="qr-pay-note">{activeAcc.qrNote}</p>}
                </div>
              ) : (
                <div className="qr-empty-card">
                  No online QR account configured. Please pay by Cash or Card.
                </div>
              )}

              {/* Optional Payment Proof Upload */}
              <div className="qr-proof-box">
                <span className="qr-proof-title">Payment Proof (Optional)</span>
                <label className="qr-proof-upload-btn">
                  <Upload size={14} />
                  <span>
                    {proofFile
                      ? proofFile.name
                      : activeOrder?.qrPaymentChoice?.proofUrl
                      ? 'Screenshot already uploaded (tap to replace)'
                      : 'Upload Payment Screenshot'}
                  </span>
                  <input
                    type="file"
                    accept="image/*"
                    hidden
                    onChange={(e) => {
                      const f = e.target.files?.[0] || null;
                      setProofFile(f);
                    }}
                  />
                </label>
                <input
                  type="text"
                  className="qr-proof-tid-input"
                  placeholder="Transaction / TID number (optional)"
                  value={transactionId}
                  onChange={(e) => setTransactionId(e.target.value)}
                />
              </div>
            </>
          )}

          {!hasSavedCode && (
            <div className="qr-code-box" style={{ marginTop: 10 }}>
              <label>
                <Lock size={13} /> 4-Digit Table Code
              </label>
              <PinBoxInput
                value={localCode}
                onChange={(v) => {
                  setLocalCode(v);
                  setErrorMsg('');
                }}
              />
            </div>
          )}

          {errorMsg && <div className="qr-error-msg">{errorMsg}</div>}

          <button
            type="button"
            className="qr-submit-btn"
            style={{ width: '100%', marginTop: 10 }}
            disabled={saving}
            onClick={handleSubmitChoice}
          >
            <Check size={16} />
            {saving
              ? 'Sending to Staff...'
              : method === 'online'
              ? 'Send Payment Choice & Proof'
              : `Confirm ${method === 'card' ? 'Card' : 'Cash'} Payment`}
          </button>

          <p className="qr-pay-disclaimer">
            Staff will verify and confirm your payment at the counter.
          </p>
        </div>
      </div>
    </div>
  );
}
