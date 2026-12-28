
import { useState, useEffect } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Link, useLocation } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  MapPin,
  UtensilsCrossed,
  PackageCheck,
  User,
} from 'lucide-react';
import { openLocationModal } from '../../redux/fulfillmentSlice';
import { openCartDrawer } from '../../redux/cartSlice';
import { resolveQrTableUrl } from '../../utils/qrTableUrl';
import {
  getSavedCustomer,
  getCustomerInitial,
  CUSTOMER_UPDATED_EVENT,
} from '../../utils/customerStorage';
import './Navbar.css';

const SUB_NAV_LINKS = [
  { to: '/', label: 'Menu', icon: UtensilsCrossed },
  { to: '/profile', label: 'My Orders', icon: PackageCheck },
];

export default function Navbar() {
  const dispatch = useDispatch();
  const { pathname } = useLocation();
  const reduceMotion = useReducedMotion();
  const { orderType, area, deliveryFee, tableNumber, hasSelectedLocation } =
    useSelector((state) => state.fulfillment);
  const cartItems = useSelector((state) => state.cart?.items || []);
  const totalCartCount = cartItems.reduce((sum, item) => sum + (item.qty || 1), 0);

  const [savedCustomer, setSavedCustomer] = useState(() => getSavedCustomer());

  useEffect(() => {
    const sync = () => setSavedCustomer(getSavedCustomer());
    window.addEventListener(CUSTOMER_UPDATED_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(CUSTOMER_UPDATED_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const profileInitial = getCustomerInitial(savedCustomer);

  let locationTitle = 'Change Location';
  let locationSub = 'Delivery or Pick-Up';
  let isFreeDelivery = false;

  if (hasSelectedLocation) {
    if (orderType === 'dine_in') {
      locationTitle = tableNumber || 'Dine-In';
      locationSub = 'Table QR Order';
    } else if (orderType === 'takeaway') {
      locationTitle = 'Self Pick-Up';
      locationSub = 'Collect at Kitchen';
    } else if (area) {
      locationTitle = area;
      if (deliveryFee > 0) {
        locationSub = `Delivery · Rs. ${Number(deliveryFee).toLocaleString()}`;
      } else {
        isFreeDelivery = true;
        locationSub = '🎉 Free Delivery!';
      }
    }
  }

  const transition = reduceMotion
    ? { duration: 0 }
    : { type: 'spring', stiffness: 320, damping: 24 };

  return (
    <>
      <motion.header
        className="main_navbar"
        initial={reduceMotion ? false : { opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.35, ease: 'easeOut' }}
      >
      <div className="navbar_container">

        {/* LEFT: Location */}
        <div className="navbar_left">
          <motion.button
            type="button"
            className="location_button"
            aria-label="Change location"
            onClick={() => dispatch(openLocationModal())}
            whileHover={reduceMotion ? undefined : { scale: 1.025 }}
            whileTap={reduceMotion ? undefined : { scale: 0.97 }}
            transition={transition}
          >
            <span className="location_icon">
              <MapPin className="pin_svg" strokeWidth={2.5} />
            </span>

            <span className="location_text">
              <strong>{locationTitle}</strong>
              {isFreeDelivery ? (
                <motion.small
                  className="free_delivery_surprise"
                  initial={reduceMotion ? false : { scale: 0.85, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ type: 'spring', stiffness: 360, damping: 18 }}
                >
                  {locationSub}
                </motion.small>
              ) : (
                <small>{locationSub}</small>
              )}
            </span>
          </motion.button>
        </div>

        {/* CENTER: Hanging restaurant logo */}
        <Link
          to="/"
          className="navbar_center"
          aria-label="Raees Khan Khyber Shinwari Tikka home"
        >
          <motion.img
            src="/images/logo.png"
            alt="Raees Khan Khyber Shinwari Tikka"
            className="navbar_logo"
            initial={
              reduceMotion
                ? false
                : { opacity: 0, y: -5, scale: 0.97 }
            }
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={{
              duration: reduceMotion ? 0 : 0.45,
              delay: reduceMotion ? 0 : 0.08,
              ease: 'easeOut',
            }}
            whileHover={
              reduceMotion ? undefined : { scale: 1.025 }
            }
          />
        </Link>

        {/* RIGHT: Tables, Shopping bag and profile */}
        <div className="navbar_right">
          <a
            href={resolveQrTableUrl()}
            target="_blank"
            rel="noreferrer"
            className="navbar_tables_pill"
            title="Dine-In Tables"
            aria-label="Dine-In Tables"
          >
            <UtensilsCrossed size={15} strokeWidth={2.3} />
            <span>Tables</span>
          </a>

          <motion.button
            type="button"
            className="navbar_icon cart_button"
            aria-label={`Shopping cart, ${totalCartCount} items`}
            onClick={() => dispatch(openCartDrawer())}
            whileHover={reduceMotion ? undefined : { y: -2 }}
            whileTap={reduceMotion ? undefined : { scale: 0.92 }}
            transition={transition}
          >
            <span className="bag_wrapper">
              <img
                src="/images/cart.png"
                alt="Cart"
                loading="lazy"
                decoding="async"
                className="cart_img"
              />
            </span>

            <motion.span
              className="cart_count"
              initial={reduceMotion ? false : { scale: 0.7 }}
              animate={{ scale: 1 }}
              transition={transition}
            >
              {totalCartCount}
            </motion.span>
          </motion.button>

          <Link
            to="/profile"
            className="navbar_profile_avatar"
            aria-label={
              savedCustomer?.name
                ? `${savedCustomer.name}'s profile and orders`
                : 'Customer profile and orders'
            }
            title={savedCustomer?.name || 'Profile & Orders'}
          >
            {profileInitial || <User size={16} strokeWidth={2.3} />}
          </Link>
        </div>

      </div>
    </motion.header>

    {/* Clean 2-Tab Sub-Navbar (Menu | My Orders) */}
    <nav className="sub_navbar" aria-label="Quick navigation">
      <div className="sub_navbar_inner">
        {SUB_NAV_LINKS.map(({ to, label, icon: Icon }) => {
          const isActive =
            to === '/' ? pathname === '/' : pathname.startsWith('/profile');
          return (
            <Link
              key={to}
              to={to}
              className={`sub_nav_item ${isActive ? 'is-active' : ''}`}
            >
              <Icon size={15} strokeWidth={2.3} />
              <span>{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
    </>
  );
}
