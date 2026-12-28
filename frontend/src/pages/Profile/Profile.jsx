import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  User,
  MapPin,
  RotateCw,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock,
  XCircle,
  Phone,
  LogOut,
  ArrowLeft,
  Package,
  Loader2,
  Pencil,
  X,
  Save,
  ChevronDown,
  ChevronUp,
  ChefHat,
  Flame,
  Bike,
  PackageCheck,
  ShieldCheck,
  Lock,
  KeyRound,
  AlertCircle,
  MessageCircle,
} from 'lucide-react';
import Navbar from '../../components/Navbar/Navbar';
import LocationModal from '../../components/LocationModal/LocationModal';
import Footer from '../../components/Footer/Footer';
import SeoHead from '../../components/SeoHead/SeoHead';
import PinBoxInput from '../../components/PinBoxInput/PinBoxInput';
import { ProfileSkeleton } from '../../components/Skeleton/Skeleton';
import {
  getCustomerProfileApi,
  updateCustomerProfileApi,
  setCustomerPinApi,
  unlockCustomerWithPinApi,
  trackOrderApi,
} from '../../api/orderApi';
import { useMenu } from '../../hooks/useMenu';
import { useSettings } from '../../hooks/useSettings';
import { addToCart } from '../../redux/cartSlice';
import { setFulfillment } from '../../redux/fulfillmentSlice';
import {
  getSavedCustomer,
  saveCustomer,
  clearSavedCustomer,
} from '../../utils/customerStorage';
import { buildCustomerOrderInquiryUrl } from '../../utils/whatsappOrder';
import './Profile.css';

const PK_PHONE_REGEX = /^03\d{2}-?\d{7}$/;

const isCompletedStatus = (status) =>
  status === 'delivered' || status === 'completed';

const isCancelledStatus = (status) => status === 'cancelled';

const isPendingStatus = (status) =>
  !isCompletedStatus(status) && !isCancelledStatus(status);

const STATUS_LABELS = {
  pending: 'Pending',
  placed: 'Order Placed',
  confirmed: 'Confirmed',
  preparing: 'Preparing',
  out_for_delivery: 'Out for Delivery',
  ready: 'Ready for Pickup',
  delivered: 'Completed',
  completed: 'Completed',
  cancelled: 'Cancelled',
};

const ORDER_TYPE_LABELS = {
  delivery: 'Delivery',
  takeaway: 'Pick-Up',
  dine_in: 'Dine-In',
};

const ORDER_FILTER_TABS = [
  { key: 'active', label: 'Processing' },
  { key: 'completed', label: 'Completed' },
  { key: 'cancelled', label: 'Cancelled' },
];

const DELIVERY_TRACK_STEPS = [
  { key: 'placed', label: 'Placed', icon: CheckCircle2 },
  { key: 'confirmed', label: 'Confirmed', icon: ChefHat },
  { key: 'preparing', label: 'Preparing', icon: Flame },
  { key: 'out_for_delivery', label: 'On Way', icon: Bike },
  { key: 'delivered', label: 'Completed', icon: PackageCheck },
];

const PICKUP_TRACK_STEPS = [
  { key: 'placed', label: 'Placed', icon: CheckCircle2 },
  { key: 'confirmed', label: 'Confirmed', icon: ChefHat },
  { key: 'preparing', label: 'Preparing', icon: Flame },
  { key: 'delivered', label: 'Completed', icon: PackageCheck },
];

const getTrackSteps = (orderType) =>
  orderType === 'takeaway' || orderType === 'dine_in'
    ? PICKUP_TRACK_STEPS
    : DELIVERY_TRACK_STEPS;

const getStepIndex = (status, orderType) => {
  const isPickupOrDine = orderType === 'takeaway' || orderType === 'dine_in';
  if (status === 'delivered' || status === 'completed') {
    return isPickupOrDine ? 3 : 4;
  }
  if (status === 'out_for_delivery' || status === 'ready') {
    return isPickupOrDine ? 2 : 3;
  }
  if (status === 'preparing') return 2;
  if (status === 'confirmed') return 1;
  return 0;
};

const getPaymentBadgeLabel = (paymentStatus, paymentMethod) => {
  if (paymentStatus === 'paid') return 'Paid';
  if (paymentStatus === 'pending_verification') return 'Verifying Slip';
  if (paymentStatus === 'rejected') return 'Rejected';
  return paymentMethod === 'cod' ? 'Cash on Delivery' : 'Unpaid';
};

export default function Profile() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const queryOrderCode =
    new URLSearchParams(location.search).get('order')?.trim().toUpperCase() || '';
  const highlightOrderCode = location.state?.highlightOrderCode || queryOrderCode;
  const promptSetPinOnArrival = Boolean(location.state?.promptSetPin);
  const whatsappOrderUrl = location.state?.whatsappOrderUrl || '';
  const { products, deals, drinks } = useMenu();
  const { settings } = useSettings();
  const storeZones = useSelector(
    (state) => state.fulfillment?.deliveryZones || []
  );
  const supportPhone = settings?.phone || '+92 333 9585884';
  const supportWaDigits = (settings?.whatsapp || settings?.phone || '923339585884').replace(/\D/g, '');

  const deliveryZones = useMemo(
    () =>
      (settings?.deliveryZones?.length
        ? settings.deliveryZones
        : storeZones
      ).filter((z) => z.isActive !== false),
    [settings, storeZones]
  );

  const [phoneInput, setPhoneInput] = useState(
    () => getSavedCustomer()?.phone || ''
  );
  const [profileData, setProfileData] = useState(null);
  const [loading, setLoading] = useState(() =>
    Boolean(phoneInput && PK_PHONE_REGEX.test(phoneInput.trim()))
  );
  const [searchedPhone, setSearchedPhone] = useState('');
  const activeWaPhone = (searchedPhone || phoneInput || '').trim();
  const supportWaHref = `https://wa.me/${
    supportWaDigits.startsWith('0') ? `92${supportWaDigits.slice(1)}` : supportWaDigits
  }?text=${encodeURIComponent(
    activeWaPhone
      ? `Assalam-o-Alaikum Raees Khan Khyber Shinwari Tikka! Please reset the 4-digit PIN for my account number: ${activeWaPhone}.`
      : 'Assalam-o-Alaikum Raees Khan Khyber Shinwari Tikka! Please reset my 4-digit account PIN on shinwaritikka.com.'
  )}`;
  const [errorMsg, setErrorMsg] = useState('');
  const [toastMsg, setToastMsg] = useState('');
  const [orderTab, setOrderTab] = useState('active');

  // Expanded order details & live tracking state
  const [expandedCode, setExpandedCode] = useState(
    () => highlightOrderCode || null
  );
  const [liveOrderMap, setLiveOrderMap] = useState({});
  const orderCardRefs = useRef({});

  // Edit details state
  const [isEditing, setIsEditing] = useState(false);
  const [editName, setEditName] = useState('');
  const [editArea, setEditArea] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // 4-Digit PIN setup / unlock state
  const [newPin, setNewPin] = useState('');
  const [confirmPin, setConfirmPin] = useState('');
  const [pinError, setPinError] = useState('');
  const [savingPin, setSavingPin] = useState(false);
  const [showPinModal, setShowPinModal] = useState(() => promptSetPinOnArrival);
  const [unlockPin, setUnlockPin] = useState('');
  const [unlockError, setUnlockError] = useState('');
  const [unlocking, setUnlocking] = useState(false);
  const [quickTrackCode, setQuickTrackCode] = useState(highlightOrderCode || '');
  const [quickTrackedOrder, setQuickTrackedOrder] = useState(null);
  const [quickTrackError, setQuickTrackError] = useState('');

  const showToast = (msg) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 2800);
  };

  const syncLocalAndForm = (data, fallbackPhone = '') => {
    const cust = data?.customer;
    if (!cust) return;
    setEditName(cust.name || '');
    setEditArea(cust.lastArea || '');
    setEditAddress(cust.lastAddress || '');
    saveCustomer({
      phone: cust.phone || fallbackPhone,
      name: cust.name,
      lastArea: cust.lastArea,
      lastAddress: cust.lastAddress,
      completedOrders: cust.completedOrders,
    });

    if (highlightOrderCode && Array.isArray(data?.recentOrders)) {
      const match = data.recentOrders.find(
        (o) => o.orderCode?.toUpperCase() === highlightOrderCode.toUpperCase()
      );
      if (match) {
        if (isCompletedStatus(match.status)) setOrderTab('completed');
        else if (isCancelledStatus(match.status)) setOrderTab('cancelled');
        else setOrderTab('active');
        setExpandedCode(match.orderCode);
      }
    }
  };

  const fetchCustomer = async (rawPhone) => {
    const clean = String(rawPhone || '').trim();
    if (!PK_PHONE_REGEX.test(clean)) {
      setErrorMsg('Enter a valid Pakistani mobile number (e.g. 03001234567).');
      return;
    }

    try {
      setLoading(true);
      setErrorMsg('');
      const res = await getCustomerProfileApi(clean);
      const data = res.data?.data || null;
      setProfileData(data);
      setSearchedPhone(clean);
      syncLocalAndForm(data, clean);
    } catch (err) {
      setErrorMsg(
        err.response?.data?.message || 'Unable to load orders right now.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const clean = phoneInput.trim();
    if (!clean || !PK_PHONE_REGEX.test(clean)) return undefined;

    let cancelled = false;
    getCustomerProfileApi(clean)
      .then((res) => {
        if (cancelled) return;
        const data = res.data?.data || null;
        setProfileData(data);
        setSearchedPhone(clean);
        syncLocalAndForm(data, clean);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoading(false);
        setErrorMsg(
          err.response?.data?.message || 'Unable to load orders right now.'
        );
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Poll live status every 15s when an active/processing order is expanded
  useEffect(() => {
    if (!expandedCode) return undefined;

    let cancelled = false;
    const refreshExpanded = async () => {
      try {
        const res = await trackOrderApi(expandedCode);
        const live = res.data?.data;
        if (!cancelled && live) {
          setLiveOrderMap((prev) => ({ ...prev, [expandedCode]: live }));
        }
      } catch {
        // Silent fallback to cached order data
      }
    };

    refreshExpanded();
    const timer = setInterval(refreshExpanded, 15000);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [expandedCode]);

  const handleToggleExpand = (orderCode) => {
    const next = expandedCode === orderCode ? null : orderCode;
    setExpandedCode(next);
    if (next) {
      setTimeout(() => {
        orderCardRefs.current[next]?.scrollIntoView({
          behavior: 'smooth',
          block: 'nearest',
        });
      }, 60);
    }
  };

  // Scroll highlighted order into view when arriving from Checkout / ActiveOrderBar / Footer
  useEffect(() => {
    if (!highlightOrderCode || !profileData?.recentOrders) return;
    const match = profileData.recentOrders.find(
      (o) => o.orderCode?.toUpperCase() === highlightOrderCode.toUpperCase()
    );
    if (match) {
      const timer = setTimeout(() => {
        orderCardRefs.current[match.orderCode]?.scrollIntoView({
          behavior: 'smooth',
          block: 'center',
        });
      }, 120);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [highlightOrderCode, profileData]);

  const handleLookupSubmit = (e) => {
    e.preventDefault();
    fetchCustomer(phoneInput);
  };

  const handleSwitchPhone = () => {
    setProfileData(null);
    setSearchedPhone('');
    setErrorMsg('');
    setIsEditing(false);
    setExpandedCode(null);
    setOrderTab('active');
    clearSavedCustomer();
    setPhoneInput('');
    setUnlockPin('');
    setUnlockError('');
    setNewPin('');
    setConfirmPin('');
    setPinError('');
    setShowPinModal(false);
    setQuickTrackedOrder(null);
    setQuickTrackError('');
  };

  const handleSetPin = async (e) => {
    e.preventDefault();
    const targetPhone = customer?.phone || searchedPhone;
    if (!/^\d{4}$/.test(newPin)) {
      setPinError('4-digit number PIN daalein (e.g. 1234).');
      return;
    }
    if (newPin !== confirmPin) {
      setPinError('Dono PIN match nahi kar rahe.');
      return;
    }
    try {
      setSavingPin(true);
      setPinError('');
      await setCustomerPinApi(targetPhone, {
        pin: newPin,
        orderCode: highlightOrderCode || undefined,
      });
      const wasResetFlow = Boolean(profileData?.pinResetPending && !profileData?.deviceVerified);
      setNewPin('');
      setConfirmPin('');
      setShowPinModal(false);
      if (wasResetFlow) {
        await fetchCustomer(targetPhone);
        showToast('Naya 4-Digit PIN save ho gaya! Account unlocked.');
      } else {
        setProfileData((prev) =>
          prev ? { ...prev, hasPin: true, deviceVerified: true, pinResetPending: false } : prev
        );
        showToast('4-Digit PIN save ho gaya! Ab aapka account safe hai.');
      }
    } catch (err) {
      setPinError(err.response?.data?.message || 'Unable to save PIN.');
    } finally {
      setSavingPin(false);
    }
  };

  const handleUnlockWithPin = async (e) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(unlockPin)) {
      setUnlockError('Apna 4-digit PIN daalein.');
      return;
    }
    try {
      setUnlocking(true);
      setUnlockError('');
      const res = await unlockCustomerWithPinApi(searchedPhone, unlockPin);
      const data = res.data?.data || null;
      setProfileData(data);
      setUnlockPin('');
      syncLocalAndForm(data, searchedPhone);
      showToast('Account unlocked on this device!');
    } catch (err) {
      setUnlockError(err.response?.data?.message || 'Galat PIN. Dobara try karein.');
    } finally {
      setUnlocking(false);
    }
  };

  const handleQuickTrack = async (e) => {
    e.preventDefault();
    const code = quickTrackCode.trim().toUpperCase();
    if (!code) return;
    try {
      setQuickTrackError('');
      const res = await trackOrderApi(code);
      setQuickTrackedOrder(res.data?.data || null);
    } catch (err) {
      setQuickTrackedOrder(null);
      setQuickTrackError(err.response?.data?.message || 'Order not found.');
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (savingProfile || !searchedPhone) return;

    try {
      setSavingProfile(true);
      const res = await updateCustomerProfileApi(searchedPhone, {
        name: editName.trim(),
        lastArea: editArea.trim(),
        lastAddress: editAddress.trim(),
      });
      const updatedCustomer = res.data?.data;
      if (updatedCustomer) {
        setProfileData((prev) => ({
          ...prev,
          customer: updatedCustomer,
        }));
        saveCustomer({
          phone: updatedCustomer.phone || searchedPhone,
          name: updatedCustomer.name,
          lastArea: updatedCustomer.lastArea,
          lastAddress: updatedCustomer.lastAddress,
          completedOrders: updatedCustomer.completedOrders,
        });

        if (updatedCustomer.lastArea) {
          const match = deliveryZones.find(
            (z) =>
              z.areaName.trim().toLowerCase() ===
              updatedCustomer.lastArea.trim().toLowerCase()
          );
          if (match) {
            dispatch(
              setFulfillment({
                orderType: 'delivery',
                area: match.areaName,
                deliveryFee: Number(match.deliveryFee || 0),
              })
            );
          }
        }
      }
      setIsEditing(false);
      showToast('Profile updated.');
    } catch (err) {
      showToast(
        err.response?.data?.message || 'Could not save your changes.'
      );
    } finally {
      setSavingProfile(false);
    }
  };

  const resolveItemImage = (item) => {
    const targetId = String(item.itemId || '');
    const targetName = String(item.name || '').trim().toLowerCase();

    if (item.itemType === 'deal') {
      const deal =
        deals.find((d) => String(d._id) === targetId) ||
        deals.find((d) => d.name.trim().toLowerCase() === targetName);
      return deal?.image?.url || '/images/shinwari-karahi-feast.jpg';
    }
    if (item.itemType === 'drink') {
      const drink =
        drinks.find((d) => String(d._id) === targetId) ||
        drinks.find((d) => d.name.trim().toLowerCase() === targetName);
      return drink?.image?.url || '/images/dish-pulao.jpg';
    }
    const prod =
      products.find((p) => String(p._id) === targetId) ||
      products.find((p) => p.name.trim().toLowerCase() === targetName);
    return prod?.image?.url || '/images/dish-karahi.jpg';
  };

  const handleReorder = (order) => {
    let addedCount = 0;

    (order.items || []).forEach((item) => {
      const targetId = String(item.itemId || '');
      const targetName = String(item.name || '').trim().toLowerCase();

      if (item.itemType === 'deal') {
        const deal =
          deals.find((d) => String(d._id) === targetId) ||
          deals.find((d) => d.name.trim().toLowerCase() === targetName);
        if (deal) {
          dispatch(
            addToCart({
              itemType: 'deal',
              itemId: deal._id,
              variantName: deal.badge || 'Deal Bundle',
              spiceLevel: '',
              extras: [],
              title: deal.name,
              image: deal.image?.url || '/images/shinwari-karahi-feast.jpg',
              priceValue: Number(deal.price || item.unitPrice || 0),
              qty: item.qty || 1,
            })
          );
          addedCount += 1;
        }
      } else if (item.itemType === 'drink') {
        const drink =
          drinks.find((d) => String(d._id) === targetId) ||
          drinks.find((d) => d.name.trim().toLowerCase() === targetName);
        if (drink) {
          const matchedVar =
            drink.variants?.find(
              (v) =>
                v.isAvailable !== false &&
                v.size.toLowerCase() ===
                  String(item.variantName || '').toLowerCase()
            ) || drink.variants?.[0];
          if (matchedVar) {
            dispatch(
              addToCart({
                itemType: 'drink',
                itemId: drink._id,
                variantId: matchedVar._id,
                variantName: matchedVar.size,
                spiceLevel: '',
                extras: [],
                title: `${drink.name} (${matchedVar.size})`,
                image: drink.image?.url || '/images/dish-pulao.jpg',
                priceValue: Number(matchedVar.price || 0),
                qty: item.qty || 1,
              })
            );
            addedCount += 1;
          }
        }
      } else {
        const prod =
          products.find((p) => String(p._id) === targetId) ||
          products.find((p) => p.name.trim().toLowerCase() === targetName);
        if (prod) {
          const matchedVar =
            prod.variants?.find(
              (v) =>
                v.isAvailable !== false &&
                v.name.toLowerCase() ===
                  String(item.variantName || '').toLowerCase()
            ) || prod.variants?.[0];
          if (matchedVar) {
            const extraNames = Array.isArray(item.extras)
              ? item.extras.map((ex) => ex.name).filter(Boolean)
              : [];
            const extrasPrice = extraNames.reduce((sum, exName) => {
              const found = prod.extras?.find((e) => e.name === exName);
              return sum + Number(found?.price || 0);
            }, 0);

            dispatch(
              addToCart({
                itemType: 'product',
                itemId: prod._id,
                variantId: matchedVar._id,
                variantName: matchedVar.name,
                spiceLevel: item.spiceLevel || '',
                extras: extraNames,
                title: prod.name,
                image: prod.image?.url || '/images/dish-karahi.jpg',
                priceValue: Number(matchedVar.price || 0) + extrasPrice,
                qty: item.qty || 1,
              })
            );
            addedCount += 1;
          }
        }
      }
    });

    if (addedCount === 0) {
      showToast('Items from that order are currently unavailable.');
      return;
    }

    navigate('/checkout');
  };

  const getStatusStyle = (status) => {
    if (isCompletedStatus(status)) return 'badge-done';
    if (isCancelledStatus(status)) return 'badge-cancel';
    return 'badge-active';
  };

  const getStatusIcon = (status) => {
    if (isCompletedStatus(status)) return <CheckCircle2 size={12} />;
    if (isCancelledStatus(status)) return <XCircle size={12} />;
    return <Clock size={12} />;
  };

  const customer = profileData?.customer;
  const recentOrders = useMemo(
    () => profileData?.recentOrders || [],
    [profileData]
  );

  const filteredOrders = useMemo(() => {
    if (orderTab === 'completed') {
      return recentOrders.filter((o) => isCompletedStatus(o.status));
    }
    if (orderTab === 'cancelled') {
      return recentOrders.filter((o) => isCancelledStatus(o.status));
    }
    return recentOrders.filter((o) => isPendingStatus(o.status));
  }, [recentOrders, orderTab]);

  const tabCounts = {
    active: recentOrders.filter((o) => isPendingStatus(o.status)).length,
    completed: recentOrders.filter((o) => isCompletedStatus(o.status)).length,
    cancelled: recentOrders.filter((o) => isCancelledStatus(o.status)).length,
  };

  const displayInitial = customer?.name?.trim()
    ? customer.name.trim()[0].toUpperCase()
    : '';

  const addressLine = [customer?.lastArea, customer?.lastAddress]
    .filter(Boolean)
    .join(' — ');

  // Reusable inline Full Order Details & Bill block (tracking stepper is shown at top of card)
  const renderOrderFullDetails = (order) => {
    const isCancelled = isCancelledStatus(order.status);
    const items = order.items || [];

    return (
      <div
        className="order_expanded_panel"
        onClick={(e) => e.stopPropagation()}
      >
        {isCancelled && (
          <div className="order_detail_cancel_box">
            <XCircle size={16} />
            <span>
              {order.cancelReason ||
                `Order cancelled. Call ${supportPhone} for help.`}
            </span>
          </div>
        )}

        {/* Fulfillment & Payment Summary */}
        <div className="order_detail_meta_grid">
          <div className="order_detail_pill">
            <MapPin size={13} />
            <span>
              {order.orderType === 'takeaway'
                ? 'Self Pick-Up at Kitchen'
                : order.orderType === 'dine_in'
                  ? `Dine-In · ${order.tableNumber || 'Table'}`
                  : order.customer?.area || customer?.lastArea || 'Delivery'}
            </span>
          </div>
          <div className="order_detail_pill">
            <span>
              {getPaymentBadgeLabel(order.paymentStatus, order.paymentMethod)}
            </span>
          </div>
        </div>

        {/* Full Itemized List with Photos */}
        <div className="order_detail_items">
          {items.map((item, idx) => (
            <div key={idx} className="order_detail_item_row">
              <img
                src={resolveItemImage(item)}
                alt={item.name}
                className="order_detail_item_img"
              />
              <div className="order_detail_item_info">
                <strong>
                  {item.qty}x {item.name}
                </strong>
                {(item.variantName ||
                  item.spiceLevel ||
                  (Array.isArray(item.extras) && item.extras.length > 0)) && (
                  <small>
                    {[item.variantName, item.spiceLevel]
                      .filter(Boolean)
                      .join(' · ')}
                    {Array.isArray(item.extras) && item.extras.length > 0
                      ? ` (+${item.extras.map((e) => e.name).join(', ')})`
                      : ''}
                  </small>
                )}
              </div>
              <span className="order_detail_item_price">
                Rs.{' '}
                {Number(
                  item.lineTotal ?? item.unitPrice * item.qty
                ).toLocaleString()}
              </span>
            </div>
          ))}
        </div>

        {/* Bill Breakdown */}
        <div className="order_detail_bill">
          <div>
            <span>Subtotal</span>
            <span>Rs. {Number(order.subtotal || 0).toLocaleString()}</span>
          </div>
          <div>
            <span>Delivery Fee</span>
            <span>
              {Number(order.deliveryFee || 0) === 0
                ? 'FREE'
                : `Rs. ${Number(order.deliveryFee).toLocaleString()}`}
            </span>
          </div>
          {Number(order.taxAmount || 0) > 0 && (
            <div>
              <span>
                Tax ({order.taxRate || 0}%
                {order.taxMode === 'inclusive' ? ' incl.' : ''})
              </span>
              <span>Rs. {Number(order.taxAmount).toLocaleString()}</span>
            </div>
          )}
          {order.refundStatus && order.refundStatus !== 'none' && (
            <div>
              <span>Refund Status</span>
              <span>
                {order.refundStatus === 'refund_pending'
                  ? 'Refund Pending'
                  : 'Refunded'}
              </span>
            </div>
          )}
          <div className="order_detail_bill_total">
            <strong>
              Total ({String(order.paymentMethod || 'cod').toUpperCase()})
            </strong>
            <strong>
              Rs. {Number(order.totalAmount || 0).toLocaleString()}
            </strong>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="profile_page_wrap">
      <SeoHead
        title="My Orders & Account"
        description="Track your Raees Khan Khyber Shinwari Tikka orders."
        canonicalPath="/profile"
        noindex
      />
      <Navbar />

      <main className="profile_main">
        {toastMsg && (
          <div className="profile_toast" role="status">
            <Check size={16} />
            <span>{toastMsg}</span>
          </div>
        )}

        {/* Compact Top Bar */}
        <div className="profile_top_bar">
          <Link to="/" className="profile_back_link">
            <ArrowLeft size={16} />
            <span>Back to Menu</span>
          </Link>
        </div>

        {whatsappOrderUrl && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              flexWrap: 'wrap',
              padding: '12px 16px',
              borderRadius: 12,
              background: '#f0fdf4',
              border: '1.5px solid #86efac',
              marginBottom: 14,
            }}
          >
            <div style={{ fontSize: 13, color: '#166534' }}>
              <strong>Order #{highlightOrderCode} saved!</strong> Tap the button to send your order details (and payment screenshot, if paying online) on WhatsApp.
            </div>
            <a
              href={whatsappOrderUrl}
              target="_blank"
              rel="noreferrer"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 7,
                padding: '9px 14px',
                borderRadius: 10,
                background: '#25d366',
                color: '#ffffff',
                fontWeight: 800,
                fontSize: 13,
                textDecoration: 'none',
                whiteSpace: 'nowrap',
              }}
            >
              <MessageCircle size={15} /> Open WhatsApp
            </a>
          </div>
        )}

        {/* YouTube-style Shimmer Skeleton while loading saved phone */}
        {loading && !profileData && <ProfileSkeleton />}

        {/* Phone Lookup Card when not yet loaded */}
        {!loading && !profileData && (
          <div className="profile_lookup_card">
            <div className="profile_lookup_icon">
              <User size={26} />
            </div>
            <h1>My Orders &amp; Account</h1>
            <p>
              Enter your phone number to track your orders or create a quick
              guest account (no password needed).
            </p>

            <form className="profile_lookup_form" onSubmit={handleLookupSubmit}>
              <div className="profile_phone_input_wrap">
                <Phone size={18} className="phone_icon" />
                <input
                  type="tel"
                  value={phoneInput}
                  onChange={(e) => {
                    setPhoneInput(e.target.value);
                    if (errorMsg) setErrorMsg('');
                  }}
                  placeholder="0300-1234567"
                  required
                />
              </div>
              <button type="submit" disabled={loading}>
                {loading ? <Loader2 size={18} className="spin" /> : 'Continue'}
              </button>
            </form>

            {errorMsg && (
              <p className="profile_error" role="alert">
                {errorMsg}
              </p>
            )}
          </div>
        )}

        {/* Account Not Found Yet */}
        {profileData && profileData.exists === false && (
          <div className="profile_lookup_card">
            <div className="profile_lookup_icon">
              <Package size={26} />
            </div>
            <h1>No Orders Yet</h1>
            <p>
              Is number (<strong>{searchedPhone}</strong>) par abhi tak koi order
              nahi mila. Pehla order place karne ke baad aap apna 4-digit PIN set
              kar sakenge.
            </p>
            <div className="profile_lock_actions">
              <Link to="/" className="profile_save_btn">
                <span>Menu Dekhein &amp; Order Karein</span>
                <ArrowRight size={15} />
              </Link>
              <button
                type="button"
                className="profile_cancel_btn"
                onClick={handleSwitchPhone}
              >
                Use Another Number
              </button>
            </div>
          </div>
        )}

        {/* Privacy Lock Card when accessed from a different / unverified device */}
        {profileData && profileData.exists && !profileData.deviceVerified && (
          <div className="profile_lookup_card">
            <div className="profile_lookup_icon is-lock">
              <Lock size={26} />
            </div>
            <h1>
              {profileData.pinResetPending
                ? 'Set New 4-Digit PIN'
                : profileData.hasPin
                  ? 'Enter 4-Digit PIN to Unlock'
                  : 'Account Locked on New Device'}
            </h1>
            {profileData.pinResetPending ? (
              <>
                <p>
                  Counter se <strong>{searchedPhone}</strong> ka purana PIN reset
                  ho gaya hai. Apna naya <strong>4-digit PIN</strong> set karein
                  aur apne orders kholen.
                </p>
                <form className="profile_pin_unlock_form" onSubmit={handleSetPin}>
                  <div className="profile_pin_box_col">
                    <span>New 4-Digit PIN</span>
                    <PinBoxInput
                      value={newPin}
                      onChange={(val) => {
                        setNewPin(val);
                        if (pinError) setPinError('');
                      }}
                      disabled={savingPin}
                      autoFocus
                      ariaLabel="Reset new 4-digit PIN"
                    />
                  </div>
                  <div className="profile_pin_box_col">
                    <span>Confirm PIN</span>
                    <PinBoxInput
                      value={confirmPin}
                      onChange={(val) => {
                        setConfirmPin(val);
                        if (pinError) setPinError('');
                      }}
                      disabled={savingPin}
                      ariaLabel="Reset confirm 4-digit PIN"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingPin || newPin.length < 4 || confirmPin.length < 4}
                  >
                    {savingPin ? <Loader2 size={18} className="spin" /> : 'Save New PIN & Unlock'}
                  </button>
                </form>
                {pinError && (
                  <p className="profile_error" role="alert">
                    {pinError}
                  </p>
                )}
              </>
            ) : profileData.hasPin ? (
              <>
                <p>
                  Number <strong>{searchedPhone}</strong> doosre phone par
                  registered hai. Apna <strong>4-digit PIN</strong> daal kar
                  purane orders aur saved address kholen.
                </p>
                <form className="profile_pin_unlock_form" onSubmit={handleUnlockWithPin}>
                  <PinBoxInput
                    value={unlockPin}
                    onChange={(val) => {
                      setUnlockPin(val);
                      if (unlockError) setUnlockError('');
                    }}
                    disabled={unlocking}
                    autoFocus
                    ariaLabel="Unlock 4-digit PIN"
                  />
                  <button type="submit" disabled={unlocking || unlockPin.length < 4}>
                    {unlocking ? <Loader2 size={18} className="spin" /> : 'Unlock Account'}
                  </button>
                </form>
                {unlockError && (
                  <p className="profile_error" role="alert">
                    {unlockError}
                  </p>
                )}
                <div className="profile_forgot_pin_box">
                  <span>PIN bhool gaye?</span>
                  <a href={supportWaHref} target="_blank" rel="noopener noreferrer">
                    WhatsApp Counter
                  </a>
                  <span>·</span>
                  <a href={`tel:${supportPhone}`}>Call {supportPhone}</a>
                </div>
              </>
            ) : (
              <>
                <p>
                  Security wajah se <strong>{searchedPhone}</strong> ki purani
                  history is naye device par band hai kyunki is par abhi{' '}
                  <strong>4-digit PIN</strong> set nahi hua. Agar aapne order
                  place kiya hai to Order Code se track karein:
                </p>
                <form className="profile_lookup_form" onSubmit={handleQuickTrack}>
                  <div className="profile_phone_input_wrap">
                    <Package size={18} className="phone_icon" />
                    <input
                      type="text"
                      value={quickTrackCode}
                      onChange={(e) => setQuickTrackCode(e.target.value)}
                      placeholder="Order Code (e.g. KST-1001)"
                      required
                    />
                  </div>
                  <button type="submit">Track</button>
                </form>
                {quickTrackError && (
                  <p className="profile_error" role="alert">
                    {quickTrackError}
                  </p>
                )}
                {quickTrackedOrder && (
                  <div className="profile_quick_track_box">
                    <strong>
                      #{quickTrackedOrder.orderCode} ·{' '}
                      {STATUS_LABELS[quickTrackedOrder.status] || quickTrackedOrder.status}
                    </strong>
                    <span>
                      Total: Rs. {Number(quickTrackedOrder.totalAmount || 0).toLocaleString()}
                    </span>
                  </div>
                )}
              </>
            )}

            <button
              type="button"
              className="profile_switch_link"
              onClick={handleSwitchPhone}
            >
              Use a different phone number
            </button>
          </div>
        )}

        {/* Clean Visual Profile & Orders (Verified Device Only) */}
        {profileData && profileData.deviceVerified && (
          <div className="profile_dashboard">
            {/* Compact Blurred Banner with Name, Phone & Saved Address */}
            <header className="profile_ph_banner">
              <div
                className="profile_ph_bg"
                style={{
                  backgroundImage: `url('/images/shinwari-dera-banner.jpg')`,
                }}
                aria-hidden="true"
              />
              <div className="profile_ph_fade" aria-hidden="true" />

              <div className="profile_ph_content">
                <div className="profile_ph_left">
                  <div className="profile_ph_avatar">
                    {displayInitial || <User size={22} />}
                  </div>
                  <div className="profile_ph_text">
                    <h1 className="profile_ph_title">
                      {customer?.name || 'Shinwari Guest'}
                    </h1>
                    <div className="profile_ph_meta_row">
                      <span>
                        <Phone size={12} /> {customer?.phone || searchedPhone}
                      </span>
                      {addressLine && (
                        <span>
                          <MapPin size={12} /> {addressLine}
                        </span>
                      )}
                      {profileData?.hasPin && (
                        <span className="profile_pin_ok_pill">
                          <ShieldCheck size={12} /> 4-Digit PIN Active
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="profile_ph_actions">
                  <button
                    type="button"
                    className="profile_action_btn is-primary"
                    onClick={() => setIsEditing((prev) => !prev)}
                  >
                    {isEditing ? <X size={14} /> : <Pencil size={14} />}
                    <span>{isEditing ? 'Close' : 'Edit'}</span>
                  </button>
                  <button
                    type="button"
                    className="profile_action_btn"
                    onClick={handleSwitchPhone}
                    title="Switch phone number"
                  >
                    <LogOut size={14} />
                    <span>Switch</span>
                  </button>
                </div>
              </div>
            </header>

            {profileData?.isBlocked && (
              <div className="profile_blocked_banner">
                <div className="profile_blocked_head">
                  <AlertCircle size={17} />
                  <strong>Account Blocked From Placing Orders</strong>
                </div>
                <p>
                  You can still view your past orders below, but new orders are paused for this
                  number. Please contact our team on WhatsApp or call us to unblock your account.
                </p>
                <div className="profile_blocked_actions">
                  <a
                    href={`https://wa.me/${
                      supportWaDigits.startsWith('0')
                        ? `92${supportWaDigits.slice(1)}`
                        : supportWaDigits
                    }?text=${encodeURIComponent(
                      `Assalam-o-Alaikum Raees Khan Khyber Shinwari Tikka! My number (${searchedPhone}) is showing blocked. Please review and unblock my account.`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="profile_blocked_wa_btn"
                  >
                    <MessageCircle size={15} /> Contact on WhatsApp
                  </a>
                  <a
                    href={`tel:${(settings?.phone || settings?.whatsapp || '03339585884').replace(
                      /[^\d+]/g,
                      ''
                    )}`}
                    className="profile_blocked_call_btn"
                  >
                    <Phone size={15} /> Call {settings?.phone || '0333-9585884'}
                  </a>
                </div>
              </div>
            )}

            {/* Inline Edit Form */}
            {isEditing && (
              <form className="profile_edit_card" onSubmit={handleSaveProfile}>
                <div className="profile_edit_grid">
                  <label className="profile_field">
                    <span>Name</span>
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      placeholder="e.g. Tariq Khan"
                      maxLength={80}
                    />
                  </label>

                  <label className="profile_field">
                    <span>Area (Peshawar)</span>
                    <select
                      value={editArea}
                      onChange={(e) => setEditArea(e.target.value)}
                    >
                      <option value="">Select Area</option>
                      {deliveryZones.map((zone) => (
                        <option key={zone.areaName} value={zone.areaName}>
                          {zone.areaName} (
                          {Number(zone.deliveryFee) > 0
                            ? `Rs. ${zone.deliveryFee}`
                            : 'Free'}
                          )
                        </option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="profile_field">
                  <span>Address / Landmark</span>
                  <input
                    type="text"
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                    placeholder="House #, Street / Near Landmark"
                    maxLength={300}
                  />
                </label>

                <div className="profile_edit_actions">
                  <button
                    type="button"
                    className="profile_cancel_btn"
                    onClick={() => setIsEditing(false)}
                    disabled={savingProfile}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="profile_save_btn"
                    disabled={savingProfile}
                  >
                    {savingProfile ? (
                      <Loader2 size={15} className="spin" />
                    ) : (
                      <Save size={15} />
                    )}
                    <span>Save</span>
                  </button>
                </div>
              </form>
            )}

            {/* Mandatory 4-Digit PIN Setup Prompt when no PIN is set yet */}
            {!profileData.hasPin && (
              <form className="profile_pin_setup_card" onSubmit={handleSetPin}>
                <div className="profile_pin_setup_head">
                  <div className="profile_pin_setup_icon">
                    <KeyRound size={20} />
                  </div>
                  <div>
                    <h3>Apna 4-Digit PIN Set Karein (Zaroori)</h3>
                    <p>
                      Agar aapka phone change ya gum ho jaye, to sirf is{' '}
                      <strong>4-digit PIN</strong> se aap apna number aur purane
                      orders doosre phone par khol sakenge. Bina PIN ke aapka
                      account doosre device par nahi khulega!
                    </p>
                  </div>
                </div>

                <div className="profile_pin_boxes_wrap">
                  <div className="profile_pin_box_col">
                    <span>New 4-Digit PIN</span>
                    <PinBoxInput
                      value={newPin}
                      onChange={(val) => {
                        setNewPin(val);
                        if (pinError) setPinError('');
                      }}
                      disabled={savingPin}
                      ariaLabel="New 4-digit PIN"
                    />
                  </div>
                  <div className="profile_pin_box_col">
                    <span>Confirm PIN</span>
                    <PinBoxInput
                      value={confirmPin}
                      onChange={(val) => {
                        setConfirmPin(val);
                        if (pinError) setPinError('');
                      }}
                      disabled={savingPin}
                      ariaLabel="Confirm 4-digit PIN"
                    />
                  </div>
                  <button
                    type="submit"
                    className="profile_pin_save_btn"
                    disabled={savingPin || newPin.length < 4 || confirmPin.length < 4}
                  >
                    {savingPin ? (
                      <Loader2 size={16} className="spin" />
                    ) : (
                      'Save PIN'
                    )}
                  </button>
                </div>
                {pinError && (
                  <p className="profile_error" role="alert">
                    {pinError}
                  </p>
                )}
              </form>
            )}

            {/* 3 Tabs: Processing | Completed | Cancelled */}
            <section className="profile_orders_section">
              <div className="profile_order_tabs">
                {ORDER_FILTER_TABS.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    className={`profile_tab_btn ${
                      orderTab === tab.key ? 'is-active' : ''
                    }`}
                    onClick={() => setOrderTab(tab.key)}
                  >
                    <span>{tab.label}</span>
                    <span className="p_tab_count">{tabCounts[tab.key]}</span>
                  </button>
                ))}
              </div>

              {filteredOrders.length === 0 ? (
                <div className="profile_empty_orders">
                  <Package size={30} />
                  <h3>
                    No {orderTab === 'active' ? 'processing' : orderTab} orders
                  </h3>
                  <Link to="/" className="explore_btn">
                    Order Food
                    <ArrowRight size={15} />
                  </Link>
                </div>
              ) : (
                <div className="profile_orders_list">
                  {filteredOrders.map((rawOrder) => {
                    const order =
                      liveOrderMap[rawOrder.orderCode] || rawOrder;
                    const isExpanded = expandedCode === order.orderCode;
                    const isCompleted = isCompletedStatus(order.status);
                    const isCancelled = isCancelledStatus(order.status);
                    const statusLabel =
                      STATUS_LABELS[order.status] ||
                      order.status.replace(/_/g, ' ');
                    const typeLabel =
                      ORDER_TYPE_LABELS[order.orderType] || 'Delivery';
                    const items = order.items || [];
                    const firstItem = items[0];
                    const extraCount = items.length - 1;

                    return (
                      <article
                        key={order.orderCode}
                        ref={(el) => {
                          orderCardRefs.current[order.orderCode] = el;
                        }}
                        className={`profile_order_card ${
                          isCompleted
                            ? 'is-completed-card'
                            : isCancelled
                              ? 'is-cancelled-card'
                              : 'is-processing-card'
                        } ${isExpanded ? 'is-expanded-card' : ''}`}
                        onClick={() => handleToggleExpand(order.orderCode)}
                      >
                        {/* Compact Live Tracking Bar on Top of Order Card */}
                        {!isCancelled && (() => {
                          const steps = getTrackSteps(order.orderType);
                          const currentStepIdx = getStepIndex(
                            order.status,
                            order.orderType
                          );
                          return (
                            <div
                              className={`order_mini_stepper ${
                                steps.length === 4 ? 'is-four' : ''
                              }`}
                            >
                              {steps.map((step, idx) => {
                                const Icon = step.icon;
                                const done = idx <= currentStepIdx;
                                const current = idx === currentStepIdx;
                                return (
                                  <div
                                    key={step.key}
                                    className={`order_mini_step ${
                                      done ? 'is-done' : ''
                                    } ${current ? 'is-current' : ''}`}
                                  >
                                    <span className="order_mini_dot">
                                      <Icon size={13} />
                                      {current && !isCompleted && (
                                        <span
                                          className="order_mini_live_dot"
                                          aria-hidden="true"
                                        />
                                      )}
                                    </span>
                                    <span className="order_mini_label">
                                      {step.label}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                          );
                        })()}

                        <div className="order_card_top">
                          <div className="order_card_meta">
                            <span className="order_code_tag">
                              #{order.orderCode}
                            </span>
                            <span className="order_type_pill">{typeLabel}</span>
                            <span className="order_date">
                              {new Date(order.createdAt).toLocaleDateString(
                                'en-PK',
                                {
                                  day: 'numeric',
                                  month: 'short',
                                }
                              )}
                            </span>
                          </div>
                          <span
                            className={`order_status_badge ${getStatusStyle(
                              order.status
                            )}`}
                          >
                            {getStatusIcon(order.status)}
                            <span>{statusLabel}</span>
                          </span>
                        </div>

                        {/* Visual Product Thumbnails Row */}
                        <div className="order_visual_row">
                          <div className="order_thumbs_strip">
                            {items.slice(0, 4).map((it, idx) => (
                              <div key={idx} className="order_thumb_box">
                                <img
                                  src={resolveItemImage(it)}
                                  alt={it.name}
                                  loading="lazy"
                                />
                                <span className="order_thumb_qty">
                                  {it.qty}x
                                </span>
                              </div>
                            ))}
                            {items.length > 4 && (
                              <div className="order_thumb_more">
                                +{items.length - 4}
                              </div>
                            )}
                          </div>

                          <div className="order_visual_summary">
                            {firstItem && (
                              <p className="order_visual_title">
                                {firstItem.qty}x {firstItem.name}
                                {extraCount > 0 ? ` + ${extraCount} more` : ''}
                              </p>
                            )}
                            <strong className="order_visual_total">
                              Rs.{' '}
                              {Number(order.totalAmount || 0).toLocaleString()}
                            </strong>
                          </div>
                        </div>

                        <div
                          className="order_card_actions"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            className="track_btn"
                            onClick={() => handleToggleExpand(order.orderCode)}
                          >
                            {isExpanded ? (
                              <>
                                <ChevronUp size={14} />
                                <span>Hide Details</span>
                              </>
                            ) : (
                              <>
                                <ChevronDown size={14} />
                                <span>View Details</span>
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={profileData?.isBlocked || (!isCompleted && !isCancelled)}
                            className={`reorder_btn ${
                              !profileData?.isBlocked && (isCompleted || isCancelled)
                                ? 'is-highlight'
                                : ''
                            }`}
                            onClick={() => handleReorder(order)}
                            title={
                              profileData?.isBlocked
                                ? 'Account is blocked from placing new orders'
                                : !isCompleted && !isCancelled
                                  ? 'Available once order is completed or cancelled'
                                  : 'Add items to cart and order again'
                            }
                          >
                            <RotateCw size={13} />
                            <span>Reorder</span>
                          </button>
                        </div>

                        <a
                          href={buildCustomerOrderInquiryUrl(
                            order,
                            settings?.whatsapp || settings?.phone
                          )}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: 7,
                            width: '100%',
                            marginTop: 8,
                            padding: '9px 12px',
                            borderRadius: 10,
                            background: '#25d366',
                            color: '#ffffff',
                            fontSize: 12.5,
                            fontWeight: 800,
                            textDecoration: 'none',
                          }}
                        >
                          <MessageCircle size={15} />
                          <span>WhatsApp About Order #{order.orderCode}</span>
                        </a>

                        {/* Full Inline Tracking + Bill Details when clicked */}
                        {isExpanded && renderOrderFullDetails(order)}
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>

      <LocationModal />
      {/* Instant Post-Order 4-Digit PIN Setup Modal */}
      {showPinModal && profileData?.deviceVerified && !profileData?.hasPin && (
        <div
          className="profile_pin_modal_backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Set 4-Digit PIN"
        >
          <form className="profile_pin_modal" onSubmit={handleSetPin}>
            <button
              type="button"
              className="profile_pin_modal_close"
              onClick={() => setShowPinModal(false)}
              aria-label="Close"
            >
              <X size={18} />
            </button>
            <div className="profile_pin_setup_icon">
              <KeyRound size={22} />
            </div>
            <h2>Order Placed! Apna 4-Digit PIN Set Karein</h2>
            <p>
              Agar aap future mein phone change karein ya phone gum ho jaye, to is{' '}
              <strong>4-digit PIN</strong> se aap apne purane orders aur address
              wapas khol sakenge.
            </p>

            <div className="profile_pin_modal_fields">
              <div className="profile_pin_box_col">
                <span>4-Digit PIN Chunein</span>
                <PinBoxInput
                  value={newPin}
                  onChange={(val) => {
                    setNewPin(val);
                    if (pinError) setPinError('');
                  }}
                  disabled={savingPin}
                  autoFocus
                  ariaLabel="Modal 4-digit PIN"
                />
              </div>
              <div className="profile_pin_box_col">
                <span>Dobara Confirm Karein</span>
                <PinBoxInput
                  value={confirmPin}
                  onChange={(val) => {
                    setConfirmPin(val);
                    if (pinError) setPinError('');
                  }}
                  disabled={savingPin}
                  ariaLabel="Modal confirm 4-digit PIN"
                />
              </div>
            </div>

            {pinError && (
              <p className="profile_error" role="alert">
                {pinError}
              </p>
            )}

            <div className="profile_pin_modal_actions">
              <button
                type="button"
                className="profile_cancel_btn"
                onClick={() => setShowPinModal(false)}
                disabled={savingPin}
              >
                Baad Mein
              </button>
              <button
                type="submit"
                className="profile_save_btn"
                disabled={savingPin || newPin.length < 4 || confirmPin.length < 4}
              >
                {savingPin ? <Loader2 size={16} className="spin" /> : 'Save 4-Digit PIN'}
              </button>
            </div>
          </form>
        </div>
      )}

      <Footer />
    </div>
  );
}
