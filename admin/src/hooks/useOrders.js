import { useState, useEffect, useMemo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  getAdminOrdersApi,
  updateOrderStatusApi,
  deleteOrderApi,
  verifyOrderPaymentApi,
  toggleBlockCustomerApi,
  markOrderRefundedApi,
  retryOrderKpraApi,
} from '../api/orderApi';
import { getAdminSettingsApi } from '../api/settingsApi';
import {
  setLoading,
  setUpdatingId,
  setError,
  setOrdersData,
  updateOrderInStore,
  removeOrderFromStore,
  setCustomerBlockInStore,
} from '../redux/orderSlice';
import { setSettings } from '../redux/settingsSlice';
import {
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
  const initialQueryOrder =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search).get('order')?.trim() || ''
      : '';
  const [statusFilter, setStatusFilter] = useState('pending');
  const [orderTypeFilter, setOrderTypeFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState(initialQueryOrder);

  // Modal & Prompts
  const [selectedOrderId, setSelectedOrderId] = useState(null);
  const [autoOpenedCode, setAutoOpenedCode] = useState('');

  useEffect(() => {
    if (!initialQueryOrder || autoOpenedCode === initialQueryOrder || orders.length === 0) {
      return;
    }
    const target = orders.find(
      (o) => String(o.orderCode || '').toUpperCase() === initialQueryOrder.toUpperCase()
    );
    if (!target) return;
    const t = setTimeout(() => {
      const tabStatus =
        target.status === 'confirmed' || target.status === 'preparing'
          ? 'processing'
          : target.status || 'pending';
      setStatusFilter(tabStatus);
      setSelectedOrderId(target._id);
      setAutoOpenedCode(initialQueryOrder);
    }, 0);
    return () => clearTimeout(t);
  }, [initialQueryOrder, autoOpenedCode, orders]);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('');
  const [blockTarget, setBlockTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [codConfirmTarget, setCodConfirmTarget] = useState(null);
  const [proofLightboxUrl, setProofLightboxUrl] = useState('');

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
        const res = await getAdminOrdersApi({ excludeOpenLocal: true });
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
      if (deleteTarget) return setDeleteTarget(null);
      if (selectedOrderId) return setSelectedOrderId(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    proofLightboxUrl,
    codConfirmTarget,
    cancelTarget,
    blockTarget,
    deleteTarget,
    selectedOrderId,
  ]);

  // Keep selected order synced live with Redux
  const selectedOrder = useMemo(
    () => orders.find((o) => o._id === selectedOrderId) || null,
    [orders, selectedOrderId]
  );

  // Client-side filtered list (supports unified 'processing' tab: confirmed + preparing)
  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((order) => {
      // Open/active local counter orders stay in Local Orders until Delivered or Cancelled
      if (
        order.orderChannel === 'local' &&
        order.status !== 'delivered' &&
        order.status !== 'cancelled'
      ) {
        return false;
      }
      // Universal search: when a search query is entered, search across ALL statuses (Pending, Processing, Delivered, Cancelled, etc.)
      if (!q) {
        if (statusFilter === 'processing') {
          if (order.status !== 'confirmed' && order.status !== 'preparing') {
            return false;
          }
        } else if (order.status !== statusFilter) {
          return false;
        }
      }
      if (orderTypeFilter !== 'all' && order.orderType !== orderTypeFilter) {
        return false;
      }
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

  // Advance or update order status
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
    await handleStatusChange(target, 'preparing');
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

  // Verify, settle Cash/Online, or Reject payment
  const handleVerifyPayment = async (order, statusOrPayload) => {
    if (updatingId === order._id) return;
    const payload =
      typeof statusOrPayload === 'string'
        ? { paymentStatus: statusOrPayload }
        : statusOrPayload;
    try {
      dispatch(setUpdatingId(order._id));
      const res = await verifyOrderPaymentApi(order._id, payload);
      dispatch(updateOrderInStore(res.data.data));
      showToast(
        payload.paymentStatus === 'paid'
          ? `Payment settled for #${order.orderCode}`
          : `Payment status updated for #${order.orderCode}`,
        payload.paymentStatus === 'paid' ? 'success' : 'error'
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

  // Permanently delete order (removes from revenue & recalculates customer trust)
  const handleConfirmDeleteOrder = async () => {
    if (!deleteTarget || updatingId === deleteTarget._id) return;
    const target = deleteTarget;
    try {
      dispatch(setUpdatingId(target._id));
      const res = await deleteOrderApi(target._id);
      dispatch(removeOrderFromStore(target._id));
      if (selectedOrderId === target._id) setSelectedOrderId(null);
      setDeleteTarget(null);
      showToast(
        res.data?.message || `Order #${target.orderCode} permanently deleted.`
      );
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Failed to delete order.',
        'error'
      );
    } finally {
      dispatch(setUpdatingId(null));
    }
  };

  // KPRA retry & Refund confirmation handlers
  const handleMarkRefunded = async (order) => {
    if (!order || updatingId === order._id) return;
    try {
      dispatch(setUpdatingId(order._id));
      const res = await markOrderRefundedApi(order._id, {});
      const updated = res.data?.data?.order || res.data?.data;
      if (updated) {
        dispatch(updateOrderInStore(updated));
      }
      showToast(res.data?.message || `Order #${order.orderCode} marked as refunded.`);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to mark order as refunded.', 'error');
    } finally {
      dispatch(setUpdatingId(null));
    }
  };

  const handleRetryKpra = async (order) => {
    if (!order || updatingId === order._id) return;
    try {
      dispatch(setUpdatingId(order._id));
      const res = await retryOrderKpraApi(order._id);
      const updated = res.data?.data?.order || res.data?.data;
      if (updated) {
        dispatch(updateOrderInStore(updated));
      }
      const isOk = res.data?.success !== false;
      showToast(
        res.data?.message || (isOk ? `KPRA sync completed for #${order.orderCode}.` : 'KPRA retry failed.'),
        isOk ? 'success' : 'error'
      );
    } catch (err) {
      showToast(err.response?.data?.message || 'KPRA retry failed.', 'error');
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
      paymentAccounts: settingsData?.paymentAccounts || [],
    });

  return {
    orders,
    filteredOrders,
    statusCounts,
    paymentAccounts: settingsData?.paymentAccounts || [],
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
    deleteTarget,
    setDeleteTarget,
    handleConfirmDeleteOrder,
    codConfirmTarget,
    setCodConfirmTarget,
    handleConfirmNewCod,
    handleSmartNextStep,
    proofLightboxUrl,
    setProofLightboxUrl,
    toast,
    clearToast,
    fetchOrders,
    handleStatusChange,
    handleVerifyPayment,
    handlePrintKitchen,
    handlePrintBill,
    handleMarkRefunded,
    handleRetryKpra,
  };
}
