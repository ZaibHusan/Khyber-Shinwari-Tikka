import { useState, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  getAdminSettingsApi,
  updateSettingsApi,
  addBannerApi,
  deleteBannerApi,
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

  // 4. Contacts
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');

  // 5. Banners
  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState('');
  const [bannerTitle, setBannerTitle] = useState('');
  const [deleteBannerTarget, setDeleteBannerTarget] = useState(null);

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

    for (const acc of cleanAccounts) {
      if (acc.qrPayload) {
        const check = inspectPaymentQr(acc.qrPayload);
        if (!check.valid) {
          setFormError(`${acc.bankName} (${acc.accountTitle}): ${check.error}`);
          return;
        }
      }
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
    bannerPreview,
    bannerTitle,
    setBannerTitle,
    handleBannerFileChange,
    handleUploadBanner,
    deleteBannerTarget,
    setDeleteBannerTarget,
    handleConfirmDeleteBanner,
    handleSaveSettings,
  };
}
