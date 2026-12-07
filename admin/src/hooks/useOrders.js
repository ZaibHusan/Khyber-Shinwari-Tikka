import { useState, useEffect, useMemo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  getAdminOrdersApi,
  updateOrderStatusApi,
  verifyOrderPaymentApi,
  toggleBlockCustomerApi,
} from '../api/orderApi';
import { getAdminSettingsApi } from '../api/settingsApi';
import {
  setLoading,
  setUpdatingId,
  setError,
  setOrdersData,
  updateOrderInStore,
  setCustomerBlockInStore,
} from '../redux/orderSlice';
import { setSettings } from '../redux/settingsSlice';
import {
  buildWhatsAppUrl,
  getNextStepConfig,
  STATUS_LABELS,
} from '../utils/orderHelpers';
import { printKitchenSlip, printCustomerBill } from '../utils/printOrder';

export default function useOrders() {
  const dispatch = useDispatch();
  const { items: orders, statusCounts, loading, updatingId, error, hasFetched } =
    useSelector((state) => state.order);
  const { data: settingsData, hasFetched: settingsFetched } = useSelector(
    (state) => state.settings
  );

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [orderTypeFilter, setOrderTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal & Prompts
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [blockTarget, setBlockTarget] = useState(null);
  const [codConfirmTarget, setCodConfirmTarget] = useState(null);
  const [proofLightboxUrl, setProofLightboxUrl] = useState('');

  // Optional WhatsApp update ask-prompt after changing an order status
  const [whatsappPrompt, setWhatsappPrompt] = useState(null);

  // Toast
  const [toast, setToast] = useState(null);
  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);
  const clearToast = useCallback(() => setToast(null), []);

  // Fetch Orders (supports silent background refresh)
  const fetchOrders = useCallback(
    async (silent = false) => {
      try {
        if (!silent) dispatch(setLoading(true));
        const res = await getAdminOrdersApi();
        dispatch(setOrdersData(res.data?.data));
      } catch (err) {
        if (!silent) {
          dispatch(
            setError(err.response?.data?.message || 'Failed to load orders.')
          );
          dispatch(setLoading(false));
        }
      }
    },
    [dispatch]
  );

  // Initial load + fetch store contact info for printed bills + 30s auto-refresh
  useEffect(() => {
    if (!hasFetched) {
      fetchOrders(false);
    }

    if (!settingsFetched) {
      getAdminSettingsApi()
        .then((res) => {
          if (res.data?.data) dispatch(setSettings(res.data.data));
        })
        .catch(() => {});
    }

    const interval = setInterval(() => {
      fetchOrders(true);
    }, 30000);

    return () => clearInterval(interval);
  }, [dispatch, fetchOrders, hasFetched, settingsFetched]);

  // Close topmost open modal on ESC key
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (proofLightboxUrl) return setProofLightboxUrl('');
      if (codConfirmTarget) return setCodConfirmTarget(null);
      if (cancelTarget) {
        setCancelTarget(null);
        setCancelReason('');
        return;
      }
      if (blockTarget) return setBlockTarget(null);
      if (selectedOrderId) return setSelectedOrderId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    proofLightboxUrl,
    codConfirmTarget,
    cancelTarget,
    blockTarget,
    selectedOrderId,
  ]);

  // Keep selected order synced live with Redux
  const selectedOrder = useMemo(
    () => orders.find((o) => o._id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  // Client-side filtered list for instant response (smart search includes TID, method, table)
  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      if (statusFilter !== 'all' && order.status !== statusFilter) return false;
      if (orderTypeFilter !== 'all' && order.orderType !== orderTypeFilter) return false;
      if (q) {
        const matchCode = order.orderCode?.toLowerCase().includes(q);
        const matchName = order.customer?.name?.toLowerCase().includes(q);
        const matchPhone = order.customer?.phone?.toLowerCase().includes(q);
        const matchArea = order.customer?.area?.toLowerCase().includes(q);
        const matchTable = order.tableNumber?.toLowerCase().includes(q);
        const matchPayMethod = order.paymentMethod?.toLowerCase().includes(q);
        const matchTid = order.paymentProof?.transactionId?.toLowerCase().includes(q);
        return (
          matchCode ||
          matchName ||
          matchPhone ||
          matchArea ||
          matchTable ||
          matchPayMethod ||
          matchTid
        );
      }
      return true;
    });
  }, [orders, statusFilter, orderTypeFilter, searchQuery]);

  // Advance or update order status, then optionally offer WhatsApp notify if valid
  const handleStatusChange = async (order, nextStatus, reason = '') => {
    if (updatingId === order._id) return;
    try {
      dispatch(setUpdatingId(order._id));
      const res = await updateOrderStatusApi(order._id, {
        status: nextStatus,
        ...(reason ? { cancelReason: reason } : {}),
      });
      const updated = res.data.data;
      dispatch(updateOrderInStore(updated));
      showToast(
        `Order #${updated.orderCode} → ${STATUS_LABELS[updated.status] || updated.status}`
      );

      // Check if WhatsApp number is available for optional update
      const waUrl = buildWhatsAppUrl(updated, updated.status);
      if (waUrl && ['confirmed', 'out_for_delivery', 'cancelled'].includes(updated.status)) {
        setWhatsappPrompt({
          orderCode: updated.orderCode,
          customerName: updated.customer?.name,
          statusLabel: STATUS_LABELS[updated.status],
          waUrl,
        });
      }
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Failed to update order status.',
        'error'
      );
    } finally {
      dispatch(setUpdatingId(null));
    }
  };

  // Guided Next Step Guard (Online Payment Verification + New COD Confirmation)
  const handleSmartNextStep = (order) => {
    const step = getNextStepConfig(order);
    if (!step) return;

    if (step.requiresPaymentFirst) {
      setSelectedOrderId(order._id);
      showToast(
        'Please verify the online payment proof & mark Paid first.',
        'error'
      );
      return;
    }

    if (step.requiresNewCodConfirm) {
      setCodConfirmTarget(order);
      return;
    }

    handleStatusChange(order, step.nextStatus);
  };

  const handleConfirmNewCod = async () => {
    if (!codConfirmTarget) return;
    const target = codConfirmTarget;
    setCodConfirmTarget(null);
    await handleStatusChange(target, 'confirmed');
  };

  // Cancel order flow
  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    const target = cancelTarget;
    const reason = cancelReason.trim();
    setCancelTarget(null);
    setCancelReason('');
    await handleStatusChange(target, 'cancelled', reason);
  };

  // Verify or Reject online payment screenshot / TID
  const handleVerifyPayment = async (order, paymentStatus) => {
    if (updatingId === order._id) return;
    try {
      dispatch(setUpdatingId(order._id));
      const res = await verifyOrderPaymentApi(order._id, paymentStatus);
      dispatch(updateOrderInStore(res.data.data));
      showToast(
        paymentStatus === 'paid'
          ? `Payment verified for #${order.orderCode}`
          : `Payment rejected for #${order.orderCode}`,
        paymentStatus === 'paid' ? 'success' : 'error'
      );
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Failed to update payment status.',
        'error'
      );
    } finally {
      dispatch(setUpdatingId(null));
    }
  };

  // Block or Unblock fake/spam phone number
  const handleConfirmToggleBlock = async () => {
    if (!blockTarget || updatingId === blockTarget._id) return;
    const phone = blockTarget.customer?.phone;
    const nextBlocked = !blockTarget.isCustomerBlocked;
    try {
      dispatch(setUpdatingId(blockTarget._id));
      await toggleBlockCustomerApi(phone, nextBlocked);
      dispatch(setCustomerBlockInStore({ phone, isBlocked: nextBlocked }));
      setBlockTarget(null);
      showToast(
        nextBlocked ? `Phone ${phone} blocked` : `Phone ${phone} unblocked`
      );
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Failed to update block status.',
        'error'
      );
    } finally {
      dispatch(setUpdatingId(null));
    }
  };

  // Printing helpers (with store hotline/WhatsApp passed to Customer Bill)
  const handlePrintKitchen = (order) => printKitchenSlip(order);
  const handlePrintBill = (order) =>
    printCustomerBill(order, {
      phone: settingsData?.phone || '',
      whatsapp: settingsData?.whatsapp || '',
    });

  return {
    orders,
    filteredOrders,
    statusCounts,
    loading,
    updatingId,
    error,
    statusFilter,
    setStatusFilter,
    orderTypeFilter,
    setOrderTypeFilter,
    searchQuery,
    setSearchQuery,
    selectedOrder,
    setSelectedOrderId,
    cancelTarget,
    setCancelTarget,
    cancelReason,
    setCancelReason,
    handleConfirmCancel,
    blockTarget,
    setBlockTarget,
    handleConfirmToggleBlock,
    codConfirmTarget,
    setCodConfirmTarget,
    handleConfirmNewCod,
    handleSmartNextStep,
    proofLightboxUrl,
    setProofLightboxUrl,
    whatsappPrompt,
    setWhatsappPrompt,
    toast,
    clearToast,
    fetchOrders,
    handleStatusChange,
    handleVerifyPayment,
    handlePrintKitchen,
    handlePrintBill,
  };
}
