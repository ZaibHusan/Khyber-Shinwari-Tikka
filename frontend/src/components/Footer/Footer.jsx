import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Phone, MessageCircle, Search, Clock, MapPin } from 'lucide-react';
import { formatBusinessHours } from '../../hooks/useSettings';
import './Footer.css';

const DEFAULT_PHONE = '+92 91 5842190';
const DEFAULT_HOURS = 'Daily · 12:00 PM – 02:00 AM';

export default function Footer() {
  const navigate = useNavigate();
  const settings = useSelector((state) => state.settings?.data);
  const phone = settings?.phone || DEFAULT_PHONE;
  const whatsappRaw = (settings?.whatsappNumber || phone).replace(/\D/g, '');
  const hours = settings?.businessHours
    ? formatBusinessHours(settings.businessHours)
    : DEFAULT_HOURS;

  const [trackCode, setTrackCode] = useState('');

  const handleTrackSubmit = (e) => {
    e.preventDefault();
    const cleaned = trackCode.trim().toUpperCase();
    navigate('/profile', {
      state: cleaned ? { highlightOrderCode: cleaned } : undefined,
    });
  };

  return (
    <footer className="kst_footer">
      <div className="kst_footer_accent" aria-hidden="true" />

      <div className="kst_footer_inner">
        <div className="kst_footer_top">
          {/* Brand Logo + Title */}
          <Link to="/" className="kst_footer_brand">
            <div className="kst_footer_logo_circle">
              <img src="/images/logo.png" alt="Khyber Shinwari Tikka" />
            </div>
            <div className="kst_footer_brand_text">
              <h3>Khyber Shinwari</h3>
              <span>Peshawar Flagship</span>
            </div>
          </Link>

          {/* Information Links */}
          <div className="kst_footer_col">
            <h4 className="kst_footer_heading">Information</h4>
            <ul className="kst_footer_links">
              <li><Link to="/">Digital Menu</Link></li>
              <li><Link to="/profile">My Orders</Link></li>
              <li><Link to="/checkout">Cart &amp; Checkout</Link></li>
              <li><Link to="/about">Our Story &amp; Hours</Link></li>
            </ul>
          </div>

          {/* Contact Us */}
          <div className="kst_footer_col">
            <h4 className="kst_footer_heading">Contact Us</h4>
            <a href={`tel:${phone}`} className="kst_footer_phone">
              {phone}
            </a>

            <div className="kst_footer_social">
              <a
                href={`tel:${phone}`}
                className="kst_social_circle"
                aria-label="Call restaurant"
                title="Call Us"
              >
                <Phone size={16} />
              </a>
              {whatsappRaw && (
                <a
                  href={`https://wa.me/${whatsappRaw}`}
                  target="_blank"
                  rel="noreferrer"
                  className="kst_social_circle"
                  aria-label="WhatsApp order help"
                  title="WhatsApp"
                >
                  <MessageCircle size={16} />
                </a>
              )}
              <Link
                to="/about"
                className="kst_social_circle"
                aria-label="Kitchen location and hours"
                title="Location & Hours"
              >
                <MapPin size={16} />
              </Link>
            </div>

            <p className="kst_footer_hours">
              <Clock size={13} />
              <span>{hours}</span>
            </p>
          </div>
        </div>

        {/* Centered Track Your Order Bar */}
        <div className="kst_footer_track_wrap">
          <span className="kst_footer_track_label">TRACK YOUR ORDER</span>
          <form className="kst_footer_track_form" onSubmit={handleTrackSubmit}>
            <Search size={15} className="kst_footer_track_icon" />
            <input
              type="text"
              value={trackCode}
              onChange={(e) => setTrackCode(e.target.value)}
              placeholder="Enter order code (e.g. KST-1001)"
              aria-label="Enter order tracking code"
            />
            <button type="submit">Track</button>
          </form>
        </div>

        {/* Bottom Copyright */}
        <div className="kst_footer_bottom">
          <span>
            © {new Date().getFullYear()} Khyber Shinwari Tikka Peshawar · Fresh
            Halal Charcoal Kitchen
          </span>
        </div>
      </div>
    </footer>
  );
}
