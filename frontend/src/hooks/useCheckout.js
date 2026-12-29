import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  placeOrderApi,
  getCustomerProfileApi,
  unlockCustomerWithPinApi,
  setCustomerPinApi,
} from '../api/orderApi';
import { useSettings } from './useSettings';
import { clearCart, changeCartQty, removeCartItem } from '../redux/cartSlice';
import { openLocationModal, setFulfillment } from '../redux/fulfillmentSlice';
import { getSavedCustomer, saveCustomer } from '../utils/customerStorage';
import { computeTaxPreview } from '../utils/taxHelper';
import { buildCustomerWhatsappOrderUrl } from '../utils/whatsappOrder';
import { trackBeginCheckout, trackPurchase } from '../utils/analytics';

const PK_PHONE_REGEX = /^03\d{2}-?\d{7}$/;

export function useCheckout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();

  // 1. Live store settings, fulfillment & cart
  const { settings } = useSettings();
  const cart = useSelector((state) => state.cart?.items || []);
  const { orderType, area, deliveryFee, tableNumber, deliveryZones } =
    useSelector((state) => state.fulfillment);

  // 2. Form fields (prefilled from recognized localStorage customer)
  const initialCustomer = useMemo(() => getSavedCustomer(), []);
  const [name, setName] = useState(initialCustomer?.name || '');
  const [phone, setPhone] = useState(initialCustomer?.phone || '');
  const [address, setAddress] = useState(initialCustomer?.lastAddress || '');
  const [notes, setNotes] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [localTable, setLocalTable] = useState(tableNumber || '');

  // 3. Payment state
  const [paymentMethod, setPaymentMethod] = useState('cod');
  const [transactionId, setTransactionId] = useState('');
  const [screenshotFile, setScreenshotFile] = useState(null);
  const [recognizedHint, setRecognizedHint] = useState('');

  // 4. Submission & Pre-Order PIN Gate state
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [phoneLock, setPhoneLock] = useState({ status: 'ok', phone: '' });
  const [pinInput, setPinInput] = useState('');
  const [pinLoading, setPinLoading] = useState(false);
  const [pinError, setPinError] = useState('');

  // Active delivery zones & payment accounts from backend settings
  const zones = useMemo(
    () => (settings?.deliveryZones || deliveryZones || []).filter((z) => z.isActive !== false),
    [settings, deliveryZones]
  );

  const paymentAccounts = useMemo(
    () => (settings?.paymentAccounts || []).filter((acc) => acc.isActive !== false),
    [settings]
  );

  const subtotal = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.priceValue || 0) * item.qty, 0),
    [cart]
  );

  const effectiveDeliveryFee =
    orderType === 'delivery' ? Number(deliveryFee || 0) : 0;

  const codTaxPreview = useMemo(
    () =>
      computeTaxPreview({
        subtotal,
        discount: 0,
        deliveryFee: effectiveDeliveryFee,
        paymentMethod: 'cod',
        orderChannel: 'web',
        kpraConfig: settings?.taxConfig,
      }),
    [subtotal, effectiveDeliveryFee, settings?.taxConfig]
  );

  const isStoreClosed = settings?.isAcceptingOrders === false;
  const codEnabled = settings?.codEnabled !== false;
  const maxCodAmount = Number(settings?.maxCodAmount ?? 5000);
  const codOverLimit = maxCodAmount > 0 && codTaxPreview.totalAmount > maxCodAmount;
  const isCodAllowed = codEnabled && !codOverLimit;

  // Auto-switch away from COD if order exceeds maxCodAmount or COD is disabled
  const activePaymentMethod =
    paymentMethod === 'cod' && !isCodAllowed
      ? paymentAccounts[0]?.type || 'easypaisa'
      : paymentMethod;

  const taxInfo = useMemo(
    () =>
      computeTaxPreview({
        subtotal,
        discount: 0,
        deliveryFee: effectiveDeliveryFee,
        paymentMethod: activePaymentMethod,
        orderChannel: 'web',
        kpraConfig: settings?.taxConfig,
      }),
    [subtotal, effectiveDeliveryFee, activePaymentMethod, settings?.taxConfig]
  );

  const grandTotal = taxInfo.totalAmount;
  const trackedCheckoutRef = useRef(false);

  useEffect(() => {
    if (!trackedCheckoutRef.current && cart.length > 0) {
      trackedCheckoutRef.current = true;
      trackBeginCheckout(cart, subtotal, orderType || 'delivery');
    }
  }, [cart, subtotal, orderType]);

  // 5. Recognize returning customer & check device/PIN lock BEFORE placing order
  const checkPhoneLock = useCallback(
    async (rawPhone) => {
      const cleaned = (rawPhone || '').trim();
      if (!PK_PHONE_REGEX.test(cleaned)) {
        setPhoneLock({ status: 'ok', phone: '' });
        return true;
      }

      try {
        const res = await getCustomerProfileApi(cleaned);
        const data = res.data?.data;

        if (data?.isBlocked) {
          setRecognizedHint('');
          setPhoneLock({ status: 'blocked', phone: cleaned });
          return false;
        }

        if (data?.exists && !data?.deviceVerified) {
          setRecognizedHint('');
          if (data.hasPin) {
            setPhoneLock({ status: 'needs_pin', phone: cleaned });
          } else if (data.pinResetPending) {
            setPhoneLock({ status: 'needs_set_pin', phone: cleaned });
          } else {
            setPhoneLock({ status: 'locked_other_device', phone: cleaned });
          }
          return false;
        }

        setPhoneLock({ status: 'ok', phone: cleaned });

        const cust = data?.deviceVerified ? data?.customer : null;
        if (cust) {
          const hasRealName = cust.name && cust.name.trim().toLowerCase() !== 'guest';
          if (!name.trim() && hasRealName) setName(cust.name);
          if (!address.trim() && cust.lastAddress) setAddress(cust.lastAddress);

          if (orderType === 'delivery' && !area && cust.lastArea) {
            const matchedZone = zones.find(
              (z) => z.areaName.trim().toLowerCase() === cust.lastArea.trim().toLowerCase()
            );
            if (matchedZone) {
              dispatch(
                setFulfillment({
                  orderType: 'delivery',
                  area: matchedZone.areaName,
                  deliveryFee: Number(matchedZone.deliveryFee || 0),
                })
              );
            }
          }
          if (hasRealName || cust.lastAddress || (cust.completedOrders || 0) > 0) {
            setRecognizedHint(
              `Welcome back, ${hasRealName ? cust.name : 'valued guest'}!`
            );
          }
          saveCustomer({
            phone: cust.phone || cleaned,
            name: cust.name,
            lastArea: cust.lastArea,
            lastAddress: cust.lastAddress,
            completedOrders: cust.completedOrders,
          });
        }
        return true;
      } catch {
        setPhoneLock({ status: 'ok', phone: cleaned });
        return true;
      }
    },
    [address, area, dispatch, name, orderType, zones]
  );

  useEffect(() => {
    const cleaned = phone.trim();
    if (!PK_PHONE_REGEX.test(cleaned)) {
      const resetTimer = setTimeout(() => {
        setPhoneLock({ status: 'ok', phone: '' });
        setPinInput('');
        setPinError('');
      }, 0);
      return () => clearTimeout(resetTimer);
    }

    const timer = setTimeout(() => {
      checkPhoneLock(cleaned);
    }, 350);
    return () => clearTimeout(timer);
  }, [phone, checkPhoneLock]);

  const handlePhoneBlur = () => {
    checkPhoneLock(phone);
  };

  const handleUnlockPin = async () => {
    const cleaned = phone.trim();
    const cleanPin = pinInput.replace(/\D/g, '').slice(0, 4);
    if (!/^\d{4}$/.test(cleanPin)) {
      setPinError('Please enter your 4-digit PIN.');
      return;
    }

    setPinLoading(true);
    setPinError('');
    try {
      if (phoneLock.status === 'needs_set_pin') {
        await setCustomerPinApi(cleaned, { pin: cleanPin });
      } else {
        await unlockCustomerWithPinApi(cleaned, cleanPin);
      }
      setPinInput('');
      setFormError('');
      await checkPhoneLock(cleaned);
    } catch (err) {
      setPinError(err.response?.data?.message || 'Incorrect 4-digit PIN.');
    } finally {
      setPinLoading(false);
    }
  };

  // 6. Place real order via POST /api/orders (multipart/form-data)
  // mode: 'website' | 'whatsapp'
  const handlePlaceOrder = async (e, mode = 'website') => {
    if (e?.preventDefault) e.preventDefault();
    if (submitting) return;

    if (isStoreClosed) {
      setFormError(settings?.closedMessage || 'Restaurant is currently closed.');
      return;
    }
    if (cart.length === 0) {
      setFormError('Your cart is empty. Please add items before placing an order.');
      return;
    }
    if (name.trim().length < 2) {
      setFormError('Please enter your full name (at least 2 characters).');
      return;
    }
    if (!PK_PHONE_REGEX.test(phone.trim())) {
      setFormError('Enter a valid Pakistani mobile number (e.g., 03001234567).');
      return;
    }
    if (orderType === 'delivery' && (!area || address.trim().length < 5)) {
      setFormError('Please select a Peshawar delivery area and enter your complete address.');
      return;
    }
    if (orderType === 'dine_in' && !localTable.trim()) {
      setFormError('Please enter your table number.');
      return;
    }

    // Verify device/PIN ownership BEFORE placing order
    const canProceed = await checkPhoneLock(phone);
    if (!canProceed) {
      setFormError(
        'Please unlock your existing account with your 4-digit PIN above (or use another mobile number) before placing an order.'
      );
      return;
    }

    if (
      mode !== 'whatsapp' &&
      activePaymentMethod !== 'cod' &&
      !screenshotFile &&
      !transactionId.trim()
    ) {
      setFormError('Please enter the Transaction ID or attach your payment screenshot.');
      return;
    }

    try {
      setSubmitting(true);
      setFormError('');

      const combinedNotes =
        orderType === 'takeaway' && pickupTime.trim()
          ? [`Pickup time: ${pickupTime.trim()}`, notes.trim()]
              .filter(Boolean)
              .join(' · ')
          : notes.trim();

      const customerPayload = {
        name: name.trim(),
        phone: phone.trim(),
        area: orderType === 'delivery' ? area : '',
        address: orderType === 'delivery' ? address.trim() : '',
        notes: combinedNotes.slice(0, 300),
      };

      const itemsPayload = cart.map((item) => ({
        itemType: item.itemType || 'product',
        itemId: item.itemId,
        ...(item.variantId ? { variantId: item.variantId } : {}),
        variantName: item.variantName || '',
        spiceLevel: item.spiceLevel || '',
        extras: Array.isArray(item.extras) ? item.extras : [],
        qty: item.qty,
      }));

      const formData = new FormData();
      formData.append('orderType', orderType || 'delivery');
      if (orderType === 'dine_in') {
        formData.append('tableNumber', localTable.trim());
      }
      formData.append('customer', JSON.stringify(customerPayload));
      formData.append('items', JSON.stringify(itemsPayload));
      formData.append('paymentMethod', activePaymentMethod);
      formData.append('orderSource', mode === 'whatsapp' ? 'whatsapp' : 'website');
      if (transactionId.trim()) {
        formData.append('transactionId', transactionId.trim());
      }
      formData.append('website', '');
      if (screenshotFile) {
        formData.append('paymentScreenshot', screenshotFile);
      }

      const res = await placeOrderApi(formData);
      const createdOrder = res.data?.data;

      if (createdOrder?.orderCode) {
        trackPurchase(createdOrder, mode);
        try {
          localStorage.setItem('kst_last_order_code', createdOrder.orderCode);
        } catch {
          // Ignore storage error
        }
        saveCustomer({
          phone: phone.trim(),
          name: name.trim(),
          lastArea: orderType === 'delivery' ? area || '' : undefined,
          lastAddress: orderType === 'delivery' ? address.trim() : undefined,
        });
        dispatch(clearCart());

        if (mode === 'whatsapp') {
          const whatsappOrderUrl = buildCustomerWhatsappOrderUrl(
            createdOrder,
            settings?.whatsapp || settings?.phone
          );
          window.location.href = whatsappOrderUrl;
          return;
        }

        navigate('/profile', {
          state: {
            highlightOrderCode: createdOrder.orderCode,
            createdOrder,
            promptSetPin: res.data?.hasPin === false,
          },
        });
      }
    } catch (err) {
      setFormError(
        err.response?.data?.message ||
          'Unable to place your order right now. Please check your details and try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return {
    settings,
    cart,
    orderType,
    area,
    zones,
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
    paymentMethod: activePaymentMethod,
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
    handleOrderViaWhatsapp: (e) => handlePlaceOrder(e, 'whatsapp'),
    openLocationPicker: () => dispatch(openLocationModal()),
    changeQty: (id, delta) => dispatch(changeCartQty({ id, delta })),
    removeItem: (id) => dispatch(removeCartItem(id)),
  };
}
