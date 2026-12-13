import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import {
  getTableStateApi,
  submitTableRequestApi,
  createTableSocket,
} from '../api/tableApi';
import { getMenuBundleApi } from '../api/menuApi';
import {
  addCartItem,
  changeCartItemQty,
  clearCart,
  resetVisitState,
  setRequestNote,
  setTableCode,
} from '../redux/tableSlice';
import {
  codeStorageKey,
  getTableIdFromLocation,
  makeRequestId,
} from '../utils/tableHelpers';

export function useTableSession(paramTableId = '') {
  const dispatch = useDispatch();
  const tableId = useMemo(
    () => paramTableId || getTableIdFromLocation(),
    [paramTableId]
  );

  const { cart, requestNote, tableCode } = useSelector((state) => state.table);

  const [tableState, setTableState] = useState(null);
  const [menuData, setMenuData] = useState({
    categories: [],
    products: [],
    deals: [],
    drinks: [],
  });
  const [loading, setLoading] = useState(() => Boolean(tableId));
  const [refreshing, setRefreshing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [socketLive, setSocketLive] = useState(false);
  const [visitClosedNotice, setVisitClosedNotice] = useState(false);
  const [toast, setToast] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');

  const pendingReqIdRef = useRef('');
  const lastVisitVersionRef = useRef(null);

  const showToast = useCallback((msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 3200);
  }, []);

  const loadTableState = useCallback(
    async (silent = false) => {
      if (!tableId) return;
      try {
        if (!silent) setRefreshing(true);
        const res = await getTableStateApi(tableId);
        const data = res.data?.data;
        if (data) {
          const nextVer = Number(data.table?.visitVersion || 1);
          if (
            lastVisitVersionRef.current !== null &&
            lastVisitVersionRef.current !== nextVer
          ) {
            dispatch(resetVisitState());
            setVisitClosedNotice(true);
          }
          lastVisitVersionRef.current = nextVer;

          try {
            const saved = sessionStorage.getItem(codeStorageKey(tableId, nextVer));
            if (saved && /^\d{4}$/.test(saved)) {
              dispatch(setTableCode(saved));
            }
          } catch {
            // ignore storage errors
          }

          setTableState(data);
          setErrorMsg('');
        }
      } catch (err) {
        setErrorMsg(err.response?.data?.message || 'Unable to load table details.');
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [tableId, dispatch]
  );

  useEffect(() => {
    if (!tableId) return undefined;
    const initTimer = setTimeout(() => {
      loadTableState(true);
    }, 0);

    getMenuBundleApi()
      .then((bundle) => setMenuData(bundle))
      .catch(() => {});

    const socket = createTableSocket(tableId);
    socket.on('connect', () => setSocketLive(true));
    socket.on('disconnect', () => setSocketLive(false));
    socket.on('table_updated', (payload) => {
      if (payload?.visitClosed) {
        setVisitClosedNotice(true);
      }
      loadTableState(true);
    });

    const poll = setInterval(() => loadTableState(true), 20000);
    return () => {
      clearTimeout(initTimer);
      clearInterval(poll);
      socket.disconnect();
    };
  }, [tableId, loadTableState]);

  const catalogItems = useMemo(() => {
    const out = [];
    for (const p of menuData.products || []) {
      if (p.isAvailable === false) continue;
      const vars = (p.variants || []).filter((v) => v.isAvailable !== false);
      const startPrice = Number(p.startingPrice ?? vars[0]?.price ?? 0);
      out.push({
        key: `product-${p._id}`,
        itemType: 'product',
        itemId: p._id,
        title: p.name,
        description: p.description || '',
        isPopular: Boolean(p.isPopular),
        categoryId: p.category?._id || p.category || '',
        categoryName: p.category?.name || 'Menu',
        price: startPrice,
        image: p.image?.url || '',
        variants: vars,
        spiceLevels: p.spiceLevels || [],
        extras: (p.extras || []).filter((ex) => ex.isAvailable !== false),
      });
    }
    for (const d of menuData.deals || []) {
      if (d.isActive === false) continue;
      out.push({
        key: `deal-${d._id}`,
        itemType: 'deal',
        itemId: d._id,
        title: d.title,
        description: d.description || '',
        isPopular: false,
        categoryId: 'deals',
        categoryName: 'Deals',
        price: Number(d.dealPrice || 0),
        image: d.image?.url || '',
        variants: [],
        spiceLevels: [],
        extras: [],
      });
    }
    for (const dr of menuData.drinks || []) {
      if (dr.isAvailable === false) continue;
      const vars = (dr.variants || [])
        .filter((v) => v.isAvailable !== false)
        .map((v) => ({
          _id: v._id,
          name: v.size,
          price: v.price,
        }));
      out.push({
        key: `drink-${dr._id}`,
        itemType: 'drink',
        itemId: dr._id,
        title: dr.name,
        description: dr.description || '',
        isPopular: false,
        categoryId: 'drinks',
        categoryName: 'Drinks',
        price: Number(vars[0]?.price ?? 0),
        image: dr.image?.url || '',
        variants: vars,
        spiceLevels: [],
        extras: [],
      });
    }
    return out;
  }, [menuData]);

  const addDishToCart = useCallback(
    (entry) => {
      dispatch(addCartItem(entry));
      pendingReqIdRef.current = makeRequestId();
      showToast(`Added ${entry.title}`);
    },
    [dispatch, showToast]
  );

  const changeQty = useCallback(
    (sig, delta) => {
      dispatch(changeCartItemQty({ sig, delta }));
      pendingReqIdRef.current = makeRequestId();
    },
    [dispatch]
  );

  const hasSavedCode = useMemo(() => {
    const ver = tableState?.table?.visitVersion;
    if (!tableId || !ver) return false;
    try {
      const saved = sessionStorage.getItem(codeStorageKey(tableId, ver));
      return Boolean(saved && /^\d{4}$/.test(saved) && saved === tableCode);
    } catch {
      return false;
    }
  }, [tableId, tableState?.table?.visitVersion, tableCode]);

  const sendCartToStaff = async (onSuccess, codeOverride = null) => {
    if (submitting || cart.length === 0) return;

    const cleanCode = String(codeOverride ?? tableCode ?? '').trim();
    if (!/^\d{4}$/.test(cleanCode)) {
      setSubmitError('Please enter the 4-digit table code from your waiter.');
      return;
    }

    if (!pendingReqIdRef.current) {
      pendingReqIdRef.current = makeRequestId();
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      await submitTableRequestApi(tableId, {
        code: cleanCode,
        requestId: pendingReqIdRef.current,
        items: cart.map((it) => ({
          itemType: it.itemType,
          itemId: it.itemId,
          ...(it.variantId ? { variantId: it.variantId } : {}),
          variantName: it.variantName || '',
          spiceLevel: it.spiceLevel || '',
          extras: it.extras || [],
          qty: it.qty,
        })),
        note: String(requestNote || '').trim(),
      });

      try {
        sessionStorage.setItem(
          codeStorageKey(tableId, tableState?.table?.visitVersion),
          cleanCode
        );
      } catch {
        // ignore storage errors
      }

      dispatch(clearCart());
      pendingReqIdRef.current = '';
      showToast('Sent to staff! Waiting for confirmation.');
      await loadTableState(true);
      if (onSuccess) onSuccess();
    } catch (err) {
      const msg =
        err.response?.data?.message ||
        (!err.response
          ? 'Cannot reach restaurant server. Please check your connection and try again.'
          : 'Could not send order request.');
      setSubmitError(msg);
      if (err.response?.status === 403) {
        try {
          sessionStorage.removeItem(
            codeStorageKey(tableId, tableState?.table?.visitVersion)
          );
        } catch {
          // ignore
        }
      }
    } finally {
      setSubmitting(false);
    }
  };

  return {
    tableId,
    tableState,
    menuData,
    catalogItems,
    loading,
    refreshing,
    errorMsg,
    socketLive,
    visitClosedNotice,
    setVisitClosedNotice,
    toast,
    showToast,
    loadTableState,
    cart,
    requestNote,
    setRequestNote: (v) => dispatch(setRequestNote(v)),
    tableCode,
    setTableCode: (v) => dispatch(setTableCode(v)),
    hasSavedCode,
    submitting,
    submitError,
    setSubmitError,
    addDishToCart,
    changeQty,
    sendCartToStaff,
  };
}
