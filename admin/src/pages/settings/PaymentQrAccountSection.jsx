import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  QrCode,
  Upload,
  CheckCircle2,
  AlertCircle,
  Copy,
  Download,
  Wand2,
  Trash2,
} from 'lucide-react';
import {
  EASYPAISA_IBAN_RE,
  inspectPaymentQr,
  buildEasypaisaP2pQrFromIban,
  buildDynamicPaymentQr,
  decodeQrFromImageFile,
  createPaymentPosterDataUrl,
} from '../../utils/paymentQr';

export default function PaymentQrAccountSection({ account, idx, onUpdateAccount }) {
  const [showRawInput, setShowRawInput] = useState(false);
  const [showGenerator, setShowGenerator] = useState(false);
  const [decodeBusy, setDecodeBusy] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState({ type: '', text: '' });

  const [testAmount, setTestAmount] = useState('15');
  const [testQrImg, setTestQrImg] = useState('');
  const [copiedText, setCopiedText] = useState(false);

  const inspection = useMemo(() => inspectPaymentQr(account.qrPayload), [account.qrPayload]);

  const dynamicPreview = useMemo(() => {
    if (!inspection.valid || !showGenerator) return null;
    return buildDynamicPaymentQr(account.qrPayload, {
      amount: Number(testAmount || 0),
    });
  }, [inspection.valid, showGenerator, account.qrPayload, testAmount]);

  useEffect(() => {
    if (!dynamicPreview?.payload) return undefined;
    let active = true;
    QRCode.toDataURL(dynamicPreview.payload, {
      width: 210,
      margin: 2,
      color: { dark: '#141414', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setTestQrImg(url);
      })
      .catch(() => {
        if (active) setTestQrImg('');
      });

    return () => {
      active = false;
    };
  }, [dynamicPreview?.payload]);

  const visibleTestQrImg = dynamicPreview?.payload ? testQrImg : '';

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setDecodeBusy(true);
    setStatusFeedback({ type: '', text: '' });
    try {
      const decoded = await decodeQrFromImageFile(file);
      const check = inspectPaymentQr(decoded);
      if (!check.valid) {
        setStatusFeedback({ type: 'error', text: check.error });
        setShowRawInput(true);
        return;
      }
      onUpdateAccount(idx, 'qrPayload', decoded);
      if (!account.accountNumber.trim() && check.iban) {
        onUpdateAccount(idx, 'accountNumber', check.iban);
      }
      setStatusFeedback({ type: 'ok', text: `Loaded: ${check.formatLabel}` });
      setShowGenerator(true);
    } catch (err) {
      setStatusFeedback({
        type: 'error',
        text: err.message || 'Could not decode QR from image.',
      });
    } finally {
      setDecodeBusy(false);
    }
  };

  const handleBuildFromIban = () => {
    const res = buildEasypaisaP2pQrFromIban(account.accountNumber);
    if (res.error) {
      setStatusFeedback({ type: 'error', text: res.error });
      return;
    }
    onUpdateAccount(idx, 'qrPayload', res.payload);
    setStatusFeedback({
      type: 'ok',
      text: 'Built Easypaisa Personal QR from IBAN. Test-scan once to confirm.',
    });
    setShowGenerator(true);
  };

  const handleCopyPayload = async () => {
    if (!dynamicPreview?.payload) return;
    try {
      await navigator.clipboard.writeText(dynamicPreview.payload);
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 1800);
    } catch {
      // Ignore clipboard failure in insecure contexts
    }
  };

  const handleDownloadPoster = async () => {
    if (!dynamicPreview?.payload) return;
    const pngUrl = await createPaymentPosterDataUrl({
      qrPayloadText: dynamicPreview.payload,
      bankLabel: account.bankName || account.type,
      accountTitle: account.accountTitle,
      accountNumber: account.accountNumber,
      amount: dynamicPreview.amount,
      note: account.qrNote,
      compatHint: dynamicPreview.compatHint,
    });
    const link = document.createElement('a');
    link.href = pngUrl;
    link.download = `KST-${(account.bankName || account.type).replace(/\s+/g, '-')}-Rs${dynamicPreview.amount || 'Static'}.png`;
    link.click();
  };

  const canBuildFromIban =
    account.type === 'easypaisa' &&
    EASYPAISA_IBAN_RE.test(String(account.accountNumber || '').replace(/\s+/g, ''));

  return (
    <div className="set-qr-panel">
      <div className="set-field">
        <label>Personal / Shop Note Shown With QR (Optional)</label>
        <input
          type="text"
          maxLength={140}
          placeholder="e.g. Pay exact Rs. & share screenshot / TID at counter or WhatsApp"
          value={account.qrNote || ''}
          onChange={(e) => onUpdateAccount(idx, 'qrNote', e.target.value)}
        />
      </div>

      <div className="set-qr-toolbar">
        <label className="set-qr-upload-btn">
          <Upload size={14} />
          <span>{decodeBusy ? 'Reading QR...' : 'Upload QR Poster / Screenshot'}</span>
          <input
            type="file"
            accept="image/*"
            hidden
            disabled={decodeBusy}
            onChange={handleImageUpload}
          />
        </label>

        {canBuildFromIban && !inspection.valid && (
          <button
            type="button"
            className="set-qr-chip-btn"
            onClick={handleBuildFromIban}
          >
            <Wand2 size={13} /> Build from Easypaisa IBAN
          </button>
        )}

        <button
          type="button"
          className="set-qr-chip-btn secondary"
          onClick={() => setShowRawInput((v) => !v)}
        >
          {showRawInput ? 'Hide Raw QR Text' : 'Paste QR Text'}
        </button>

        {inspection.valid && (
          <button
            type="button"
            className={`set-qr-chip-btn ${showGenerator ? 'active' : ''}`}
            onClick={() => setShowGenerator((v) => !v)}
          >
            <QrCode size={13} /> {showGenerator ? 'Hide Amount QR' : 'Generate Amount QR'}
          </button>
        )}
      </div>

      {showRawInput && (
        <div className="set-field">
          <label>Raw Base QR Payload (000201... Raast or 000202... Easypaisa)</label>
          <input
            type="text"
            maxLength={600}
            placeholder="000201... or 000202..."
            value={account.qrPayload || ''}
            onChange={(e) => {
              setStatusFeedback({ type: '', text: '' });
              onUpdateAccount(idx, 'qrPayload', e.target.value);
            }}
          />
        </div>
      )}

      {inspection.valid ? (
        <div className="set-qr-verified">
          <div className="set-qr-verified-meta">
            <CheckCircle2 size={15} />
            <div>
              <strong>{inspection.formatLabel}</strong>
              <small>
                {[
                  inspection.merchantName && `Name: ${inspection.merchantName}`,
                  inspection.iban && `IBAN: ${inspection.iban}`,
                  inspection.tillId && `Till: ${inspection.tillId}`,
                ]
                  .filter(Boolean)
                  .join(' · ') || 'Checksum verified — ready for dynamic bill amounts'}
              </small>
            </div>
          </div>
          <button
            type="button"
            className="set-qr-clear-btn"
            onClick={() => {
              onUpdateAccount(idx, 'qrPayload', '');
              setStatusFeedback({ type: '', text: '' });
              setShowGenerator(false);
            }}
            title="Clear saved QR payload"
          >
            <Trash2 size={13} />
          </button>
        </div>
      ) : (
        (inspection.error || statusFeedback.text) && (
          <div
            className={`set-qr-feedback ${
              inspection.error || statusFeedback.type === 'error' ? 'is-err' : 'is-ok'
            }`}
          >
            <AlertCircle size={14} />
            <span>{inspection.error || statusFeedback.text}</span>
          </div>
        )
      )}

      {inspection.valid && statusFeedback.type === 'ok' && statusFeedback.text && (
        <div className="set-qr-feedback is-ok">
          <CheckCircle2 size={14} />
          <span>{statusFeedback.text}</span>
        </div>
      )}

      {inspection.valid && showGenerator && (
        <div className="set-qr-tester">
          <div className="set-qr-tester-controls">
            <div className="set-field">
              <label>Generate Exact Amount QR (Rs.)</label>
              <input
                type="number"
                min="0"
                step="1"
                value={testAmount}
                onChange={(e) => setTestAmount(e.target.value)}
                placeholder="e.g. 500"
              />
            </div>
            <div className="set-qr-presets">
              {['15', '500', '1500', '3000'].map((amt) => (
                <button
                  key={amt}
                  type="button"
                  className={`set-qr-preset ${testAmount === amt ? 'active' : ''}`}
                  onClick={() => setTestAmount(amt)}
                >
                  Rs. {Number(amt).toLocaleString()}
                </button>
              ))}
            </div>
            <p className="set-hint">{dynamicPreview?.compatHint}</p>
            <div className="set-qr-tester-btns">
              <button type="button" className="set-qr-chip-btn" onClick={handleDownloadPoster}>
                <Download size={13} /> Download QR Card PNG
              </button>
              <button
                type="button"
                className="set-qr-chip-btn secondary"
                onClick={handleCopyPayload}
              >
                <Copy size={13} /> {copiedText ? 'Copied!' : 'Copy QR String'}
              </button>
            </div>
          </div>

          {visibleTestQrImg && (
            <div className="set-qr-preview-card">
              <img src={visibleTestQrImg} alt="Generated dynamic payment QR" />
              <strong className="set-qr-amt">
                {Number(dynamicPreview?.amount || 0) > 0
                  ? `Rs. ${Number(dynamicPreview.amount).toLocaleString()}`
                  : 'Open Amount'}
              </strong>
              <span>{account.accountTitle || account.bankName || account.type}</span>
              <small>{account.accountNumber}</small>
              {account.qrNote && <em>{account.qrNote}</em>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
