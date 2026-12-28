import { useState } from 'react';
import {
  Store,
  Clock,
  MapPin,
  CreditCard,
  Phone,
  Image as ImageIcon,
  Plus,
  Trash2,
  Save,
  Upload,
  AlertCircle,
  Landmark,
  ShieldCheck,
  Mail,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import PageHeader from '../../components/PageHeader/PageHeader';
import PageSkeleton from '../../components/PageSkeleton/PageSkeleton';
import ConfirmModal from '../../components/ConfirmModal/ConfirmModal';
import Toast from '../../components/Toast/Toast';
import PaymentQrAccountSection from './PaymentQrAccountSection';
import useSettings, { DAYS_LIST } from '../../hooks/useSettings';
import './Settings.css';

export default function Settings() {
  const [activeTab, setActiveTab] = useState('store');
  const [expandedAccounts, setExpandedAccounts] = useState({});

  const {
    banners,
    loading,
    saving,
    bannerBusy,
    error,
    toast,
    clearToast,
    formError,
    isStoreOpen,
    setIsStoreOpen,
    closedMessage,
    setClosedMessage,
    hoursEnabled,
    setHoursEnabled,
    openTime,
    setOpenTime,
    closeTime,
    setCloseTime,
    openDays,
    toggleDay,
    deliveryZones,
    addDeliveryZone,
    updateDeliveryZone,
    removeDeliveryZone,
    codEnabled,
    setCodEnabled,
    maxCodAmount,
    setMaxCodAmount,
    paymentAccounts,
    addPaymentAccount,
    updatePaymentAccount,
    removePaymentAccount,
    phone,
    setPhone,
    whatsapp,
    setWhatsapp,
    enableWebsiteOrder,
    setEnableWebsiteOrder,
    enableWhatsappOrder,
    setEnableWhatsappOrder,
    emailNotifyEnabled,
    handleToggleEmailNotify,
    emailNotifyTo,
    handleEmailAddressChange,
    smtpConfigured,
    testingEmail,
    emailTestStatus,
    handleTestEmail,
    bannerPreview,
    bannerTitle,
    setBannerTitle,
    handleBannerFileChange,
    handleUploadBanner,
    deleteBannerTarget,
    setDeleteBannerTarget,
    handleConfirmDeleteBanner,
    handleSaveSettings,
    kpraEnabled,
    setKpraEnabled,
    kpraVerified,
    kpraEnableLocal,
    setKpraEnableLocal,
    kpraEnableOnline,
    setKpraEnableOnline,
    kpraCashRate,
    setKpraCashRate,
    kpraCardRate,
    setKpraCardRate,
    kpraDigitalRate,
    setKpraDigitalRate,
    kpraTaxDelivery,
    setKpraTaxDelivery,
    kpraShowBreakdown,
    setKpraShowBreakdown,
    kpraProdNtn,
    setKpraProdNtn,
    kpraProdPosId,
    setKpraProdPosId,
    kpraProdKey,
    setKpraProdKey,
    kpraProdKeyMask,
    testingKpra,
    handleTestKpra,
  } = useSettings();

  if (loading) {
    return (
      <div className="set-container">
        <PageHeader
          tag="Store Control"
          title="Store Settings"
          subtitle="Manage store gate, Peshawar delivery zones, payments, and hero banners."
        />
        <PageSkeleton variant="settings" count={1} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="set-container">
        <PageHeader
          tag="Store Control"
          title="Store Settings"
          subtitle="Manage store gate, Peshawar delivery zones, payments, and hero banners."
        />
        <div className="set-state-box">
          <AlertCircle size={28} color="#C83D2D" />
          <h3>Could not load settings</h3>
          <p className="set-error-text">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="set-container">
      <PageHeader
        tag="Store Control"
        title="Store Settings"
        subtitle="Manage store gate, Peshawar delivery zones, payments, and hero banners."
        actions={
          <button
            type="button"
            className="set-header-save-btn"
            onClick={handleSaveSettings}
            disabled={saving}
          >
            <Save size={17} />
            <span>{saving ? 'Saving...' : 'Save Settings'}</span>
          </button>
        }
      />

      {formError && (
        <div className="set-banner-alert error">
          <AlertCircle size={17} />
          <span>{formError}</span>
        </div>
      )}

      {/* Horizontal Category Tab Bar */}
      <div className="set-tabs-scroll">
        <div className="set-tabs-bar">
          <button
            type="button"
            className={`set-tab-btn ${activeTab === 'store' ? 'active' : ''}`}
            onClick={() => setActiveTab('store')}
          >
            <Store size={15} />
            <span>Store & Hours</span>
          </button>
          <button
            type="button"
            className={`set-tab-btn ${activeTab === 'delivery' ? 'active' : ''}`}
            onClick={() => setActiveTab('delivery')}
          >
            <MapPin size={15} />
            <span>Delivery Areas ({deliveryZones.length})</span>
          </button>
          <button
            type="button"
            className={`set-tab-btn ${activeTab === 'payments' ? 'active' : ''}`}
            onClick={() => setActiveTab('payments')}
          >
            <CreditCard size={15} />
            <span>Payments & COD</span>
          </button>
          <button
            type="button"
            className={`set-tab-btn ${activeTab === 'contacts' ? 'active' : ''}`}
            onClick={() => setActiveTab('contacts')}
          >
            <Phone size={15} />
            <span>Contacts</span>
          </button>
          <button
            type="button"
            className={`set-tab-btn ${activeTab === 'banners' ? 'active' : ''}`}
            onClick={() => setActiveTab('banners')}
          >
            <ImageIcon size={15} />
            <span>Hero Banners ({banners.length})</span>
          </button>
          <button
            type="button"
            className={`set-tab-btn ${activeTab === 'kpra' ? 'active' : ''}`}
            onClick={() => setActiveTab('kpra')}
          >
            <Landmark size={15} />
            <span>Tax &amp; KPRA</span>
          </button>
        </div>
      </div>

      <form className="set-content" onSubmit={handleSaveSettings}>
        {/* 1. Master Store Gate & Business Hours */}
        {activeTab === 'store' && (
        <section className="set-card">
          <div className="set-card-head">
            <div className="set-card-icon">
              <Store size={18} />
            </div>
            <div>
              <h2>Store Gate & Business Hours</h2>
              <p>Close online ordering anytime or set automatic daily timings.</p>
            </div>
          </div>

          <label className={`set-gate-toggle ${isStoreOpen ? 'open' : 'closed'}`}>
            <div>
              <strong>
                {isStoreOpen ? 'Store is OPEN for Orders' : 'Store is CLOSED (Main Gate)'}
              </strong>
              <span>
                {isStoreOpen
                  ? 'Customers can place orders on the website.'
                  : 'All website ordering is paused right now.'}
              </span>
            </div>
            <input
              type="checkbox"
              checked={isStoreOpen}
              onChange={(e) => setIsStoreOpen(e.target.checked)}
            />
          </label>

          {!isStoreOpen && (
            <div className="set-field">
              <label>Closed Message Shown to Customers</label>
              <input
                type="text"
                placeholder="e.g. We are currently closed. Orders open at 12:00 PM."
                value={closedMessage}
                onChange={(e) => setClosedMessage(e.target.value)}
              />
            </div>
          )}

          <div className="set-divider" />

          <label className="set-switch-row">
            <div className="set-switch-label">
              <Clock size={16} color="#C83D2D" />
              <div>
                <strong>Automatic Business Hours Schedule</strong>
                <span>Only accept orders during selected days & hours (Peshawar PKT)</span>
              </div>
            </div>
            <input
              type="checkbox"
              checked={hoursEnabled}
              onChange={(e) => setHoursEnabled(e.target.checked)}
            />
          </label>

          {hoursEnabled && (
            <div className="set-hours-box">
              <div className="set-row-2">
                <div className="set-field">
                  <label>Opening Time</label>
                  <input
                    type="time"
                    value={openTime}
                    onChange={(e) => setOpenTime(e.target.value)}
                  />
                </div>
                <div className="set-field">
                  <label>Closing Time</label>
                  <input
                    type="time"
                    value={closeTime}
                    onChange={(e) => setCloseTime(e.target.value)}
                  />
                </div>
              </div>

              <div className="set-field">
                <label>Open Days</label>
                <div className="set-days-row">
                  {DAYS_LIST.map((day) => {
                    const active = openDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        className={`set-day-chip ${active ? 'active' : ''}`}
                        onClick={() => toggleDay(day)}
                      >
                        {day}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </section>
        )}

        {/* 2. Peshawar Delivery Areas */}
        {activeTab === 'delivery' && (
        <section className="set-card">
          <div className="set-card-head">
            <div className="set-card-icon">
              <MapPin size={18} />
            </div>
            <div className="set-card-head-text">
              <h2>Peshawar Delivery Areas</h2>
              <p>Add areas where you deliver and set each fee (use 0 for free delivery).</p>
            </div>
            <button type="button" className="set-add-chip-btn" onClick={addDeliveryZone}>
              <Plus size={15} />
              <span>Add Area</span>
            </button>
          </div>

          {deliveryZones.length === 0 ? (
            <p className="set-empty-note">
              No delivery areas added yet. Tap <strong>Add Area</strong> to add Saddar, Hayatabad, University Road, etc.
            </p>
          ) : (
            <div className="set-list-stack">
              {deliveryZones.map((zone, idx) => (
                <div key={zone._id || idx} className="set-sub-card">
                  <div className="set-zone-grid">
                    <div className="set-field">
                      <label>Area / Town Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Hayatabad Phase 1"
                        value={zone.areaName}
                        onChange={(e) =>
                          updateDeliveryZone(idx, 'areaName', e.target.value)
                        }
                      />
                    </div>
                    <div className="set-field">
                      <label>Delivery Fee (Rs.)</label>
                      <input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={zone.deliveryFee}
                        onChange={(e) =>
                          updateDeliveryZone(idx, 'deliveryFee', e.target.value)
                        }
                      />
                    </div>
                  </div>
                  <div className="set-sub-card-foot">
                    <label className="set-mini-check">
                      <input
                        type="checkbox"
                        checked={zone.isActive !== false}
                        onChange={(e) =>
                          updateDeliveryZone(idx, 'isActive', e.target.checked)
                        }
                      />
                      <span>Active</span>
                    </label>
                    <button
                      type="button"
                      className="set-del-btn"
                      onClick={() => removeDeliveryZone(idx)}
                    >
                      <Trash2 size={14} />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        )}

        {/* 3. Payments (COD + Easypaisa / Bank Accounts) */}
        {activeTab === 'payments' && (
        <section className="set-card">
          <div className="set-card-head">
            <div className="set-card-icon">
              <CreditCard size={18} />
            </div>
            <div className="set-card-head-text">
              <h2>Payments & COD Rules</h2>
              <p>Control Cash on Delivery limit and add Easypaisa / Bank accounts.</p>
            </div>
          </div>

          <label className="set-switch-row">
            <div>
              <strong>Cash on Delivery (COD)</strong>
              <span>Allow customers to pay cash to the rider</span>
            </div>
            <input
              type="checkbox"
              checked={codEnabled}
              onChange={(e) => setCodEnabled(e.target.checked)}
            />
          </label>

          {codEnabled && (
            <div className="set-field">
              <label>Max COD Order Limit (Rs.)</label>
              <input
                type="number"
                min="0"
                placeholder="5000"
                value={maxCodAmount}
                onChange={(e) => setMaxCodAmount(e.target.value)}
              />
              <small className="set-hint">
                Orders above this amount will require Easypaisa or Bank Transfer.
              </small>
            </div>
          )}

          <div className="set-divider" />

          <div className="set-accounts-head">
            <strong>Online Payment Accounts (Max 1 Easypaisa, 1 JazzCash &amp; 1 Bank)</strong>
            <div className="set-accounts-btns">
              {[
                { type: 'easypaisa', label: 'Easypaisa' },
                { type: 'jazzcash', label: 'JazzCash' },
                { type: 'bank', label: 'Bank', secondary: true },
              ].map((btn) => {
                const exists = paymentAccounts.some((a) => a.type === btn.type);
                return (
                  <button
                    key={btn.type}
                    type="button"
                    disabled={exists}
                    className={`set-add-chip-btn ${btn.secondary ? 'secondary' : ''}`}
                    onClick={() => {
                      const added = addPaymentAccount(btn.type);
                      if (added) {
                        setExpandedAccounts((prev) => ({
                          ...prev,
                          [paymentAccounts.length]: true,
                        }));
                      }
                    }}
                  >
                    {!exists && <Plus size={14} />}
                    <span>{exists ? `${btn.label} ✓` : btn.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {paymentAccounts.length === 0 ? (
            <p className="set-empty-note">
              No online payment accounts added yet.
            </p>
          ) : (
            <div className="set-list-stack">
              {paymentAccounts.map((acc, idx) => {
                const rowKey = acc._id || idx;
                const isExpanded = Boolean(expandedAccounts[rowKey] || expandedAccounts[idx]);
                const typeTitle =
                  acc.bankName?.trim() ||
                  (acc.type === 'easypaisa'
                    ? 'Easypaisa'
                    : acc.type === 'jazzcash'
                      ? 'JazzCash'
                      : 'Bank Transfer');
                const toggleExpand = () =>
                  setExpandedAccounts((prev) => ({
                    ...prev,
                    [rowKey]: !isExpanded,
                    ...(acc._id ? {} : { [idx]: !isExpanded }),
                  }));

                return (
                  <div key={rowKey} className="set-sub-card">
                    <div className="set-acc-summary">
                      <div className="set-acc-summary-info">
                        <div className="set-acc-summary-top">
                          <strong>{typeTitle}</strong>
                          <span
                            className={`set-acc-status-pill ${
                              acc.isActive !== false ? 'is-on' : 'is-off'
                            }`}
                          >
                            {acc.isActive !== false ? 'Visible' : 'Hidden'}
                          </span>
                          {acc.qrPayload && (
                            <span className="set-acc-status-pill is-qr">QR Ready</span>
                          )}
                        </div>
                        <small>
                          {acc.accountTitle || 'No title yet'}
                          {acc.accountNumber ? ` · ${acc.accountNumber}` : ''}
                        </small>
                      </div>

                      <div className="set-acc-summary-actions">
                        <button
                          type="button"
                          className="set-more-btn"
                          onClick={toggleExpand}
                        >
                          <span>{isExpanded ? 'Hide' : 'More'}</span>
                          {isExpanded ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </button>
                        <button
                          type="button"
                          className="set-del-btn"
                          onClick={() => removePaymentAccount(idx)}
                        >
                          <Trash2 size={14} />
                          <span>Remove</span>
                        </button>
                      </div>
                    </div>

                    {isExpanded && (
                      <div className="set-acc-details-body">
                        <div className="set-acc-grid">
                          <div className="set-field">
                            <label>Type</label>
                            <select
                              value={acc.type}
                              onChange={(e) =>
                                updatePaymentAccount(idx, 'type', e.target.value)
                              }
                            >
                              <option value="easypaisa">Easypaisa</option>
                              <option value="jazzcash">JazzCash</option>
                              <option value="bank">Bank Transfer</option>
                            </select>
                          </div>
                          <div className="set-field">
                            <label>Bank / Wallet Name</label>
                            <input
                              type="text"
                              placeholder="e.g. Easypaisa or Meezan Bank"
                              value={acc.bankName}
                              onChange={(e) =>
                                updatePaymentAccount(idx, 'bankName', e.target.value)
                              }
                            />
                          </div>
                          <div className="set-field">
                            <label>Account Title</label>
                            <input
                              type="text"
                              placeholder="e.g. Raees Khan Khyber Shinwari Tikka"
                              value={acc.accountTitle}
                              onChange={(e) =>
                                updatePaymentAccount(idx, 'accountTitle', e.target.value)
                              }
                            />
                          </div>
                          <div className="set-field">
                            <label>Account / Mobile / IBAN</label>
                            <input
                              type="text"
                              placeholder="e.g. 0300-1234567"
                              value={acc.accountNumber}
                              onChange={(e) =>
                                updatePaymentAccount(idx, 'accountNumber', e.target.value)
                              }
                            />
                          </div>
                        </div>

                        <PaymentQrAccountSection
                          account={acc}
                          idx={idx}
                          onUpdateAccount={updatePaymentAccount}
                        />

                        <div className="set-sub-card-foot">
                          <label className="set-mini-check">
                            <input
                              type="checkbox"
                              checked={acc.isActive !== false}
                              onChange={(e) =>
                                updatePaymentAccount(idx, 'isActive', e.target.checked)
                              }
                            />
                            <span>Show at Checkout</span>
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
        )}

        {/* 4. Hotel Contact Numbers */}
        {activeTab === 'contacts' && (
        <section className="set-card">
          <div className="set-card-head">
            <div className="set-card-icon">
              <Phone size={18} />
            </div>
            <div>
              <h2>Hotel Contact Numbers</h2>
              <p>Shown on the website for direct calls and WhatsApp support.</p>
            </div>
          </div>

          <div className="set-row-2">
            <div className="set-field">
              <label>Direct Call Number</label>
              <input
                type="tel"
                placeholder="e.g. 0300-1234567"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
            <div className="set-field">
              <label>WhatsApp Number</label>
              <input
                type="tel"
                placeholder="e.g. 0300-1234567"
                value={whatsapp}
                onChange={(e) => setWhatsapp(e.target.value)}
              />
            </div>
          </div>

          <div
            style={{
              marginTop: 14,
              display: 'flex',
              flexDirection: 'column',
              gap: 10,
            }}
          >
            <div
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                background: '#faf8f5',
                border: '1px solid #e4dcd2',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <strong style={{ display: 'block', fontSize: 13.5, color: '#1d1a17' }}>
                  Direct Website Order Button (&quot;Place Order&quot;)
                </strong>
                <small style={{ color: '#6b6259', fontSize: 12 }}>
                  Allow customers to place orders directly into the Admin Panel without redirecting to WhatsApp.
                </small>
              </div>
              <label className="set-switch">
                <input
                  type="checkbox"
                  checked={enableWebsiteOrder}
                  onChange={(e) => setEnableWebsiteOrder(e.target.checked)}
                />
                <span className="set-slider" />
              </label>
            </div>

            <div
              style={{
                padding: '12px 14px',
                borderRadius: 12,
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 12,
              }}
            >
              <div>
                <strong style={{ display: 'block', fontSize: 13.5, color: '#166534' }}>
                  Order via WhatsApp Button
                </strong>
                <small style={{ color: '#15803d', fontSize: 12 }}>
                  Show the green &quot;Order via WhatsApp&quot; button at checkout (saves order in Admin + redirects to WhatsApp).
                </small>
              </div>
              <label className="set-switch">
                <input
                  type="checkbox"
                  checked={enableWhatsappOrder}
                  onChange={(e) => setEnableWhatsappOrder(e.target.checked)}
                />
                <span className="set-slider" />
              </label>
            </div>
          </div>

          <div
            style={{
              marginTop: 22,
              paddingTop: 18,
              borderTop: '1px solid rgba(37, 35, 33, 0.08)',
              display: 'flex',
              flexDirection: 'column',
              gap: 14,
            }}
          >
            <div className="set-card-head" style={{ marginBottom: 0 }}>
              <div className="set-card-icon">
                <Mail size={18} />
              </div>
              <div>
                <h2>Order Email Alerts (Gmail)</h2>
                <p>
                  Receive an instant email with full bill details whenever a customer places an
                  online order.
                </p>
              </div>
            </div>

            {!smtpConfigured && (
              <div className="set-alert-error">
                <AlertCircle size={15} />
                <span>
                  Server Gmail SMTP credentials are not configured in backend .env yet.
                </span>
              </div>
            )}

            <div className="set-row-2" style={{ alignItems: 'flex-end' }}>
              <div className="set-field">
                <label>Receiver Gmail (Owner or Hotel Email)</label>
                <input
                  type="email"
                  placeholder="e.g. shinwaritikka.peshawar@gmail.com"
                  value={emailNotifyTo}
                  onChange={(e) => handleEmailAddressChange(e.target.value)}
                />
              </div>
              <div>
                <button
                  type="button"
                  className="set-kpra-test-btn"
                  onClick={handleTestEmail}
                  disabled={testingEmail || !smtpConfigured || !emailNotifyTo.trim()}
                >
                  <Mail size={15} />
                  <span>{testingEmail ? 'Sending Test...' : 'Send Test Email'}</span>
                </button>
              </div>
            </div>

            {emailTestStatus && (
              <div
                style={{
                  padding: '9px 12px',
                  borderRadius: 10,
                  fontSize: 13,
                  fontWeight: 700,
                  background: emailTestStatus.ok ? '#ecfdf5' : '#fef2f2',
                  border: `1px solid ${emailTestStatus.ok ? '#a7f3d0' : '#fecaca'}`,
                  color: emailTestStatus.ok ? '#047857' : '#b91c1c',
                }}
              >
                {emailTestStatus.ok ? '✓ ' : ''}
                {emailTestStatus.message}
              </div>
            )}

            <label className={`set-gate-toggle ${emailNotifyEnabled ? 'open' : 'closed'}`}>
              <div>
                <strong>
                  {emailNotifyEnabled ? 'Order Emails: ON' : 'Order Emails: OFF'}
                </strong>
                <span>
                  {emailNotifyEnabled
                    ? `New website orders will be sent to ${emailNotifyTo.trim()}.`
                    : 'Enter a receiver Gmail above, test it, then turn ON.'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={emailNotifyEnabled}
                onChange={(e) => handleToggleEmailNotify(e.target.checked)}
              />
            </label>
          </div>
        </section>
        )}

        {/* Save Bar (Only for Store, Delivery, Payments, Contacts) */}
        {activeTab !== 'banners' && activeTab !== 'kpra' && (
          <div className="set-save-bar">
            <button type="submit" className="set-save-btn" disabled={saving}>
              <Save size={17} />
              <span>{saving ? 'Saving Settings...' : 'Save Store Settings'}</span>
            </button>
          </div>
        )}

        {/* 5. Website Hero Banners (Instant Upload / Delete) */}
        {activeTab === 'banners' && (
        <section className="set-card">
          <div className="set-card-head">
            <div className="set-card-icon">
              <ImageIcon size={18} />
            </div>
            <div>
              <h2>Website Hero Banners ({banners.length})</h2>
              <p>Upload or delete homepage hero slides (saves immediately).</p>
            </div>
          </div>

          <div className="set-banner-uploader">
            <label className="set-upload-box">
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,image/avif,image/heic"
                className="set-upload-input"
                onChange={handleBannerFileChange}
              />
              {bannerPreview ? (
                <>
                  <img src={bannerPreview} alt="Preview" className="set-upload-preview" />
                  <span className="set-upload-overlay">Tap to change banner</span>
                </>
              ) : (
                <div className="set-upload-placeholder">
                  <Upload size={22} color="#C83D2D" />
                  <strong>Tap to select hero banner image</strong>
                  <span>Recommended wide image · Max 5MB</span>
                </div>
              )}
            </label>

            <div className="set-banner-upload-row">
              <input
                type="text"
                className="set-banner-title-input"
                placeholder="Optional banner title (e.g. Family Dera Feast)"
                value={bannerTitle}
                onChange={(e) => setBannerTitle(e.target.value)}
              />
              <button
                type="button"
                className="set-upload-btn"
                onClick={handleUploadBanner}
                disabled={bannerBusy}
              >
                <Upload size={16} />
                <span>{bannerBusy ? 'Uploading...' : 'Upload Banner'}</span>
              </button>
            </div>
          </div>

          {banners.length > 0 && (
            <div className="set-banners-grid">
              {banners.map((b, idx) => (
                <div key={b._id || idx} className="set-banner-item">
                  <img src={b.url} alt={b.title || `Banner ${idx + 1}`} />
                  <div className="set-banner-item-foot">
                    <span>{b.title || `Slide #${idx + 1}`}</span>
                    <button
                      type="button"
                      className="set-del-btn"
                      onClick={() => setDeleteBannerTarget(b)}
                      disabled={bannerBusy}
                    >
                      <Trash2 size={14} />
                      <span>Delete</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
        )}

        {/* TAB 6: KPRA RIMS TAX & INVOICE CONTROL */}
        {activeTab === 'kpra' && (
          <section className="set-card">
            <div className="set-card-head">
              <div className="set-card-icon">
                <Landmark size={18} />
              </div>
              <div>
                <h2>Tax &amp; KPRA Settings</h2>
                <p>
                  Simple control to turn tax ON/OFF, set cash &amp; online rates, and connect KPRA.
                </p>
              </div>
            </div>

            {/* 1. Master ON/OFF Switch */}
            <label className={`set-gate-toggle ${kpraEnabled ? 'open' : 'closed'}`}>
              <div>
                <strong>
                  {kpraEnabled ? 'Tax & KPRA System is ON' : 'Tax & KPRA System is OFF'}
                </strong>
                <span>
                  {kpraEnabled
                    ? 'Tax is calculated on orders and invoices are sent to KPRA.'
                    : 'No tax is added to orders and nothing is sent to KPRA.'}
                </span>
              </div>
              <input
                type="checkbox"
                checked={kpraEnabled}
                onChange={(e) => setKpraEnabled(e.target.checked)}
              />
            </label>

            {/* 2. Channel & Bill Switches */}
            {kpraEnabled && (
              <div className="set-kpra-switch-grid">
                <label className={`set-kpra-switch-card ${kpraEnableLocal ? 'is-on' : ''}`}>
                  <div>
                    <strong>Local POS Orders</strong>
                    <small>Dine-in tables &amp; walk-in counter</small>
                  </div>
                  <input
                    type="checkbox"
                    checked={kpraEnableLocal}
                    onChange={(e) => setKpraEnableLocal(e.target.checked)}
                  />
                </label>

                <label className={`set-kpra-switch-card ${kpraEnableOnline ? 'is-on' : ''}`}>
                  <div>
                    <strong>Website Orders</strong>
                    <small>Online delivery &amp; pickup orders</small>
                  </div>
                  <input
                    type="checkbox"
                    checked={kpraEnableOnline}
                    onChange={(e) => setKpraEnableOnline(e.target.checked)}
                  />
                </label>

                <label className={`set-kpra-switch-card ${kpraShowBreakdown ? 'is-on' : ''}`}>
                  <div>
                    <strong>Show Tax on Bill</strong>
                    <small>Display tax line on checkout &amp; receipts</small>
                  </div>
                  <input
                    type="checkbox"
                    checked={kpraShowBreakdown}
                    onChange={(e) => setKpraShowBreakdown(e.target.checked)}
                  />
                </label>

                <label className={`set-kpra-switch-card ${kpraTaxDelivery ? 'is-on' : ''}`}>
                  <div>
                    <strong>Tax Delivery Fee</strong>
                    <small>Include delivery charges in tax</small>
                  </div>
                  <input
                    type="checkbox"
                    checked={kpraTaxDelivery}
                    onChange={(e) => setKpraTaxDelivery(e.target.checked)}
                  />
                </label>
              </div>
            )}

            {/* 3. Tax Rates (COD, Card, Online Banking) */}
            <div className="set-kpra-rates-grid">
              <div className="set-field">
                <label>Cash / COD Tax (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  placeholder="e.g. 15"
                  value={kpraCashRate}
                  onChange={(e) => setKpraCashRate(e.target.value)}
                />
                <small className="set-kpra-hint">Counter Cash &amp; Cash on Delivery</small>
              </div>
              <div className="set-field">
                <label>Card Tax (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  placeholder="e.g. 5"
                  value={kpraCardRate}
                  onChange={(e) => setKpraCardRate(e.target.value)}
                />
                <small className="set-kpra-hint">Debit / Credit Card</small>
              </div>
              <div className="set-field">
                <label>Online Banking Tax (%)</label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  step="0.1"
                  placeholder="e.g. 5"
                  value={kpraDigitalRate}
                  onChange={(e) => setKpraDigitalRate(e.target.value)}
                />
                <small className="set-kpra-hint">Easypaisa, JazzCash &amp; Bank</small>
              </div>
            </div>

            {/* 4. KPRA Credentials (Must be verified before Tax can be turned ON) */}
            <div className="set-kpra-cred-box is-live">
              <div className="set-kpra-cred-head">
                <div>
                  <h3>
                    KPRA Account Credentials{' '}
                    <span
                      style={{
                        fontSize: 11.5,
                        fontWeight: 700,
                        marginLeft: 6,
                        color: kpraVerified ? '#16a34a' : '#b45309',
                      }}
                    >
                      {kpraVerified ? '· Verified ✓' : '· Not Verified Yet'}
                    </span>
                  </h3>
                  <small>
                    Enter your official KPRA POS ID &amp; API Key, then click Test &amp; Verify before turning Tax ON.
                  </small>
                </div>
                <button
                  type="button"
                  className="set-kpra-test-btn"
                  onClick={handleTestKpra}
                  disabled={testingKpra}
                >
                  <ShieldCheck size={15} />
                  <span>{testingKpra ? 'Testing...' : 'Test & Verify Connection'}</span>
                </button>
              </div>

              <div className="set-row-2">
                <div className="set-field">
                  <label>KPRA POS ID</label>
                  <input
                    type="text"
                    placeholder="Enter issued POS ID"
                    value={kpraProdPosId}
                    onChange={(e) => setKpraProdPosId(e.target.value)}
                  />
                </div>
                <div className="set-field">
                  <label>Client KPRA NTN</label>
                  <input
                    type="text"
                    placeholder="Enter business NTN"
                    value={kpraProdNtn}
                    onChange={(e) => setKpraProdNtn(e.target.value)}
                  />
                </div>
              </div>

              <div className="set-field">
                <label>
                  RIMS API Key{' '}
                  {kpraProdKeyMask && (
                    <small style={{ color: '#16a34a', fontWeight: 700 }}>
                      (Saved: {kpraProdKeyMask})
                    </small>
                  )}
                </label>
                <input
                  type="password"
                  placeholder={
                      kpraProdKeyMask
                        ? 'Leave blank to keep saved encrypted key'
                        : 'Enter confidential RIMS API Key'
                    }
                  value={kpraProdKey}
                  onChange={(e) => setKpraProdKey(e.target.value)}
                />
              </div>
            </div>

            <div className="set-save-bar">
              <button type="submit" className="set-save-btn" disabled={saving}>
                <Save size={17} />
                <span>{saving ? 'Saving...' : 'Save Tax & KPRA Settings'}</span>
              </button>
            </div>
          </section>
        )}
      </form>

      <ConfirmModal
        isOpen={Boolean(deleteBannerTarget)}
        title="Delete Hero Banner"
        message="Are you sure you want to remove this banner from the website?"
        confirmLabel="Delete Banner"
        loading={bannerBusy}
        onCancel={() => setDeleteBannerTarget(null)}
        onConfirm={handleConfirmDeleteBanner}
      />

      <Toast toast={toast} onClose={clearToast} />
    </div>
  );
}
