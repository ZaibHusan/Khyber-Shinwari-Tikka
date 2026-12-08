import { useState, useEffect, useMemo, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  getDashboardStatsApi,
  createLocalOrderApi,
  appendOrderItemsApi,
  updateOrderStatusApi,
} from '../api/orderApi';
import { getAdminProductsApi } from '../api/productApi';
import { getAdminDrinksApi } from '../api/drinkApi';
import { getAdminDealsApi } from '../api/dealApi';
import { getAdminCategoriesApi } from '../api/categoryApi';
import { getAdminSettingsApi, updateSettingsApi } from '../api/settingsApi';
import { addOrderToStore, updateOrderInStore } from '../redux/orderSlice';
import { setProducts } from '../redux/productSlice';
import { setDrinks } from '../redux/drinkSlice';
import { setDeals } from '../redux/dealSlice';
import { setCategories } from '../redux/categorySlice';
import { setSettings } from '../redux/settingsSlice';
import { printKitchenSlip, printCustomerBill, printTableQrCard } from '../utils/printOrder';

const QR_BASE_URL_KEY = 'kst_admin_qr_base_url';

function resolveDefaultFrontendUrl() {
  const envUrl = (import.meta.env.VITE_FRONTEND_URL || 'http://localhost:5173').replace(/\/$/, '');
  if (typeof window !== 'undefined') {
    const host = window.location.hostname;
    if (
      host &&
      host !== 'localhost' &&
      host !== '127.0.0.1' &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(envUrl)
    ) {
      return envUrl.replace(/\/\/(localhost|127\.0\.0\.1)/i, `//${host}`);
    }
  }
  return envUrl;
}

const normalizeExtrasKey = (extras = []) =>
  [...extras].sort((a, b) => a.localeCompare(b)).join('|');

const buildTicketKey = (item) =>
  [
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
  const [loadingStats, setLoadingStats] = useState(true);
  const [statsError, setStatsError] = useState(null);

  // Local Sub-Navigation ('tables' | 'pos' | 'orders' | 'sales')
  const [localTab, setLocalTab] = useState('tables');

  // POS Ticket State
  const [orderType, setOrderType] = useState('dine_in');
  const [tableInput, setTableInput] = useState(null);
  const [editingOrder, setEditingOrder] = useState(null);
  const [ticketItems, setTicketItems] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [kitchenNote, setKitchenNote] = useState('');
  const [discountInput, setDiscountInput] = useState('');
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
      if (saved && !/^https?:\/\/(localhost|127\.0\.0\.1)/i.test(saved)) {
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

  const fetchStats = useCallback(async (silent = false) => {
    try {
      if (!silent) setLoadingStats(true);
      const res = await getDashboardStatsApi();
      setStats(res.data?.data || null);
      setStatsError(null);
    } catch (err) {
      if (!silent) {
        setStatsError(err.response?.data?.message || 'Unable to load live dashboard data.');
      }
    } finally {
      if (!silent) setLoadingStats(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    getDashboardStatsApi()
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
      fetchStats(true);
    }, 30000);

    return () => {
      active = false;
      clearInterval(timer);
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

  const tableNumber =
    tableInput !== null
      ? tableInput
      : orderType === 'dine_in' && !editingOrder
        ? tables[0]?.name || ''
        : '';

  const setTableNumber = useCallback((val) => {
    setTableInput(val);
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
    const hasChoices =
      menuItem.variants.length > 1 ||
      menuItem.spiceOptions.length > 0 ||
      menuItem.extras.length > 0;

    if (hasChoices) {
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
  const ticketTotal = Math.max(0, ticketSubtotal - numericDiscount);

  const submitCounterOrder = async ({ settleImmediately = false, printAction = 'kot' } = {}) => {
    if (ticketItems.length === 0) {
      showToast('Please tap at least one dish to add to the bill.', 'error');
      return;
    }

    if (!editingOrder && orderType === 'dine_in' && !tableNumber.trim()) {
      showToast('Please select or enter a Table name/number.', 'error');
      return;
    }

    const apiItems = ticketItems.map((item) => ({
      itemType: item.itemType,
      itemId: item.itemId,
      ...(item.variantId ? { variantId: item.variantId } : {}),
      variantName: item.variantName || '',
      spiceLevel: item.spiceLevel || '',
      extras: item.extras || [],
      qty: item.qty,
    }));

    setSubmittingOrder(true);
    try {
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
              subtitle: 'ADD-ON KITCHEN SLIP',
            });
          } else if (printAction === 'bill') {
            printCustomerBill(updatedOrder, settings || {});
          }
          showToast(`Added items to #${updatedOrder.orderCode}`);
        }
        clearTicket();
        setLocalTab('tables');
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
        paymentMethod,
        paymentStatus: settleImmediately ? 'paid' : 'unpaid',
        transactionId: paymentMethod !== 'cod' ? transactionId.trim() : '',
        status: settleImmediately ? 'delivered' : 'preparing',
        discount: numericDiscount,
      };

      const res = await createLocalOrderApi(payload);
      const created = res.data?.data;
      if (created) {
        dispatch(addOrderToStore(created));
        if (printAction === 'kot') {
          printKitchenSlip(created);
        } else if (printAction === 'bill') {
          printCustomerBill(created, settings || {});
        } else if (printAction === 'both') {
          printKitchenSlip(created);
          setTimeout(() => printCustomerBill(created, settings || {}), 550);
        }
        showToast(res.data?.message || `Order #${created.orderCode} saved!`);
      }
      clearTicket();
      if (!settleImmediately && orderType === 'dine_in') {
        setLocalTab('tables');
      }
      await fetchStats(true);
    } catch (err) {
      showToast(err.response?.data?.message || 'Failed to save counter order.', 'error');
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

  // Table QR points cleanly to the real website storefront until dedicated QR Table sub-web is created
  const buildTableUrl = () => {
    const cleanBase = (qrBaseUrl || resolveDefaultFrontendUrl()).trim().replace(/\/$/, '');
    return `${cleanBase}/`;
  };

  const handlePrintTableQr = async (tName) => {
    try {
      await printTableQrCard(tName, buildTableUrl(tName));
    } catch {
      showToast('Failed to generate printable QR.', 'error');
    }
  };

  return {
    stats,
    loadingStats,
    statsError,
    fetchStats,
    settings,
    paymentAccounts,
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
    paymentMethod,
    setPaymentMethod,
    transactionId,
    setTransactionId,
    ticketSubtotal,
    numericDiscount,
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
    qrModalTable,
    setQrModalTable,
    qrBaseUrl,
    updateQrBaseUrl,
    buildTableUrl,
    handlePrintTableQr,

    // Printing & Toast
    printKitchenSlip,
    printCustomerBill: (order) => printCustomerBill(order, settings || {}),
    toast,
    clearToast,
    showToast,
  };
}
