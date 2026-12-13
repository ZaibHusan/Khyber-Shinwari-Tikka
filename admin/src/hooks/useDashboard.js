import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  getDashboardStatsApi,
  createLocalOrderApi,
  appendOrderItemsApi,
  updateOrderStatusApi,
  deleteOrderApi,
  retryOrderKpraApi,
  approveTableRequestApi,
  rejectTableRequestApi,
} from '../api/orderApi';
import { getAdminProductsApi } from '../api/productApi';
import { getAdminDrinksApi } from '../api/drinkApi';
import { getAdminDealsApi } from '../api/dealApi';
import { getAdminCategoriesApi } from '../api/categoryApi';
import { getAdminSettingsApi, updateSettingsApi } from '../api/settingsApi';
import { updateOrderInStore, removeOrderFromStore } from '../redux/orderSlice';
import { setProducts } from '../redux/productSlice';
import { setDrinks } from '../redux/drinkSlice';
import { setDeals } from '../redux/dealSlice';
import { setCategories } from '../redux/categorySlice';
import { setSettings } from '../redux/settingsSlice';
import { printKitchenSlip, printCustomerBill, printTableQrCard } from '../utils/printOrder';
import { playSoundEvent } from '../utils/soundSystem';
import { computeTaxPreview } from '../utils/taxHelper';

const QR_BASE_URL_KEY = 'kst_admin_qr_table_base_url_v1';
const POS_DRAFT_KEY = 'kst_local_pos_draft_v1';

function loadPosDraft() {
  try {
    const raw = localStorage.getItem(POS_DRAFT_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function resolveDefaultFrontendUrl() {
  const envUrl = (import.meta.env.VITE_QR_TABLE_URL || '').replace(/\/$/, '');
  if (envUrl) return envUrl;
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (host === 'admin.shinwaritikka.com' || host.endsWith('.shinwaritikka.com')) {
      return 'https://table.shinwaritikka.com';
    }
    if (host && host !== 'localhost' && host !== '127.0.0.1') {
      return `http://${host}:5175`;
    }
  }
  return 'http://localhost:5175';
}

const normalizeExtrasKey = (extras = []) =>
  [...extras].sort((a, b) => a.localeCompare(b)).join('|');

const buildTicketKey = (item) =>
  item.itemType === 'custom'
    ? `custom::${String(item.title || '').trim().toLowerCase()}::${Number(item.unitPrice || 0)}`
    : [
        item.itemType,
        item.itemId,
        item.variantId || item.variantName || 'base',
        item.spiceLevel || '',
        normalizeExtrasKey(item.extras),
      ].join('::');

export default function useDashboard() {
  const dispatch = useDispatch();
  const products = useSelector((state) => state.product.items || []);
  const productsFetched = useSelector((state) => state.product.hasFetched);
  const drinks = useSelector((state) => state.drink.items || []);
  const drinksFetched = useSelector((state) => state.drink.hasFetched);
  const deals = useSelector((state) => state.deal.items || []);
  const dealsFetched = useSelector((state) => state.deal.hasFetched);
  const categories = useSelector((state) => state.category.items || []);
  const categoriesFetched = useSelector((state) => state.category.hasFetched);
  const settings = useSelector((state) => state.settings.data);
  const settingsFetched = useSelector((state) => state.settings.hasFetched);

  const [stats, setStats] = useState(null);
  const [periodKey, setPeriodKey] = useState('today');
  const periodRef = useRef('today');
  const [loadingStats, setLoadingStats] = useState(true);
  const [loadingPeriod, setLoadingPeriod] = useState(false);
  const [statsError, setStatsError] = useState(null);

  useEffect(() => {
    periodRef.current = periodKey;
  }, [periodKey]);

  const initialDraft = useMemo(() => loadPosDraft(), []);

  // Local Sub-Navigation ('pos' | 'orders' | 'tables') — defaults directly to New Order
  const [localTab, setLocalTab] = useState('pos');

  // POS Ticket State (restored from draft if page refreshed)
  const [orderType, setOrderType] = useState(initialDraft?.orderType || 'dine_in');
  const [tableInput, setTableInput] = useState(
    initialDraft?.tableInput !== undefined ? initialDraft.tableInput : null
  );
  const [editingOrder, setEditingOrder] = useState(null);
  const [ticketItems, setTicketItems] = useState(
    Array.isArray(initialDraft?.ticketItems) ? initialDraft.ticketItems : []
  );
  const [customerName, setCustomerName] = useState(initialDraft?.customerName || '');
  const [customerPhone, setCustomerPhone] = useState(initialDraft?.customerPhone || '');
  const [kitchenNote, setKitchenNote] = useState(initialDraft?.kitchenNote || '');
  const [discountInput, setDiscountInput] = useState(initialDraft?.discountInput || '');
  const [billQrType, setBillQrType] = useState(initialDraft?.billQrType || '');
  const [billQrAccountId, setBillQrAccountId] = useState(initialDraft?.billQrAccountId || '');
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [transactionId, setTransactionId] = useState('');
  const [submittingOrder, setSubmittingOrder] = useState(false);

  // Menu Browser State
  const [menuFilter, setMenuFilter] = useState('all');
  const [menuSearch, setMenuSearch] = useState('');
  const [optionTarget, setOptionTarget] = useState(null);

  // Table Management, Settle & QR Modals
  const [savingTables, setSavingTables] = useState(false);
  const [settlingOrderId, setSettlingOrderId] = useState(null);
  const [settleTarget, setSettleTarget] = useState(null);
  const [qrModalTable, setQrModalTable] = useState(null);
  const [qrBaseUrl, setQrBaseUrl] = useState(() => {
    try {
      const saved = localStorage.getItem(QR_BASE_URL_KEY);
      const isPrivateOrLocal =
        /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?/i;
      const isProdHttps =
        typeof window !== 'undefined' && window.location.protocol === 'https:';
      if (
        saved &&
        !/^https?:\/\/(localhost|127\.0\.0\.1)/i.test(saved) &&
        !(isProdHttps && isPrivateOrLocal.test(saved))
      ) {
        return saved.replace(/\/$/, '');
      }
      return resolveDefaultFrontendUrl();
    } catch {
      return resolveDefaultFrontendUrl();
    }
  });

  // Toast
  const [toast, setToast] = useState(null);
  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type });
  }, []);
  const clearToast = useCallback(() => setToast(null), []);

  const fetchStats = useCallback(
    async (silent = false, targetPeriod = periodRef.current) => {
      try {
        if (!silent) setLoadingStats(true);
        const res = await getDashboardStatsApi(targetPeriod);
        setStats(res.data?.data || null);
        setStatsError(null);
      } catch (err) {
        if (!silent) {
          setStatsError(err.response?.data?.message || 'Unable to load live dashboard data.');
        }
      } finally {
        if (!silent) setLoadingStats(false);
      }
    },
    []
  );

  const changePeriod = useCallback(async (nextPeriod) => {
    setPeriodKey(nextPeriod);
    setLoadingPeriod(true);
    try {
      const res = await getDashboardStatsApi(nextPeriod);
      setStats(res.data?.data || null);
      setStatsError(null);
    } catch (err) {
      setStatsError(err.response?.data?.message || 'Unable to load period data.');
    } finally {
      setLoadingPeriod(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getDashboardStatsApi(periodRef.current)
      .then((res) => {
        if (!active) return;
        setStats(res.data?.data || null);
        setStatsError(null);
      })
      .catch((err) => {
        if (!active) return;
        setStatsError(err.response?.data?.message || 'Unable to load live dashboard data.');
      })
      .finally(() => {
        if (active) setLoadingStats(false);
      });

    if (!productsFetched) {
      getAdminProductsApi()
        .then((res) => dispatch(setProducts(res.data?.data || [])))
        .catch(() => {});
    }
    if (!drinksFetched) {
      getAdminDrinksApi()
        .then((res) => dispatch(setDrinks(res.data?.data || [])))
        .catch(() => {});
    }
    if (!dealsFetched) {
      getAdminDealsApi()
        .then((res) => dispatch(setDeals(res.data?.data || [])))
        .catch(() => {});
    }
    if (!categoriesFetched) {
      getAdminCategoriesApi()
        .then((res) => dispatch(setCategories(res.data?.data || [])))
        .catch(() => {});
    }
    if (!settingsFetched) {
      getAdminSettingsApi()
        .then((res) => {
          if (res.data?.data) dispatch(setSettings(res.data.data));
        })
        .catch(() => {});
    }

    const timer = setInterval(() => {
      fetchStats(true, periodRef.current);
    }, 30000);

    const onTableReqEvent = () => {
      fetchStats(true, periodRef.current);
    };
    window.addEventListener('kst:table-request', onTableReqEvent);

    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener('kst:table-request', onTableReqEvent);
    };
  }, [
    dispatch,
    fetchStats,
    productsFetched,
    drinksFetched,
    dealsFetched,
    categoriesFetched,
    settingsFetched,
  ]);

  const tables = useMemo(() => {
    const list = Array.isArray(settings?.tables) ? settings.tables : [];
    return list.filter((t) => t.isActive !== false);
  }, [settings]);

  const paymentAccounts = useMemo(() => {
    const list = Array.isArray(settings?.paymentAccounts) ? settings.paymentAccounts : [];
    return list.filter((a) => a.isActive !== false);
  }, [settings]);

  const qrPaymentAccounts = useMemo(
    () => paymentAccounts.filter((a) => String(a.qrPayload || '').trim() !== ''),
    [paymentAccounts]
  );

  const activeQrAccount = useMemo(() => {
    if (qrPaymentAccounts.length === 0) return null;
    return (
      (billQrAccountId &&
        qrPaymentAccounts.find((a) => String(a._id) === String(billQrAccountId))) ||
      (billQrType && qrPaymentAccounts.find((a) => a.type === billQrType)) ||
      qrPaymentAccounts[0]
    );
  }, [qrPaymentAccounts, billQrAccountId, billQrType]);

  const selectBillQrAccount = useCallback((acc) => {
    setBillQrAccountId(acc?._id ? String(acc._id) : '');
    setBillQrType(acc?.type || '');
  }, []);

  // Map open local orders by lowercase table name
  const openOrdersByTable = useMemo(() => {
    const map = new Map();
    const openOrders = stats?.openLocalOrders || [];
    for (const order of openOrders) {
      if (order.orderType === 'dine_in' && order.tableNumber) {
        const key = order.tableNumber.trim().toLowerCase();
        if (!map.has(key)) map.set(key, order);
      }
    }
    return map;
  }, [stats?.openLocalOrders]);

  const firstFreeTableName = useMemo(() => {
    const free = tables.find(
      (t) => !openOrdersByTable.has(t.name.trim().toLowerCase())
    );
    return free?.name || '';
  }, [tables, openOrdersByTable]);

  const tableNumber =
    tableInput !== null
      ? tableInput
      : orderType === 'dine_in' && !editingOrder
        ? firstFreeTableName
        : '';

  const setTableNumber = useCallback((val) => {
    setTableInput(val);
  }, []);

  // Persist unfinished new-order draft across page refreshes
  useEffect(() => {
    if (editingOrder) return;
    try {
      if (ticketItems.length === 0 && !customerName && !customerPhone && !kitchenNote) {
        localStorage.removeItem(POS_DRAFT_KEY);
      } else {
        localStorage.setItem(
          POS_DRAFT_KEY,
          JSON.stringify({
            orderType,
            tableInput,
            ticketItems,
            customerName,
            customerPhone,
            kitchenNote,
            discountInput,
            billQrType,
          })
        );
      }
    } catch {
      // ignore storage errors
    }
  }, [
    editingOrder,
    orderType,
    tableInput,
    ticketItems,
    customerName,
    customerPhone,
    kitchenNote,
    discountInput,
    billQrType,
  ]);

  // Build unified quick-add menu catalog for Counter POS
  const posMenuItems = useMemo(() => {
    const q = menuSearch.trim().toLowerCase();
    const list = [];

    products.forEach((p) => {
      if (!p.isAvailable) return;
      const catId = String(p.category?._id || p.category || '');
      if (menuFilter === 'deals' || menuFilter === 'drinks') return;
      if (menuFilter !== 'all' && catId !== menuFilter) return;
      if (q && !p.name.toLowerCase().includes(q)) return;

      const availVars = (p.variants || []).filter((v) => v.isAvailable !== false);
      if (availVars.length === 0) return;

      list.push({
        id: p._id,
        itemType: 'product',
        title: p.name,
        price: Number(p.startingPrice ?? availVars[0]?.price ?? 0),
        image: p.image?.url || '',
        raw: p,
        variants: availVars,
        spiceOptions: p.spiceOptions || [],
        extras: (p.extras || []).filter((e) => e.isAvailable !== false),
      });
    });

    deals.forEach((d) => {
      if (!d.isActive) return;
      if (menuFilter !== 'all' && menuFilter !== 'deals') return;
      if (q && !d.name.toLowerCase().includes(q)) return;

      list.push({
        id: d._id,
        itemType: 'deal',
        title: d.name,
        price: Number(d.price || 0),
        image: d.image?.url || '',
        raw: d,
        variants: [{ _id: d._id, name: d.badge || 'Deal Bundle', price: Number(d.price || 0) }],
        spiceOptions: [],
        extras: [],
      });
    });

    drinks.forEach((dr) => {
      if (!dr.isAvailable) return;
      if (menuFilter !== 'all' && menuFilter !== 'drinks') return;
      if (q && !dr.name.toLowerCase().includes(q)) return;

      const availVars = (dr.variants || []).filter((v) => v.isAvailable !== false);
      if (availVars.length === 0) return;

      list.push({
        id: dr._id,
        itemType: 'drink',
        title: dr.name,
        price: Number(dr.startingPrice ?? availVars[0]?.price ?? 0),
        image: dr.image?.url || '',
        raw: dr,
        variants: availVars.map((v) => ({ ...v, name: v.size })),
        spiceOptions: [],
        extras: [],
      });
    });

    return list;
  }, [products, deals, drinks, menuFilter, menuSearch]);

  const appendTicketEntry = useCallback((entry) => {
    const key = buildTicketKey(entry);
    playSoundEvent('localAddItem');
    setTicketItems((prev) => {
      const idx = prev.findIndex((item) => item.key === key);
      if (idx !== -1) {
        const next = [...prev];
        next[idx] = { ...next[idx], qty: next[idx].qty + (entry.qty || 1) };
        return next;
      }
      return [...prev, { ...entry, key, qty: entry.qty || 1 }];
    });
  }, []);

  const handleCatalogClick = (menuItem) => {
    // Only open portion/size picker if the item has multiple sizes (no spice/extras popup in Local POS)
    if (menuItem.variants.length > 1) {
      playSoundEvent('localQtyChange');
      setOptionTarget(menuItem);
      return;
    }

    const firstVar = menuItem.variants[0];
    appendTicketEntry({
      itemType: menuItem.itemType,
      itemId: menuItem.id,
      variantId: menuItem.itemType === 'deal' ? undefined : firstVar?._id,
      variantName: firstVar?.name || '',
      spiceLevel: '',
      extras: [],
      title: menuItem.title,
      unitPrice: Number(firstVar?.price ?? menuItem.price ?? 0),
      qty: 1,
    });
  };

  const changeTicketQty = (key, delta) => {
    playSoundEvent('localQtyChange', { isRemove: delta < 0 });
    setTicketItems((prev) =>
      prev
        .map((item) => (item.key === key ? { ...item, qty: item.qty + delta } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const clearTicket = () => {
    setTicketItems([]);
    setCustomerName('');
    setCustomerPhone('');
    setKitchenNote('');
    setDiscountInput('');
    setTransactionId('');
    setEditingOrder(null);
    setTableInput(null);
    try {
      localStorage.removeItem(POS_DRAFT_KEY);
    } catch {
      // ignore
    }
  };

  const addCustomTicketItem = ({ name, price, qty = 1 }) => {
    const cleanName = String(name || '').trim();
    const numPrice = Number(price);
    const numQty = Math.max(1, parseInt(qty, 10) || 1);
    if (!cleanName) {
      showToast('Please enter a name for the custom item or charge.', 'error');
      return false;
    }
    if (Number.isNaN(numPrice) || numPrice < 0) {
      showToast('Please enter a valid price (0 or more).', 'error');
      return false;
    }
    appendTicketEntry({
      itemType: 'custom',
      itemId: null,
      variantName: 'Counter Item',
      spiceLevel: '',
      extras: [],
      title: cleanName,
      unitPrice: numPrice,
      qty: numQty,
    });
    return true;
  };

  const startNewTableOrder = (tName) => {
    setEditingOrder(null);
    setOrderType('dine_in');
    setTableInput(tName);
    setTicketItems([]);
    setLocalTab('pos');
  };

  const startAddingToOrder = (order) => {
    setEditingOrder(order);
    setOrderType('dine_in');
    setTableInput(order.tableNumber || '');
    setTicketItems([]);
    setKitchenNote('');
    setLocalTab('pos');
    showToast(`Select dishes to add to #${order.orderCode}`, 'success');
  };

  const ticketSubtotal = useMemo(
    () => ticketItems.reduce((sum, item) => sum + item.unitPrice * item.qty, 0),
    [ticketItems]
  );

  const numericDiscount = Math.min(Math.max(0, Number(discountInput || 0)), ticketSubtotal);
  const ticketTaxInfo = useMemo(
    () =>
      computeTaxPreview({
        subtotal: ticketSubtotal,
        discount: numericDiscount,
        deliveryFee: 0,
        paymentMethod,
        orderChannel: 'local',
        kpraConfig: settings?.kpra,
      }),
    [ticketSubtotal, numericDiscount, paymentMethod, settings?.kpra]
  );
  const ticketTotal = ticketTaxInfo.totalAmount;

  const submitCounterOrder = async ({ printAction = 'none' } = {}) => {
    if (submittingOrder) return;

    if (ticketItems.length === 0) {
      showToast('Please add at least one item to the order.', 'error');
      return;
    }

    if (!editingOrder && orderType === 'dine_in') {
      if (!tableNumber.trim()) {
        showToast('Please select a free table first.', 'error');
        return;
      }
      if (openOrdersByTable.has(tableNumber.trim().toLowerCase())) {
        showToast(
          `${tableNumber} is already busy. Open that table to add items or collect payment first.`,
          'error'
        );
        return;
      }
    }

    const apiItems = ticketItems.map((item) =>
      item.itemType === 'custom'
        ? {
            itemType: 'custom',
            name: item.title,
            unitPrice: Number(item.unitPrice || 0),
            variantName: item.variantName || 'Counter Item',
            qty: item.qty,
          }
        : {
            itemType: item.itemType,
            itemId: item.itemId,
            ...(item.variantId ? { variantId: item.variantId } : {}),
            variantName: item.variantName || '',
            spiceLevel: item.spiceLevel || '',
            extras: item.extras || [],
            qty: item.qty,
          }
    );

    setSubmittingOrder(true);
    try {
      if (reviewRequestTarget) {
        const res = await approveTableRequestApi(reviewRequestTarget._id, {
          items: apiItems,
          note: kitchenNote.trim() || undefined,
          billQrType: activeQrAccount ? activeQrAccount.type : '',
          billQrAccountId: activeQrAccount?._id ? String(activeQrAccount._id) : '',
        });
        const { order: approvedOrder, addedItems } = res.data?.data || {};
        if (approvedOrder) {
          dispatch(updateOrderInStore(approvedOrder));
          if (printAction === 'kot') {
            printKitchenSlip(approvedOrder, {
              itemsOverride: addedItems,
              subtitle: `${reviewRequestTarget.tableName || 'TABLE'} · QR ORDER SLIP`,
            });
          }
          showToast(`Confirmed items for #${approvedOrder.orderCode}!`);
          playSoundEvent('localOrderPlaced');
        }
        setReviewRequestTarget(null);
        clearTicket();
        setLocalTab('tables');
        await fetchStats(true);
        return;
      }

      if (editingOrder) {
        const res = await appendOrderItemsApi(editingOrder._id, {
          items: apiItems,
          notes: kitchenNote.trim() || undefined,
        });
        const { order: updatedOrder, addedItems } = res.data?.data || {};
        if (updatedOrder) {
          dispatch(updateOrderInStore(updatedOrder));
          if (printAction === 'kot') {
            printKitchenSlip(updatedOrder, {
              itemsOverride: addedItems,
              subtitle: 'NEW ITEMS KITCHEN SLIP',
            });
          }
          showToast(`Added new items to #${updatedOrder.orderCode}`);
          playSoundEvent('localOrderPlaced', { voiceOverride: 'Order updated' });
        }
        clearTicket();
        setLocalTab('orders');
        await fetchStats(true);
        return;
      }

      const payload = {
        orderType,
        tableNumber: orderType === 'dine_in' ? tableNumber.trim() : '',
        customer: {
          name: customerName.trim(),
          phone: customerPhone.trim(),
          notes: kitchenNote.trim(),
        },
        items: apiItems,
        paymentMethod: 'cod',
        paymentStatus: 'unpaid',
        billQrType: activeQrAccount ? activeQrAccount.type : '',
        billQrAccountId: activeQrAccount?._id ? String(activeQrAccount._id) : '',
        status: 'preparing',
        discount: numericDiscount,
      };

      const res = await createLocalOrderApi(payload);
      const created = res.data?.data;
      if (created) {
        if (printAction === 'kot') {
          printKitchenSlip(created);
        }
        showToast(`Order #${created.orderCode} placed in Local Orders!`);
        playSoundEvent('localOrderPlaced');
      }
      clearTicket();
      setLocalTab('orders');
      await fetchStats(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save order.', 'error');
    } finally {
      setSubmittingOrder(false);
    }
  };

  const settleOpenOrder = async (
    order,
    { paymentMethod: nextMethod, transactionId: tid = '', printAfter = true } = {}
  ) => {
    if (!order?._id) return;
    setSettlingOrderId(order._id);
    try {
      const res = await updateOrderStatusApi(order._id, {
        status: 'delivered',
        markPaid: true,
        ...(nextMethod ? { paymentMethod: nextMethod } : {}),
        ...(tid.trim() ? { transactionId: tid.trim() } : {}),
      });
      const updated = res.data?.data;
      if (updated) {
        dispatch(updateOrderInStore(updated));
        if (printAfter) {
          printCustomerBill(updated, settings || {});
        }
        showToast(`Order #${updated.orderCode} settled & marked Paid!`);
        playSoundEvent('localPaymentConfirmed');
      }
      setSettleTarget(null);
      if (editingOrder?._id === order._id) clearTicket();
      await fetchStats(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not settle order.', 'error');
    } finally {
      setSettlingOrderId(null);
    }
  };

  const cancelLocalOrder = async (order) => {
    if (!order?._id) return;
    setSettlingOrderId(order._id);
    try {
      const res = await updateOrderStatusApi(order._id, {
        status: 'cancelled',
        cancelReason: 'Cancelled at Local Counter',
      });
      if (res.data?.data) {
        dispatch(updateOrderInStore(res.data.data));
        showToast(`Order #${order.orderCode} cancelled.`);
      }
      await fetchStats(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not cancel order.', 'error');
    } finally {
      setSettlingOrderId(null);
    }
  };

  const deleteLocalOrder = async (order) => {
    if (!order?._id) return;
    setSettlingOrderId(order._id);
    try {
      const res = await deleteOrderApi(order._id);
      dispatch(removeOrderFromStore(order._id));
      if (editingOrder?._id === order._id) clearTicket();
      showToast(res.data?.message || `Order #${order.orderCode} deleted.`);
      await fetchStats(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not delete order.', 'error');
    } finally {
      setSettlingOrderId(null);
    }
  };

  const saveTablesList = async (nextTables, successMsg) => {
    setSavingTables(true);
    try {
      const cleanPayload = nextTables.map((t) => ({
        ...(t._id ? { _id: t._id } : {}),
        name: t.name.trim(),
        seats: Number(t.seats || 4),
        isActive: t.isActive !== false,
      }));
      const res = await updateSettingsApi({ tables: cleanPayload });
      if (res.data?.data) {
        dispatch(setSettings(res.data.data));
        showToast(successMsg || 'Tables updated!');
      }
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to update tables.', 'error');
    } finally {
      setSavingTables(false);
    }
  };

  const updateQrBaseUrl = (val) => {
    setQrBaseUrl(val);
    try {
      localStorage.setItem(QR_BASE_URL_KEY, val);
    } catch {
      // ignore
    }
  };

  const buildTableUrl = (tableOrId) => {
    const cleanBase = (qrBaseUrl || resolveDefaultFrontendUrl()).trim().replace(/\/$/, '');
    const id =
      typeof tableOrId === 'string'
        ? tableOrId
        : tableOrId?._id
          ? String(tableOrId._id)
          : '';
    return id ? `${cleanBase}/t/${id}` : `${cleanBase}/`;
  };

  const handlePrintTableQr = async (tableOrName) => {
    try {
      const label = typeof tableOrName === 'string' ? tableOrName : tableOrName?.name;
      await printTableQrCard(label, buildTableUrl(tableOrName));
    } catch {
      showToast('Failed to generate printable QR.', 'error');
    }
  };

  const pendingTableRequests = useMemo(
    () => (Array.isArray(stats?.pendingTableRequests) ? stats.pendingTableRequests : []),
    [stats]
  );

  const pendingRequestsByTable = useMemo(() => {
    const map = new Map();
    for (const req of pendingTableRequests) {
      const key = String(req.tableId);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(req);
    }
    return map;
  }, [pendingTableRequests]);

  const [reviewRequestTarget, setReviewRequestTarget] = useState(null);
  const [resolvingRequestId, setResolvingRequestId] = useState(null);

  const loadTableRequestIntoPos = (request) => {
    if (!request) return;
    const mappedItems = (request.items || []).map((it) => {
      const extrasNames = Array.isArray(it.extras)
        ? it.extras.map((ex) => (typeof ex === 'string' ? ex : ex?.name)).filter(Boolean)
        : [];
      const row = {
        itemType: it.itemType,
        itemId: String(it.itemId || ''),
        variantId: it.variantId || '',
        variantName: it.variantName || '',
        spiceLevel: it.spiceLevel || '',
        extras: extrasNames,
        title: it.name,
        unitPrice: Number(it.unitPrice || 0),
        qty: Number(it.qty || 1),
      };
      return { ...row, key: buildTicketKey(row) };
    });

    const existingOpen = openOrdersByTable.get(
      String(request.tableName || '').trim().toLowerCase()
    );
    setReviewRequestTarget(request);
    setEditingOrder(existingOpen || null);
    setOrderType('dine_in');
    setTableNumber(request.tableName || '');
    setKitchenNote(request.note || '');
    setTicketItems(mappedItems);
    setLocalTab('pos');
  };

  const cancelReviewRequest = () => {
    setReviewRequestTarget(null);
    clearTicket();
  };

  const rejectTableRequest = async (request) => {
    if (!request?._id || resolvingRequestId) return;
    setResolvingRequestId(request._id);
    try {
      await rejectTableRequestApi(request._id, 'Rejected by staff');
      showToast(`Removed request from ${request.tableName || 'table'}.`);
      if (reviewRequestTarget?._id === request._id) {
        setReviewRequestTarget(null);
        clearTicket();
      }
      await fetchStats(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'Could not reject request.', 'error');
    } finally {
      setResolvingRequestId(null);
    }
  };

  const retryLocalKpra = async (order) => {
    if (!order || settlingOrderId === order._id) return;
    setSettlingOrderId(order._id);
    try {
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
      fetchStats(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'KPRA retry failed.', 'error');
    } finally {
      setSettlingOrderId(null);
    }
  };

  return {
    stats,
    periodKey,
    loadingStats,
    loadingPeriod,
    changePeriod,
    statsError,
    fetchStats,
    settings,
    paymentAccounts,
    qrPaymentAccounts,
    activeQrAccount,
    selectBillQrAccount,
    categories,
    tables,
    openOrdersByTable,

    // Local tabs
    localTab,
    setLocalTab,

    // Menu & POS
    menuFilter,
    setMenuFilter,
    menuSearch,
    setMenuSearch,
    posMenuItems,
    optionTarget,
    setOptionTarget,
    appendTicketEntry,
    addCustomTicketItem,
    handleCatalogClick,

    // Ticket
    orderType,
    setOrderType,
    tableNumber,
    setTableNumber,
    editingOrder,
    setEditingOrder,
    ticketItems,
    changeTicketQty,
    clearTicket,
    startNewTableOrder,
    startAddingToOrder,
    customerName,
    setCustomerName,
    customerPhone,
    setCustomerPhone,
    kitchenNote,
    setKitchenNote,
    discountInput,
    setDiscountInput,
    billQrType,
    setBillQrType,
    paymentMethod,
    setPaymentMethod,
    transactionId,
    setTransactionId,
    ticketSubtotal,
    numericDiscount,
    ticketTaxInfo,
    ticketTotal,
    submittingOrder,
    submitCounterOrder,

    // Tables, Settle & QR
    savingTables,
    saveTablesList,
    settlingOrderId,
    settleTarget,
    setSettleTarget,
    settleOpenOrder,
    cancelLocalOrder,
    deleteLocalOrder,
    retryLocalKpra,
    qrModalTable,
    setQrModalTable,
    qrBaseUrl,
    updateQrBaseUrl,
    buildTableUrl,
    handlePrintTableQr,
    pendingTableRequests,
    pendingRequestsByTable,
    reviewRequestTarget,
    resolvingRequestId,
    loadTableRequestIntoPos,
    cancelReviewRequest,
    rejectTableRequest,

    // Printing & Toast
    printKitchenSlip,
    printCustomerBill: (order) => printCustomerBill(order, settings || {}),
    toast,
    clearToast,
    showToast,
  };
}
