import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { Phone, MessageCircle, Search, Clock, MapPin, Mail } from 'lucide-react';
import { formatBusinessHours } from '../../hooks/useSettings';
import { resolveQrTableUrl } from '../../utils/qrTableUrl';
import './Footer.css';

const DEFAULT_PHONE = '+92 333 9585884';
const DEFAULT_WHATSAPP = '+92 333 9585884';
const DEFAULT_HOURS = 'Daily · 12:00 PM – 11:59 PM';
const SOCIAL_LINKS = {
  facebook: 'https://web.facebook.com/profile.php?id=100095228325786',
  tiktok: 'https://www.tiktok.com/@khybershinwaritikka1',
  instagram: 'https://www.instagram.com/khybershinwaritikka1',
};

export default function Footer() {
  const navigate = useNavigate();
  const settings = useSelector((state) => state.settings?.data);
  const phone = settings?.phone || DEFAULT_PHONE;
  const rawWaDigits = (settings?.whatsapp || settings?.whatsappNumber || DEFAULT_WHATSAPP).replace(/\D/g, '');
  const whatsappRaw = rawWaDigits.startsWith('0') ? `92${rawWaDigits.slice(1)}` : rawWaDigits;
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
              <img src="/images/logo.png" alt="Raees Khan Khyber Shinwari Tikka" />
            </div>
            <div className="kst_footer_brand_text">
              <h3>Raees Khan Khyber Shinwari Tikka</h3>
              <span>University Road · Peshawar Flagship</span>
            </div>
          </Link>

          {/* Information Links */}
          <div className="kst_footer_col">
            <h4 className="kst_footer_heading">Information</h4>
            <ul className="kst_footer_links">
              <li><Link to="/">Digital Menu</Link></li>
              <li>
                <a href={resolveQrTableUrl()} target="_blank" rel="noreferrer">
                  Dine-In Tables
                </a>
              </li>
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
                  href={`https://wa.me/${whatsappRaw}?text=${encodeURIComponent(
                    'Assalam-o-Alaikum Raees Khan Khyber Shinwari Tikka! I am visiting shinwaritikka.com and need assistance with an order.'
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="kst_social_circle"
                  aria-label="WhatsApp order help"
                  title="WhatsApp"
                >
                  <MessageCircle size={16} />
                </a>
              )}
              <a
                href={SOCIAL_LINKS.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="kst_social_circle facebook"
                aria-label="Raees Khan Khyber Shinwari Tikka on Facebook"
                title="Facebook (19K Followers)"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" aria-hidden="true">
                  <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.5-1.5h1.7V4.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V11H7.3v3H10v8h3.5z" />
                </svg>
              </a>
              <a
                href={SOCIAL_LINKS.tiktok}
                target="_blank"
                rel="noopener noreferrer"
                className="kst_social_circle tiktok"
                aria-label="Raees Khan Khyber Shinwari Tikka on TikTok"
                title="TikTok (@khybershinwaritikka1)"
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true">
                  <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1V9.01a6.33 6.33 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15.3 6.34 6.34 0 0 0 9.49 21.64a6.34 6.34 0 0 0 6.34-6.34V8.78a8.18 8.18 0 0 0 4.76 1.52V6.86a4.85 4.85 0 0 1-1-.17z" />
                </svg>
              </a>
              <a
                href={SOCIAL_LINKS.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="kst_social_circle instagram"
                aria-label="Raees Khan Khyber Shinwari Tikka on Instagram"
                title="Instagram (@khybershinwaritikka1)"
              >
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
                  <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                  <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
                </svg>
              </a>
            </div>

            <p className="kst_footer_hours">
              <Clock size={13} />
              <span>{hours}</span>
            </p>
            <p className="kst_footer_hours">
              <MapPin size={13} />
              <a
                href="https://maps.google.com/maps/search/shakeel%20plaza%2C%20University%20Rd%2C%20opposite%20to%20islamia%20college%2C%20Wahidabad%20Rahat%20Abad%2C%20Peshawar%2C%2025000%2C%20Pakistan/@33.9969,71.4762,17z?hl=en"
                target="_blank"
                rel="noopener noreferrer"
                className="kst_footer_email"
              >
                Shakeel Plaza, Opp. Islamia College, University Rd, Peshawar
              </a>
            </p>
            <p className="kst_footer_hours">
              <Mail size={13} />
              <a href="mailto:shinwaritikka26@gmail.com" className="kst_footer_email">
                shinwaritikka26@gmail.com
              </a>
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
            © {new Date().getFullYear()} Raees Khan Khyber Shinwari Tikka Peshawar · Shakeel Plaza,
            University Road · Fresh Halal Charcoal Kitchen
          </span>
        </div>
      </div>
    </footer>
  );
}
