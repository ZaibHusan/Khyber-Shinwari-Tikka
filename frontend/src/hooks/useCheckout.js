import { useState, useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import { placeOrderApi, getCustomerProfileApi } from '../api/orderApi';
import { useSettings } from './useSettings';
import { clearCart, changeCartQty, removeCartItem } from '../redux/cartSlice';
import { openLocationModal, setFulfillment } from '../redux/fulfillmentSlice';
import { getSavedCustomer, saveCustomer } from '../utils/customerStorage';
import { computeTaxPreview } from '../utils/taxHelper';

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

  // 4. Submission state
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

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

  // 5. Recognize returning customer when valid Pakistani phone is entered
  const handlePhoneBlur = async () => {
    const cleaned = phone.trim();
    if (!PK_PHONE_REGEX.test(cleaned)) return;

    try {
      const res = await getCustomerProfileApi(cleaned);
      const data = res.data?.data;
      const cust = data?.deviceVerified ? data?.customer : null;
      if (!cust) return;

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
    } catch {
      // Silent fallback if guest is new
    }
  };

  // 6. Place real order via POST /api/orders (multipart/form-data)
  const handlePlaceOrder = async (e) => {
    e.preventDefault();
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
    if (activePaymentMethod !== 'cod' && !screenshotFile && !transactionId.trim()) {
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
    submitting,
    formError,
    handlePhoneBlur,
    handlePlaceOrder,
    openLocationPicker: () => dispatch(openLocationModal()),
    changeQty: (id, delta) => dispatch(changeCartQty({ id, delta })),
    removeItem: (id) => dispatch(removeCartItem(id)),
  };
}
