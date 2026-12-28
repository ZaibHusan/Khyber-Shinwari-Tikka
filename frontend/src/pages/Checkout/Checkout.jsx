import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Bike,
  Store,
  Utensils,
  Banknote,
  Wallet,
  Building2,
  Smartphone,
  Copy,
  Check,
  UploadCloud,
  Plus,
  Minus,
  Trash2,
  Receipt,
  ShoppingBag,
  AlertCircle,
  Loader2,
  Lock,
  MessageCircle,
  Phone,
} from 'lucide-react';
import Navbar from '../../components/Navbar/Navbar';
import LocationModal from '../../components/LocationModal/LocationModal';
import Footer from '../../components/Footer/Footer';
import SeoHead from '../../components/SeoHead/SeoHead';
import { useCheckout } from '../../hooks/useCheckout';
import './Checkout.css';

const ACCOUNT_LABELS = {
  easypaisa: 'Easypaisa',
  jazzcash: 'JazzCash',
  bank: 'Bank Transfer',
};

export default function Checkout() {
  const {
    settings,
    cart,
    orderType,
    area,
    paymentAccounts,
    subtotal,
    effectiveDeliveryFee,
    taxInfo,
    grandTotal,
    isStoreClosed,
    codEnabled,
    codOverLimit,
    maxCodAmount,
    isCodAllowed,
    name,
    setName,
    phone,
    setPhone,
    address,
    setAddress,
    notes,
    setNotes,
    pickupTime,
    setPickupTime,
    localTable,
    setLocalTable,
    paymentMethod,
    setPaymentMethod,
    transactionId,
    setTransactionId,
    screenshotFile,
    setScreenshotFile,
    recognizedHint,
    phoneLock,
    pinInput,
    setPinInput,
    pinLoading,
    pinError,
    setPinError,
    handleUnlockPin,
    submitting,
    formError,
    handlePhoneBlur,
    handlePlaceOrder,
    handleOrderViaWhatsapp,
    openLocationPicker,
    changeQty,
    removeItem,
  } = useCheckout();

  const [copiedKey, setCopiedKey] = useState('');

  const screenshotPreviewUrl = useMemo(() => {
    if (!screenshotFile) return '';
    return URL.createObjectURL(screenshotFile);
  }, [screenshotFile]);

  const handleCopy = (val, key) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(val).catch(() => {});
    }
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(''), 1800);
  };

  const selectedAccount = paymentAccounts.find(
    (acc) => acc.type === paymentMethod
  );

  const rawSupportWa = (settings?.whatsapp || settings?.phone || '03339585884').replace(
    /\D/g,
    ''
  );
  const supportWaNumber = rawSupportWa.startsWith('0')
    ? `92${rawSupportWa.slice(1)}`
    : rawSupportWa;
  const resetPinWaHref = `https://wa.me/${supportWaNumber}?text=${encodeURIComponent(
    phone.trim()
      ? `Assalam-o-Alaikum Raees Khan Khyber Shinwari Tikka! Please reset the 4-digit PIN for my account number: ${phone.trim()}.`
      : 'Assalam-o-Alaikum Raees Khan Khyber Shinwari Tikka! Please reset my 4-digit account PIN on shinwaritikka.com.'
  )}`;
  const contactSupportWaHref = `https://wa.me/${supportWaNumber}?text=${encodeURIComponent(
    phone.trim()
      ? `Assalam-o-Alaikum Raees Khan Khyber Shinwari Tikka! My number (${phone.trim()}) is already linked to another phone. Please help me unlock it on my new device.`
      : 'Assalam-o-Alaikum Raees Khan Khyber Shinwari Tikka! Please help me unlock my account on shinwaritikka.com.'
  )}`;
  const blockedWaHref = `https://wa.me/${supportWaNumber}?text=${encodeURIComponent(
    phone.trim()
      ? `Assalam-o-Alaikum Raees Khan Khyber Shinwari Tikka! My number (${phone.trim()}) is showing blocked. Please review and unblock my account.`
      : 'Assalam-o-Alaikum Raees Khan Khyber Shinwari Tikka! My number is showing blocked. Please help unblock my account.'
  )}`;
  const supportTelNumber = (settings?.phone || settings?.whatsapp || '03339585884').replace(
    /[^\d+]/g,
    ''
  );

  const ModeIcon =
    orderType === 'takeaway' ? Store : orderType === 'dine_in' ? Utensils : Bike;
  const modeBadgeText =
    orderType === 'takeaway'
      ? 'Pick-Up Order'
      : orderType === 'dine_in'
        ? 'Dine-In Order'
        : 'Delivery Order';

  const showWebsiteOrderBtn = settings?.enableWebsiteOrder !== false;
  const showWhatsappOrderBtn = settings?.enableWhatsappOrder !== false;

  return (
    <div className="kst_co_page">
      <SeoHead
        title="Checkout"
        description="Complete your Raees Khan Khyber Shinwari Tikka order."
        canonicalPath="/checkout"
        noindex
      />
      <Navbar />

      <main className="kst_co_container">
        <div className="kst_co_header_row">
          <Link to="/" className="kst_co_back_icon" aria-label="Back to menu">
            <ArrowLeft size={19} />
          </Link>
          <h1 className="kst_co_page_title">Checkout</h1>
        </div>

        {/* Store Closed Alert */}
        {isStoreClosed && (
          <div className="kst_co_closed_alert" role="alert">
            <AlertCircle size={18} />
            <span>
              {settings?.closedMessage ||
                'Sorry, the restaurant is currently closed and not accepting orders.'}
            </span>
          </div>
        )}

        {/* Order Type Info Pill (Melting Spot Style) */}
        <div className="kst_co_mode_banner">
          <div className="kst_co_mode_left">
            <span className="kst_co_mode_ico">
              <ModeIcon size={20} />
            </span>
            <div>
              <p className="kst_co_mode_line">
                This is a <span className="kst_co_mode_pill">{modeBadgeText}</span>
              </p>
              <small>
                {orderType === 'delivery'
                  ? area
                    ? `Delivering to ${area} — just one last step, enter your details.`
                    : 'Please select your Peshawar delivery area first.'
                  : 'Just one last step, please enter your details.'}
              </small>
            </div>
          </div>
          <button
            type="button"
            className="kst_co_change_btn"
            onClick={openLocationPicker}
          >
            {area || orderType !== 'delivery' ? 'Change' : 'Select Area'}
          </button>
        </div>

        <form
          className="kst_co_layout"
          onSubmit={
            showWebsiteOrderBtn
              ? handlePlaceOrder
              : showWhatsappOrderBtn
                ? handleOrderViaWhatsapp
                : (e) => e.preventDefault()
          }
          noValidate
        >
          {/* LEFT COLUMN: Simple Customer Details & Payment */}
          <div className="kst_co_left">
            <section className="kst_co_card">
              <div className="kst_co_form_stack">
                <label className="kst_co_field">
                  <div className="kst_co_label_row">
                    <span>Full Name</span>
                    <em className="kst_co_req">*Required</em>
                  </div>
                  <input
                    type="text"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Full Name"
                    required
                  />
                </label>

                <label className="kst_co_field">
                  <div className="kst_co_label_row">
                    <span>Mobile Number</span>
                    <em className="kst_co_req">*Required</em>
                  </div>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    onBlur={handlePhoneBlur}
                    placeholder="03xx-xxxxxxx"
                    required
                  />
                  {recognizedHint && (
                    <span className="kst_co_welcome">{recognizedHint}</span>
                  )}
                </label>

                {phoneLock?.status && phoneLock.status !== 'ok' && (
                  <div
                    className={`kst_co_pin_gate ${
                      phoneLock.status === 'blocked' ? 'is-blocked' : ''
                    }`}
                  >
                    <div className="kst_co_pin_gate_head">
                      {phoneLock.status === 'blocked' ? (
                        <AlertCircle size={16} />
                      ) : (
                        <Lock size={15} />
                      )}
                      <strong>
                        {phoneLock.status === 'blocked'
                          ? 'Your Number Is Blocked'
                          : phoneLock.status === 'needs_pin'
                            ? 'Existing Account Found — Enter 4-Digit PIN'
                            : phoneLock.status === 'needs_set_pin'
                              ? 'PIN Reset Approved — Set New 4-Digit PIN'
                              : 'Account Exists on Another Device'}
                      </strong>
                    </div>

                    {phoneLock.status === 'blocked' ? (
                      <>
                        <p className="kst_co_pin_gate_desc">
                          This mobile number is currently blocked from ordering. Please contact the
                          restaurant on WhatsApp or call us directly so our team can unblock you.
                        </p>
                        <div className="kst_co_blocked_actions">
                          <a
                            href={blockedWaHref}
                            target="_blank"
                            rel="noreferrer"
                            className="kst_co_pin_wa_btn"
                          >
                            <MessageCircle size={15} /> Contact on WhatsApp
                          </a>
                          <a
                            href={`tel:${supportTelNumber}`}
                            className="kst_co_pin_call_btn"
                          >
                            <Phone size={15} /> Call {settings?.phone || '0333-9585884'}
                          </a>
                        </div>
                      </>
                    ) : phoneLock.status === 'locked_other_device' ? (
                      <>
                        <p className="kst_co_pin_gate_desc">
                          This mobile number already has an account on another phone without a PIN.
                          Please contact us on WhatsApp to unlock it, or enter a different mobile
                          number to place your order.
                        </p>
                        <a
                          href={contactSupportWaHref}
                          target="_blank"
                          rel="noreferrer"
                          className="kst_co_pin_wa_btn"
                        >
                          <MessageCircle size={15} /> Contact on WhatsApp
                        </a>
                      </>
                    ) : (
                      <>
                        <p className="kst_co_pin_gate_desc">
                          {phoneLock.status === 'needs_pin'
                            ? 'This number is already registered. Enter your 4-digit PIN to unlock your account before placing your order.'
                            : 'Your PIN was reset by the restaurant. Enter a new 4-digit PIN to unlock your account and place your order.'}
                        </p>
                        <div className="kst_co_pin_gate_row">
                          <input
                            type="tel"
                            inputMode="numeric"
                            maxLength={4}
                            value={pinInput}
                            onChange={(e) => {
                              setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                              if (pinError) setPinError('');
                            }}
                            placeholder="4-digit PIN"
                            aria-label="4-digit PIN"
                          />
                          <button
                            type="button"
                            className="kst_co_pin_unlock_btn"
                            onClick={handleUnlockPin}
                            disabled={pinLoading || pinInput.length !== 4}
                          >
                            {pinLoading
                              ? 'Checking...'
                              : phoneLock.status === 'needs_set_pin'
                                ? 'Save PIN'
                                : 'Unlock'}
                          </button>
                        </div>
                        {pinError && <p className="kst_co_pin_gate_err">{pinError}</p>}
                        {phoneLock.status === 'needs_pin' && (
                          <div className="kst_co_pin_forgot_row">
                            <small className="kst_co_pin_gate_hint">
                              Forgot PIN? Reset via WhatsApp or use a different mobile number.
                            </small>
                            <a
                              href={resetPinWaHref}
                              target="_blank"
                              rel="noreferrer"
                              className="kst_co_pin_wa_btn"
                            >
                              <MessageCircle size={15} /> Reset PIN on WhatsApp
                            </a>
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}

                {orderType === 'delivery' && (
                  <label className="kst_co_field">
                    <div className="kst_co_label_row">
                      <span>Delivery Address</span>
                      <em className="kst_co_req">*Required</em>
                    </div>
                    <div className="kst_co_addr_group">
                      <input
                        type="text"
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="House #, Street #, Sector / Landmark"
                        required
                      />
                      <button
                        type="button"
                        className="kst_co_area_strip"
                        onClick={openLocationPicker}
                      >
                        {area ? `${area} · Peshawar` : 'Tap to choose Peshawar area'}
                      </button>
                    </div>
                  </label>
                )}

                {orderType === 'takeaway' && (
                  <div className="kst_co_field">
                    <div className="kst_co_label_row">
                      <span>When will you pick up? (Optional)</span>
                    </div>
                    <div className="kst_co_pickup_chips">
                      {['In 15–20 mins', 'In 30 mins', 'In 45 mins', 'In 1 hour'].map(
                        (opt) => (
                          <button
                            key={opt}
                            type="button"
                            className={`kst_co_pickup_chip ${
                              pickupTime === opt ? 'is-selected' : ''
                            }`}
                            onClick={() =>
                              setPickupTime(pickupTime === opt ? '' : opt)
                            }
                          >
                            {opt}
                          </button>
                        )
                      )}
                    </div>
                    <input
                      type="text"
                      maxLength={60}
                      value={pickupTime}
                      onChange={(e) => setPickupTime(e.target.value)}
                      placeholder="Or type exact time (e.g. 8:30 PM) so kitchen prepares fresh"
                    />
                  </div>
                )}

                {orderType === 'dine_in' && (
                  <label className="kst_co_field">
                    <div className="kst_co_label_row">
                      <span>Table Number</span>
                      <em className="kst_co_req">*Required</em>
                    </div>
                    <input
                      type="text"
                      value={localTable}
                      onChange={(e) => setLocalTable(e.target.value)}
                      placeholder="e.g., Table 4"
                      required
                    />
                  </label>
                )}

                <label className="kst_co_field">
                  <div className="kst_co_label_row">
                    <span>Delivery / Cooking Instructions</span>
                  </div>
                  <input
                    type="text"
                    maxLength={300}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Any special instructions for the kitchen or rider"
                  />
                </label>
              </div>
            </section>

            {/* Payment Information Tiles */}
            <section className="kst_co_card">
              <h2 className="kst_co_sec_title">Payment Information</h2>

              <div className="kst_co_pay_tiles">
                <button
                  type="button"
                  disabled={!isCodAllowed}
                  className={`kst_co_pay_tile ${
                    paymentMethod === 'cod' ? 'is-selected' : ''
                  }`}
                  onClick={() => setPaymentMethod('cod')}
                >
                  {paymentMethod === 'cod' && (
                    <span className="kst_co_tile_check">
                      <Check size={11} strokeWidth={3} />
                    </span>
                  )}
                  <span className="kst_co_tile_ico is-cod">
                    <Banknote size={20} />
                  </span>
                  <strong>Cash on Delivery</strong>
                </button>

                {paymentAccounts.map((acc) => {
                  const selected = paymentMethod === acc.type;
                  const Icon =
                    acc.type === 'bank'
                      ? Building2
                      : acc.type === 'easypaisa' || acc.type === 'jazzcash'
                        ? Smartphone
                        : Wallet;
                  const iconToneClass =
                    acc.type === 'easypaisa'
                      ? 'is-ep'
                      : acc.type === 'jazzcash'
                        ? 'is-jc'
                        : 'is-bank';
                  return (
                    <button
                      key={acc._id || acc.type}
                      type="button"
                      className={`kst_co_pay_tile ${selected ? 'is-selected' : ''}`}
                      onClick={() => setPaymentMethod(acc.type)}
                    >
                      {selected && (
                        <span className="kst_co_tile_check">
                          <Check size={11} strokeWidth={3} />
                        </span>
                      )}
                      <span className={`kst_co_tile_ico ${iconToneClass}`}>
                        <Icon size={20} />
                      </span>
                      <strong>
                        {acc.bankName || ACCOUNT_LABELS[acc.type] || acc.type}
                      </strong>
                    </button>
                  );
                })}
              </div>

              {!codEnabled && (
                <p className="kst_co_cod_note">
                  Cash on Delivery is currently turned off. Please select an online transfer option.
                </p>
              )}

              {codEnabled && codOverLimit && (
                <p className="kst_co_cod_note">
                  Orders above Rs. {maxCodAmount.toLocaleString()} require Easypaisa, JazzCash, or Bank transfer.
                </p>
              )}

              {/* Selected Online Account Details + Screenshot/TID */}
              {paymentMethod !== 'cod' && selectedAccount && (
                <div className="kst_co_wallet_box">
                  <div className="kst_co_wallet_head">
                    <small>
                      {selectedAccount.bankName ||
                        ACCOUNT_LABELS[selectedAccount.type]}{' '}
                      Account
                    </small>
                    <strong>Account Title: {selectedAccount.accountTitle}</strong>
                  </div>

                  <div className="kst_co_acc_copy_row">
                    <div className="kst_co_acc_num_wrap">
                      <span className="kst_co_acc_label">Account / Mobile Number</span>
                      <p className="kst_co_acc_num">
                        {selectedAccount.accountNumber}
                      </p>
                    </div>
                    <button
                      type="button"
                      className="kst_co_copy_btn"
                      onClick={() =>
                        handleCopy(
                          selectedAccount.accountNumber,
                          selectedAccount.type
                        )
                      }
                    >
                      {copiedKey === selectedAccount.type ? (
                        <>
                          <Check size={14} /> Number Copied
                        </>
                      ) : (
                        <>
                          <Copy size={14} /> Copy Number
                        </>
                      )}
                    </button>
                  </div>

                  <div className="kst_co_wallet_inputs">
                    {/* 1. Primary: Unmistakable Screenshot Upload Card */}
                    {screenshotPreviewUrl ? (
                      <div className="kst_co_preview_card">
                        <img
                          src={screenshotPreviewUrl}
                          alt="Payment proof preview"
                          className="kst_co_preview_img"
                        />
                        <div className="kst_co_preview_meta">
                          <span className="kst_co_preview_ok">
                            <Check size={12} strokeWidth={3} /> Screenshot Attached
                          </span>
                          <strong>{screenshotFile?.name}</strong>
                          <div className="kst_co_preview_actions">
                            <label className="kst_co_change_link">
                              Change Photo
                              <input
                                type="file"
                                accept="image/*"
                                hidden
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) setScreenshotFile(file);
                                }}
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => setScreenshotFile(null)}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <label className="kst_co_upload_box">
                        <span className="kst_co_upload_icon">
                          <UploadCloud size={22} />
                        </span>
                        <div className="kst_co_upload_text">
                          <div className="kst_co_upload_title_row">
                            <strong>Upload Payment Screenshot</strong>
                            <span className="kst_co_rec_pill">Recommended</span>
                          </div>
                          <span>
                            Tap here to pick screenshot from your gallery
                          </span>
                        </div>
                        <span className="kst_co_upload_cta">Choose Photo</span>
                        <input
                          type="file"
                          accept="image/*"
                          hidden
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) setScreenshotFile(file);
                          }}
                        />
                      </label>
                    )}

                    {/* 2. Secondary: Optional Transaction ID */}
                    <div className="kst_co_tid_wrap">
                      <label className="kst_co_tid_label" htmlFor="kst_tid_input">
                        Or enter Transaction ID / TID <span>(Optional)</span>
                      </label>
                      <input
                        id="kst_tid_input"
                        type="text"
                        value={transactionId}
                        onChange={(e) => setTransactionId(e.target.value)}
                        placeholder="e.g. 1234567890"
                      />
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>

          {/* RIGHT COLUMN: Simple Clean Summary & Black Place Order Button */}
          <aside className="kst_co_right">
            <div className="kst_co_card kst_co_summary_sticky">
              {cart.length === 0 ? (
                <div className="kst_co_empty_box">
                  <ShoppingBag size={36} strokeWidth={1.5} />
                  <p>Your cart is empty.</p>
                  <Link to="/" className="kst_co_browse_btn">
                    Browse Menu
                  </Link>
                </div>
              ) : (
                <div className="kst_co_items">
                  {cart.map((item) => {
                    const baseTitle = item.title.split(' (')[0];
                    return (
                      <div key={item.id} className="kst_co_item_card">
                        <img src={item.image} alt={baseTitle} />
                        <div className="kst_co_item_info">
                          <strong>
                            {item.qty}x {baseTitle}
                          </strong>
                          {item.variantName && (
                            <span className="kst_co_item_pill">
                              {item.variantName}
                            </span>
                          )}
                          <p className="kst_co_item_price">
                            Rs. {(item.priceValue * item.qty).toLocaleString()}
                          </p>
                        </div>
                        <div className="kst_co_qty_ctrl">
                          <button
                            type="button"
                            onClick={() =>
                              item.qty === 1
                                ? removeItem(item.id)
                                : changeQty(item.id, -1)
                            }
                            aria-label="Decrease quantity"
                          >
                            {item.qty === 1 ? (
                              <Trash2 size={13} />
                            ) : (
                              <Minus size={13} />
                            )}
                          </button>
                          <span>{item.qty}</span>
                          <button
                            type="button"
                            onClick={() => changeQty(item.id, 1)}
                            aria-label="Increase quantity"
                          >
                            <Plus size={13} />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="kst_co_totals_box">
                <div className="kst_co_tot_row">
                  <span>
                    <Receipt size={14} /> Total
                  </span>
                  <strong>Rs. {subtotal.toLocaleString()}</strong>
                </div>
                {orderType === 'delivery' && effectiveDeliveryFee > 0 && (
                  <div className="kst_co_tot_row">
                    <span>Delivery Fee</span>
                    <strong>Rs. {effectiveDeliveryFee.toLocaleString()}</strong>
                  </div>
                )}
                {taxInfo?.showBreakdown && taxInfo?.taxAmount > 0 && (
                  <div className="kst_co_tot_row">
                    <span>
                      GST / KPRA Tax ({taxInfo.taxRate}%
                      {taxInfo.taxMode === 'inclusive' ? ' incl.' : ''})
                    </span>
                    <strong>Rs. {taxInfo.taxAmount.toLocaleString()}</strong>
                  </div>
                )}
                <div className="kst_co_tot_grand">
                  <strong>Grand Total</strong>
                  <strong>Rs. {grandTotal.toLocaleString()}</strong>
                </div>
              </div>

              {(effectiveDeliveryFee === 0 || orderType !== 'delivery') && (
                <div className="kst_co_free_banner">
                  <Bike size={15} />
                  <span>
                    {orderType === 'delivery'
                      ? 'Free Delivery!'
                      : 'Zero Delivery Fee!'}
                  </span>
                </div>
              )}

              {formError && <p className="kst_co_form_error">{formError}</p>}

              {showWebsiteOrderBtn && (
                <button
                  type="submit"
                  className="kst_co_place_btn"
                  disabled={
                    submitting ||
                    isStoreClosed ||
                    cart.length === 0 ||
                    (phoneLock?.status && phoneLock.status !== 'ok')
                  }
                >
                  {submitting ? (
                    <>
                      <Loader2 size={17} className="kst_spin" /> Placing Order...
                    </>
                  ) : phoneLock?.status === 'blocked' ? (
                    <>
                      <AlertCircle size={17} /> Number Blocked — Contact Restaurant
                    </>
                  ) : phoneLock?.status && phoneLock.status !== 'ok' ? (
                    <>
                      <Lock size={16} /> Unlock Account Above to Order
                    </>
                  ) : (
                    <>
                      <ShoppingBag size={17} /> Place Order
                    </>
                  )}
                </button>
              )}

              {showWebsiteOrderBtn && showWhatsappOrderBtn && (
                <div className="kst_co_or_divider">
                  <span>OR</span>
                </div>
              )}

              {showWhatsappOrderBtn && (
                <button
                  type="button"
                  className="kst_co_wa_order_btn"
                  onClick={handleOrderViaWhatsapp}
                  disabled={
                    submitting ||
                    isStoreClosed ||
                    cart.length === 0 ||
                    (phoneLock?.status && phoneLock.status !== 'ok')
                  }
                >
                  <MessageCircle size={17} />
                  {submitting
                    ? 'Preparing WhatsApp Order...'
                    : 'Place Order Through WhatsApp'}
                </button>
              )}

              {!showWebsiteOrderBtn && !showWhatsappOrderBtn && (
                <div className="kst_co_closed_alert" role="alert" style={{ marginTop: 6 }}>
                  <AlertCircle size={16} />
                  <span>Online ordering is currently paused by the restaurant.</span>
                </div>
              )}

              <Link to="/" className="kst_co_continue_link">
                <ArrowLeft size={14} /> continue to add more items
              </Link>
            </div>
          </aside>
        </form>
      </main>

      <Footer />
      <LocationModal />
    </div>
  );
}
