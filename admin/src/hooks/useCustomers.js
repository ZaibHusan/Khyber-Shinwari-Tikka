import { useState, useEffect, useMemo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  getAdminCustomersApi,
  toggleBlockCustomerApi,
  resetCustomerPinApi,
  deleteCustomerApi,
} from '../api/orderApi';
import {
  setLoading,
  setUpdatingPhone,
  setError,
  setCustomersData,
  updateCustomerBlockInStore,
  clearCustomerPinInStore,
  removeCustomerFromStore,
} from '../redux/customerSlice';
import { setCustomerBlockInStore, removeOrderFromStore } from '../redux/orderSlice';

export default function useCustomers() {
  const dispatch = useDispatch();
  const {
    items: customers,
    counts,
    loading,
    updatingPhone,
    error,
    hasFetched,
  } = useSelector((state) => state.customer);

  const [filterTab, setFilterTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [blockTarget, setBlockTarget] = useState(null);
  const [resetPinTarget, setResetPinTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const [toast, setToast] = useState(null);
  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);
  const clearToast = useCallback(() => setToast(null), []);

  // 1. Fetch all customers with order & spend totals
  const fetchCustomers = useCallback(async () => {
    dispatch(setLoading(true));
    dispatch(setError(null));
    try {
      const res = await getAdminCustomersApi();
      const payload = res.data?.data || res.data || {};
      dispatch(setCustomersData(payload));
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        'Could not load customers. Please try again.';
      dispatch(setError(msg));
    } finally {
      dispatch(setLoading(false));
    }
  }, [dispatch]);

  useEffect(() => {
    if (!hasFetched) {
      fetchCustomers();
    }
  }, [hasFetched, fetchCustomers]);

  // 2. Client-side filter + search
  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return customers.filter((c) => {
      if (filterTab === 'repeat' && (c.totalOrders || 0) < 2) return false;
      if (filterTab === 'blocked' && !c.isBlocked) return false;
      if (!q) return true;
      const hay = [
        c.name || '',
        c.phone || '',
        c.lastArea || '',
        c.lastAddress || '',
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }, [customers, filterTab, searchQuery]);

  // 3. Block / Unblock customer phone number
  const handleConfirmToggleBlock = async () => {
    if (!blockTarget) return;
    const nextBlocked = !blockTarget.isBlocked;
    dispatch(setUpdatingPhone(blockTarget.phone));
    try {
      await toggleBlockCustomerApi(blockTarget.phone, nextBlocked);
      dispatch(
        updateCustomerBlockInStore({
          phone: blockTarget.phone,
          isBlocked: nextBlocked,
        })
      );
      dispatch(
        setCustomerBlockInStore({
          phone: blockTarget.phone,
          isBlocked: nextBlocked,
        })
      );
      showToast(
        nextBlocked
          ? `${blockTarget.phone} blocked from placing new orders.`
          : `${blockTarget.phone} unblocked.`
      );
      setBlockTarget(null);
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Could not update block status.',
        'error'
      );
    } finally {
      dispatch(setUpdatingPhone(null));
    }
  };

  // 4. Reset forgotten 4-digit PIN
  const handleConfirmResetPin = async () => {
    if (!resetPinTarget) return;
    dispatch(setUpdatingPhone(resetPinTarget.phone));
    try {
      await resetCustomerPinApi(resetPinTarget.phone);
      dispatch(clearCustomerPinInStore(resetPinTarget.phone));
      showToast(`PIN cleared for ${resetPinTarget.phone}.`);
      setResetPinTarget(null);
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Could not reset PIN.',
        'error'
      );
    } finally {
      dispatch(setUpdatingPhone(null));
    }
  };

  // 5. Permanently delete customer & all associated order/profile details
  const handleConfirmDeleteCustomer = async () => {
    if (!deleteTarget) return;
    const target = deleteTarget;
    dispatch(setUpdatingPhone(target.phone));
    try {
      const res = await deleteCustomerApi(target.phone);
      const deletedIds = res.data?.data?.deletedOrderIds || [];
      for (const ordId of deletedIds) {
        dispatch(removeOrderFromStore(ordId));
      }
      dispatch(removeCustomerFromStore(target.phone));
      showToast(
        res.data?.message || `Customer ${target.name || target.phone} deleted permanently.`
      );
      setDeleteTarget(null);
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Could not delete customer.',
        'error'
      );
    } finally {
      dispatch(setUpdatingPhone(null));
    }
  };

  return {
    customers: filteredCustomers,
    allCount: counts.all || customers.length,
    repeatCount: counts.repeat || 0,
    blockedCount: counts.blocked || 0,
    loading,
    updatingPhone,
    error,
    filterTab,
    setFilterTab,
    searchQuery,
    setSearchQuery,
    blockTarget,
    setBlockTarget,
    resetPinTarget,
    setResetPinTarget,
    deleteTarget,
    setDeleteTarget,
    toast,
    clearToast,
    fetchCustomers,
    handleConfirmToggleBlock,
    handleConfirmResetPin,
    handleConfirmDeleteCustomer,
  };
}
