import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  getAdminSettingsApi,
  updateSettingsApi,
  addBannerApi,
  deleteBannerApi,
  testKpraConnectionApi,
  testEmailNotificationApi,
} from '../api/settingsApi';
import {
  setLoading,
  setSaving,
  setBannerBusy,
  setError,
  setSettings,
  setBannersInStore,
} from '../redux/settingsSlice';
import { inspectPaymentQr } from '../utils/paymentQr';

const ALLOWED_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/avif',
  'image/heic',
];
const MAX_FILE_SIZE = 5 * 1024 * 1024;

export const DAYS_LIST = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function useSettings() {
  const dispatch = useDispatch();
  const { data, loading, saving, bannerBusy, error, hasFetched } = useSelector(
    (state) => state.settings
  );

  // 1. Store Gate & Business Hours
  const [isStoreOpen, setIsStoreOpen] = useState(true);
  const [closedMessage, setClosedMessage] = useState('');
  const [hoursEnabled, setHoursEnabled] = useState(false);
  const [openTime, setOpenTime] = useState('12:00');
  const [closeTime, setCloseTime] = useState('23:59');
  const [openDays, setOpenDays] = useState(DAYS_LIST);

  // 2. Peshawar Delivery Zones
  const [deliveryZones, setDeliveryZones] = useState([]);

  // 3. Payments
  const [codEnabled, setCodEnabled] = useState(true);
  const [maxCodAmount, setMaxCodAmount] = useState('5000');
  const [paymentAccounts, setPaymentAccounts] = useState([]);

  // 4. Contacts & Email Notifications
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [enableWebsiteOrder, setEnableWebsiteOrder] = useState(true);
  const [enableWhatsappOrder, setEnableWhatsappOrder] = useState(true);
  const [emailNotifyEnabled, setEmailNotifyEnabled] = useState(false);
  const [emailNotifyTo, setEmailNotifyTo] = useState('');
  const [smtpConfigured, setSmtpConfigured] = useState(true);
  const [testingEmail, setTestingEmail] = useState(false);
  const [emailTestStatus, setEmailTestStatus] = useState(null);

  // 5. Banners
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState('');
  const [bannerTitle, setBannerTitle] = useState('');
  const [deleteBannerTarget, setDeleteBannerTarget] = useState(null);

  // 6. KPRA RIMS & Tax (Live Production Only — must be tested & verified before enabling)
  const [kpraEnabled, setKpraEnabled] = useState(false);
  const [kpraVerified, setKpraVerified] = useState(false);
  const [kpraEnableLocal, setKpraEnableLocal] = useState(true);
  const [kpraEnableOnline, setKpraEnableOnline] = useState(true);
  const [kpraTaxMode, setKpraTaxMode] = useState('exclusive');
  const [kpraCashRate, setKpraCashRate] = useState('15');
  const [kpraCardRate, setKpraCardRate] = useState('5');
  const [kpraDigitalRate, setKpraDigitalRate] = useState('5');
  const [kpraTaxDelivery, setKpraTaxDelivery] = useState(false);
  const [kpraShowBreakdown, setKpraShowBreakdown] = useState(true);
  const [kpraProdNtn, setKpraProdNtn] = useState('');
  const [kpraProdPosId, setKpraProdPosIdState] = useState('');
  const [kpraProdKey, setKpraProdKeyState] = useState('');
  const [kpraProdKeyMask, setKpraProdKeyMask] = useState('');
  const [testingKpra, setTestingKpra] = useState(false);

  const setKpraProdPosId = (val) => {
    setKpraProdPosIdState(val);
    setKpraVerified(false);
  };

  const setKpraProdKey = (val) => {
    setKpraProdKeyState(val);
    if (val.trim()) setKpraVerified(false);
  };

  // Feedback
  const [toast, setToast] = useState(null);
  const [formError, setFormError] = useState('');

  const showToast = (message, type = 'success') => {
    setToast({ message, type });
  };
  const clearToast = () => setToast(null);

  // Populate local form from Redux data
  const syncFormFromData = (s) => {
    if (!s) return;
    setIsStoreOpen(s.isStoreOpen !== false);
    setClosedMessage(s.closedMessage || '');
    setHoursEnabled(Boolean(s.businessHours?.enabled));
    setOpenTime(s.businessHours?.openTime || '12:00');
    setCloseTime(s.businessHours?.closeTime || '23:59');
    setOpenDays(s.businessHours?.openDays?.length ? s.businessHours.openDays : DAYS_LIST);
    setDeliveryZones(s.deliveryZones ? s.deliveryZones.map((z) => ({ ...z })) : []);
    setCodEnabled(s.codEnabled !== false);
    setMaxCodAmount(String(s.maxCodAmount ?? 5000));
    setPaymentAccounts(
      s.paymentAccounts ? s.paymentAccounts.map((acc) => ({ ...acc })) : []
    );
    setPhone(s.phone || '');
    setWhatsapp(s.whatsapp || '');
    setEnableWebsiteOrder(s.enableWebsiteOrder !== false);
    setEnableWhatsappOrder(s.enableWhatsappOrder !== false);
    setEmailNotifyEnabled(Boolean(s.emailNotifyEnabled));
    setEmailNotifyTo(s.emailNotifyTo || '');
    setSmtpConfigured(s.smtpConfigured !== false);
    const k = s.kpra || {};
    setKpraEnabled(Boolean(k.enabled));
    setKpraVerified(Boolean(k.verified));
    setKpraEnableLocal(k.enableLocal !== false);
    setKpraEnableOnline(k.enableOnline !== false);
    setKpraTaxMode(k.taxMode || 'exclusive');
    setKpraCashRate(String(k.cashTaxRate ?? 15));
    setKpraCardRate(String(k.cardTaxRate ?? 5));
    setKpraDigitalRate(String(k.digitalTaxRate ?? 5));
    setKpraTaxDelivery(Boolean(k.taxDeliveryFee));
    setKpraShowBreakdown(k.showTaxBreakdown !== false);
    setKpraProdNtn(k.production?.ntn || '');
    setKpraProdPosIdState(k.production?.posId || '');
    setKpraProdKeyState('');
    setKpraProdKeyMask(k.production?.hasKey ? k.production.maskedKey || '••••' : '');
  };

  useEffect(() => {
    const fetchSettings = async () => {
      if (hasFetched && data) {
        syncFormFromData(data);
        return;
      }
      try {
        dispatch(setLoading(true));
        const res = await getAdminSettingsApi();
        const fetched = res.data?.data;
        dispatch(setSettings(fetched));
        syncFormFromData(fetched);
      } catch (err) {
        dispatch(
          setError(err.response?.data?.message || 'Failed to load store settings.')
        );
        dispatch(setLoading(false));
      }
    };

    fetchSettings();
  }, [dispatch, hasFetched, data]);

  // Toggle Day Chip
  const toggleDay = (day) => {
    setOpenDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  // Delivery Zone Helpers
  const addDeliveryZone = () => {
    setDeliveryZones((prev) => [
      ...prev,
      { areaName: '', deliveryFee: 0, isActive: true },
    ]);
  };

  const updateDeliveryZone = (idx, field, value) => {
    setDeliveryZones((prev) =>
      prev.map((z, i) => (i === idx ? { ...z, [field]: value } : z))
    );
  };

  const removeDeliveryZone = (idx) => {
    setDeliveryZones((prev) => prev.filter((_, i) => i !== idx));
  };

  // Payment Account Helpers
  const ACCOUNT_LABELS = {
    easypaisa: 'Easypaisa',
    jazzcash: 'JazzCash',
    bank: '',
  };

  const addPaymentAccount = (type = 'easypaisa') => {
    if (paymentAccounts.some((acc) => acc.type === type)) {
      const label = ACCOUNT_LABELS[type] || 'Bank';
      showToast(`Only 1 ${label} account is allowed.`, 'error');
      return false;
    }
    setPaymentAccounts((prev) => [
      ...prev,
      {
        type,
        bankName: ACCOUNT_LABELS[type] ?? '',
        accountTitle: '',
        accountNumber: '',
        qrPayload: '',
        qrNote: '',
        isActive: true,
      },
    ]);
    return true;
  };

  const updatePaymentAccount = (idx, field, value) => {
    setPaymentAccounts((prev) =>
      prev.map((acc, i) => (i === idx ? { ...acc, [field]: value } : acc))
    );
  };

  const removePaymentAccount = (idx) => {
    setPaymentAccounts((prev) => prev.filter((_, i) => i !== idx));
  };

  // Save General Settings (PUT /api/settings)
  const handleSaveSettings = async (e) => {
    if (e) e.preventDefault();
    setFormError('');

    const cleanZones = deliveryZones
      .filter((z) => z.areaName.trim() !== '')
      .map((z) => ({
        ...(z._id ? { _id: z._id } : {}),
        areaName: z.areaName.trim(),
        deliveryFee: Number(z.deliveryFee || 0),
        isActive: z.isActive !== false,
      }));

    const cleanAccounts = paymentAccounts
      .filter((a) => a.accountTitle.trim() && a.accountNumber.trim())
      .map((a) => ({
        ...(a._id ? { _id: a._id } : {}),
        type: a.type,
        bankName: a.bankName?.trim() || ACCOUNT_LABELS[a.type] || 'Bank',
        accountTitle: a.accountTitle.trim(),
        accountNumber: a.accountNumber.trim(),
        qrPayload: a.qrPayload?.trim() || '',
        qrNote: a.qrNote?.trim() || '',
        isActive: a.isActive !== false,
      }));

    const seenTypes = new Set();
    for (const acc of cleanAccounts) {
      if (seenTypes.has(acc.type)) {
        const msg = `Only 1 ${ACCOUNT_LABELS[acc.type] || 'Bank'} account is allowed.`;
        setFormError(msg);
        showToast(msg, 'error');
        return;
      }
      seenTypes.add(acc.type);
      if (acc.qrPayload) {
        const check = inspectPaymentQr(acc.qrPayload);
        if (!check.valid) {
          setFormError(`${acc.bankName} (${acc.accountTitle}): ${check.error}`);
          return;
        }
      }
    }

    if (kpraEnabled) {
      const activePosId = kpraProdPosId.trim();
      const hasActiveKey = Boolean(kpraProdKey.trim() || kpraProdKeyMask);
      if (!activePosId || !hasActiveKey) {
        const msg =
          'Please enter both KPRA POS ID and RIMS API Key before turning Tax & KPRA ON.';
        setFormError(msg);
        showToast(msg, 'error');
        return;
      }
      if (!kpraVerified) {
        const msg =
          'Please click "Test & Verify Connection" and confirm your KPRA credentials work before turning Tax & KPRA ON.';
        setFormError(msg);
        showToast(msg, 'error');
        return;
      }
    }

    if (emailNotifyEnabled && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNotifyTo.trim())) {
      const msg = 'Please enter a valid Receiver Gmail before turning Order Emails ON.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }

    try {
      dispatch(setSaving(true));
      const res = await updateSettingsApi({
        isStoreOpen,
        closedMessage: closedMessage.trim(),
        businessHours: {
          enabled: hoursEnabled,
          openTime,
          closeTime,
          openDays,
        },
        deliveryZones: cleanZones,
        codEnabled,
        maxCodAmount: Number(maxCodAmount || 0),
        paymentAccounts: cleanAccounts,
        phone: phone.trim(),
        whatsapp: whatsapp.trim(),
        enableWebsiteOrder: Boolean(enableWebsiteOrder),
        enableWhatsappOrder: Boolean(enableWhatsappOrder),
        emailNotifyEnabled,
        emailNotifyTo: emailNotifyTo.trim(),
        kpra: {
          enabled: kpraEnabled,
          enableLocal: kpraEnableLocal,
          enableOnline: kpraEnableOnline,
          mode: 'production',
          taxMode: 'exclusive',
          cashTaxRate: Number(kpraCashRate || 0),
          cardTaxRate: Number(kpraCardRate || 0),
          digitalTaxRate: Number(kpraDigitalRate || 0),
          taxDeliveryFee: kpraTaxDelivery,
          showTaxBreakdown: kpraShowBreakdown,
          production: {
            ntn: kpraProdNtn.trim(),
            posId: kpraProdPosId.trim(),
            ...(kpraProdKey.trim() ? { key: kpraProdKey.trim() } : {}),
          },
        },
      });
      dispatch(setSettings(res.data.data));
      syncFormFromData(res.data.data);
      showToast('Store settings saved successfully!');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save settings.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      dispatch(setSaving(false));
    }
  };

  // Banner Upload Helpers
  const handleBannerFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setFormError('Invalid banner file. Use JPG, PNG, WEBP, AVIF, or HEIC.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      setFormError('Banner image is too large. Max size is 5MB.');
      return;
    }

    setFormError('');
    setBannerFile(file);
    setBannerPreview(URL.createObjectURL(file));
    e.target.value = '';
  };

  const handleUploadBanner = async () => {
    if (!bannerFile) {
      setFormError('Please select a banner image first.');
      return;
    }
    setFormError('');
    const formData = new FormData();
    formData.append('image', bannerFile);
    formData.append('title', bannerTitle.trim());

    try {
      dispatch(setBannerBusy(true));
      const res = await addBannerApi(formData);
      dispatch(setBannersInStore(res.data.data));
      setBannerFile(null);
      setBannerPreview('');
      setBannerTitle('');
      showToast('Hero banner uploaded!');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to upload banner.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      dispatch(setBannerBusy(false));
    }
  };

  const handleConfirmDeleteBanner = async () => {
    if (!deleteBannerTarget) return;
    try {
      dispatch(setBannerBusy(true));
      const res = await deleteBannerApi(deleteBannerTarget._id);
      dispatch(setBannersInStore(res.data.data));
      setDeleteBannerTarget(null);
      showToast('Banner deleted.');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to delete banner.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      dispatch(setBannerBusy(false));
    }
  };

  const handleTestKpra = async () => {
    try {
      setTestingKpra(true);
      setFormError('');
      const res = await testKpraConnectionApi({
        ntn: kpraProdNtn.trim(),
        posId: kpraProdPosId.trim(),
        ...(kpraProdKey.trim() ? { key: kpraProdKey.trim() } : {}),
      });
      setKpraVerified(Boolean(res.data?.data?.verified));
      if (kpraProdKey.trim()) {
        setKpraProdKeyMask('••••');
        setKpraProdKeyState('');
      }
      showToast(res.data?.message || 'KPRA credentials verified!');
    } catch (err) {
      setKpraVerified(false);
      setKpraEnabled(false);
      const msg = err.response?.data?.message || 'KPRA connection test failed.';
      setFormError(msg);
      showToast(msg, 'error');
    } finally {
      setTestingKpra(false);
    }
  };

  const handleEmailAddressChange = (val) => {
    setEmailNotifyTo(val);
    setEmailTestStatus(null);
    if (!val.trim()) {
      setEmailNotifyEnabled(false);
    }
  };

  const handleToggleEmailNotify = (checked) => {
    if (checked && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailNotifyTo.trim())) {
      const msg = 'Please enter a valid Receiver Gmail first.';
      setFormError(msg);
      showToast(msg, 'error');
      return;
    }
    setFormError('');
    setEmailNotifyEnabled(checked);
  };

  const handleTestEmail = async () => {
    const target = emailNotifyTo.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(target)) {
      const msg = 'Please enter a valid Receiver Gmail first.';
      setEmailTestStatus({ ok: false, message: msg });
      showToast(msg, 'error');
      return;
    }
    try {
      setTestingEmail(true);
      setFormError('');
      setEmailTestStatus(null);
      const res = await testEmailNotificationApi({ emailNotifyTo: target });
      const msg = res.data?.message || `Test email sent to ${target}`;
      setEmailTestStatus({ ok: true, message: msg });
      showToast(msg);
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to send test email.';
      setEmailTestStatus({ ok: false, message: msg });
      showToast(msg, 'error');
    } finally {
      setTestingEmail(false);
    }
  };

  return {
    banners: data?.banners || [],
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
    kpraTaxMode,
    setKpraTaxMode,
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
  };
}
