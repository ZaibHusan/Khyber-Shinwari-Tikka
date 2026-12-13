import { useRef } from 'react';
import { CheckCircle2, Lock, Minus, Plus, Send, Trash2, X } from 'lucide-react';
import PinBoxInput from './PinBoxInput';

export default function CartSheet({
  open,
  tableName,
  cart,
  tableCode,
  onChangeCode,
  hasSavedCode,
  submitting,
  submitError,
  onClearError,
  onChangeQty,
  onSubmit,
  onClose,
}) {
  const lastAutoCodeRef = useRef('');

  if (!open) return null;

  const totalQty = cart.reduce((s, r) => s + r.qty, 0);

  const handlePinChange = (val) => {
    onChangeCode(val);
    if (submitError) onClearError();
    if (val.length < 4) {
      lastAutoCodeRef.current = '';
      return;
    }
    if (
      /^\d{4}$/.test(val) &&
      !hasSavedCode &&
      !submitting &&
      cart.length > 0 &&
      lastAutoCodeRef.current !== val
    ) {
      lastAutoCodeRef.current = val;
      onSubmit(val);
    }
  };

  return (
    <div className="qr-backdrop" onClick={onClose}>
      <form
        className="qr-modal-sheet"
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit();
        }}
      >
        <div className="qr-sheet-head">
          <div>
            <h3>Your Table Cart · {tableName}</h3>
            <small>Staff will confirm your dishes before sending to kitchen</small>
          </div>
          <button type="button" className="qr-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="qr-sheet-body">
          {cart.length === 0 ? (
            <div className="qr-empty-card">Your cart is empty. Add dishes from the menu!</div>
          ) : (
            <div className="qr-cart-list">
              {cart.map((row) => (
                <div key={row.sig} className="qr-cart-row">
                  <div className="qr-cart-row-left">
                    {row.image ? (
                      <img src={row.image} alt={row.title} className="qr-cart-thumb" />
                    ) : (
                      <div className="qr-cart-thumb placeholder">KST</div>
                    )}
                    <div className="qr-cart-row-info">
                      <strong>{row.title}</strong>
                      <small>
                        {[row.variantName, row.spiceLevel, ...(row.extras || [])]
                          .filter(Boolean)
                          .join(' · ') || 'Standard'}
                      </small>
                    </div>
                  </div>
                  <div className="qr-stepper">
                    <button type="button" onClick={() => onChangeQty(row.sig, -1)}>
                      {row.qty === 1 ? <Trash2 size={13} /> : <Minus size={13} />}
                    </button>
                    <span>{row.qty}</span>
                    <button type="button" onClick={() => onChangeQty(row.sig, 1)}>
                      <Plus size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="qr-field">
            <div className="qr-field-label-row">
              <label>
                <Lock size={13} />{' '}
                {hasSavedCode ? 'Table Code Verified' : 'Enter 4-Digit Table Code'}
              </label>
              {hasSavedCode && (
                <span className="qr-code-saved-pill">
                  <CheckCircle2 size={12} /> Active for this visit
                </span>
              )}
            </div>
            {!hasSavedCode && (
              <>
                <PinBoxInput
                  value={tableCode}
                  onChange={handlePinChange}
                  disabled={submitting}
                />
                <small className="qr-code-helper">
                  Enter the 4-digit code from your waiter — your order sends automatically!
                </small>
              </>
            )}
          </div>

          {submitError && <p className="qr-err-box">{submitError}</p>}
        </div>

        <div className="qr-sheet-foot">
          <button
            type="submit"
            className="qr-primary-btn"
            disabled={submitting || cart.length === 0}
          >
            <Send size={15} />
            <span>
              {submitting
                ? 'Sending to Staff...'
                : hasSavedCode
                ? `Submit ${totalQty} Item(s) to Order`
                : `Send ${totalQty} Item(s) to Staff`}
            </span>
          </button>
        </div>
      </form>
    </div>
  );
}
