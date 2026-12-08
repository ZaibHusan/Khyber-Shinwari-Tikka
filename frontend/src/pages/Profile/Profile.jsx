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
} from 'lucide-react';
import Navbar from '../../components/Navbar/Navbar';
import LocationModal from '../../components/LocationModal/LocationModal';
import Footer from '../../components/Footer/Footer';
import SeoHead from '../../components/SeoHead/SeoHead';
import { ProfileSkeleton } from '../../components/Skeleton/Skeleton';
import {
  getCustomerProfileApi,
  updateCustomerProfileApi,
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
  const highlightOrderCode = location.state?.highlightOrderCode || '';
  const { products, deals, drinks } = useMenu();
  const { settings } = useSettings();
  const storeZones = useSelector(
    (state) => state.fulfillment?.deliveryZones || []
  );
  const supportPhone = settings?.phone || '+92 91 5842190';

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
        description="Track your Khyber Shinwari Tikka orders."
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

        {/* Clean Visual Profile & Orders */}
        {profileData && (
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
                            disabled={!isCompleted && !isCancelled}
                            className={`reorder_btn ${
                              isCompleted || isCancelled ? 'is-highlight' : ''
                            }`}
                            onClick={() => handleReorder(order)}
                            title={
                              !isCompleted && !isCancelled
                                ? 'Available once order is completed or cancelled'
                                : 'Add items to cart and order again'
                            }
                          >
                            <RotateCw size={13} />
                            <span>Reorder</span>
                          </button>
                        </div>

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
      <Footer />
    </div>
  );
}
