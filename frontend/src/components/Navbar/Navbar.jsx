
import React from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { Link } from 'react-router-dom';
import {
  MapPin,
  ShoppingBag,
  Menu,
  Flame,
} from 'lucide-react';
import './Navbar.css';

export default function Navbar() {
  const reduceMotion = useReducedMotion();

  const transition = reduceMotion
    ? { duration: 0 }
    : { type: 'spring', stiffness: 320, damping: 24 };

  return (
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
            whileHover={reduceMotion ? undefined : { scale: 1.025 }}
            whileTap={reduceMotion ? undefined : { scale: 0.97 }}
            transition={transition}
          >
            <span className="location_icon">
              <MapPin className="pin_svg" strokeWidth={2.5} />
            </span>

            <span className="location_text">
              <strong>Change Location</strong>
              <small>And More</small>
            </span>
          </motion.button>
        </div>

        {/* CENTER: Hanging restaurant logo */}
        <Link
          to="/"
          className="navbar_center"
          aria-label="Khyber Shinwari Tikka home"
        >
          <motion.img
            src="/images/logo.png"
            alt="Khyber Shinwari Tikka"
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

       {/* RIGHT: Shopping bag and menu */}
        <div className="navbar_right">
          <motion.button
            type="button"
            className="navbar_icon cart_button"
            aria-label="Shopping cart, 0 items"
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
              0
            </motion.span>
          </motion.button>

          <motion.button
            type="button"
            className="navbar_icon menu_button"
            aria-label="Open menu"
            whileHover={reduceMotion ? undefined : { scale: 1.05 }}
            whileTap={reduceMotion ? undefined : { scale: 0.92 }}
            transition={transition}
          >
            <Menu className="menu_svg" strokeWidth={2.6} />
          </motion.button>
        </div>

      </div>
    </motion.header>
  );
}
