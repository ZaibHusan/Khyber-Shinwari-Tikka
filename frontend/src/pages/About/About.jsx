import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Flame,
  ShieldCheck,
  UtensilsCrossed,
  Coffee,
  MapPin,
  Clock,
  Phone,
  Mail,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
} from 'lucide-react';
import Navbar from '../../components/Navbar/Navbar';
import LocationModal from '../../components/LocationModal/LocationModal';
import Footer from '../../components/Footer/Footer';
import SeoHead from '../../components/SeoHead/SeoHead';
import { setFulfillment } from '../../redux/fulfillmentSlice';
import { formatBusinessHours } from '../../hooks/useSettings';
import {
  buildBreadcrumbSchema,
  buildRestaurantSchema,
} from '../../utils/seo';
import './About.css';

const EXACT_ADDRESS =
  'Shakeel Plaza, University Rd, Opposite Islamia College, Wahidabad, Rahat Abad, Peshawar, 25000';
const GOOGLE_MAPS_URL =
  'https://maps.google.com/maps/search/shakeel%20plaza%2C%20University%20Rd%2C%20opposite%20to%20islamia%20college%2C%20Wahidabad%20Rahat%20Abad%2C%20Peshawar%2C%2025000%2C%20Pakistan/@33.9969,71.4762,17z?hl=en';
const GOOGLE_MAPS_EMBED =
  'https://maps.google.com/maps?q=33.9969,71.4762&z=17&output=embed';
const DEFAULT_PHONE = '0333 9585884';
const DEFAULT_LANDLINE = '091-5844564';
const DEFAULT_WHATSAPP = '+92 333 9585884';
const DEFAULT_EMAIL = 'shinwaritikka26@gmail.com';
const DEFAULT_HOURS = 'Daily · 10:00 AM – 11:50 PM';

const CRAFT_PILLARS = [
  {
    icon: Flame,
    title: 'Khalis Dumba Karahi',
    body: 'Koi heavy masala nahi — sirf khalis Dumba charbi, namak, taaza tamatar aur hari mirch ka asli zaiqa.',
  },
  {
    icon: UtensilsCrossed,
    title: 'Taaza Koylay Ka Tikka',
    body: 'Mutton Tikka, Chops aur Kabab har order par taaza koylay (charcoal) par garam-garam tayyar hotay hain.',
  },
  {
    icon: Coffee,
    title: 'Dine-In & Outdoor Seating',
    body: 'University Road, Shakeel Plaza mein sukoon wala mahol, family seating aur garam Roghani Naan & Qehwa.',
  },
  {
    icon: ShieldCheck,
    title: '100% Fresh Zabiha Halal',
    body: 'Rozana fresh gosht aur safai ka mukammal khayal — har bite mein bharosa aur zaiqa.',
  },
];

export default function About() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const settings = useSelector((state) => state.settings?.data);
  const phone = settings?.phone || DEFAULT_PHONE;
  const whatsappRaw = (settings?.whatsapp || DEFAULT_WHATSAPP).replace(/\D/g, '');
  const waNumber = whatsappRaw.startsWith('0') ? `92${whatsappRaw.slice(1)}` : whatsappRaw;
  const waHref = `https://wa.me/${waNumber}?text=${encodeURIComponent(
    'Assalam-o-Alaikum Raees Khan Khyber Shinwari Tikka! I want to inquire about dine-in / ordering (Shakeel Plaza, University Road, Peshawar).'
  )}`;
  const hours = settings?.businessHours
    ? formatBusinessHours(settings.businessHours)
    : DEFAULT_HOURS;

  const handleOrderPickUp = () => {
    dispatch(
      setFulfillment({
        orderType: 'takeaway',
        area: '',
        deliveryFee: 0,
      })
    );
    navigate('/');
  };

  return (
    <div className="kst_ab_page">
      <SeoHead
        title="Hamari Kahani, Location & Timings | Raees Khan Khyber Shinwari Tikka Peshawar"
        description="Raees Khan Khyber Shinwari Tikka — Shakeel Plaza, University Road, Opposite Islamia College, Peshawar. Authentic Mutton Karahi Peshawar, Shinwari Tikka & Kabli Pulao for Dine-In, Pick-Up aur Home Delivery."
        canonicalPath="/about"
        schemas={[
          buildRestaurantSchema(settings),
          buildBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Our Story & Location', path: '/about' },
          ]),
        ]}
      />
      <Navbar />

      <section className="kst_ab_hero">
        <img
          src="/images/shinwari-karahi-feast.jpg"
          alt="Raees Khan Khyber Shinwari Tikka Peshawar — Mutton Karahi, Tikka & Kabli Pulao"
          className="kst_ab_hero_img"
        />
        <div className="kst_ab_hero_overlay" />
        <div className="kst_ab_hero_inner">
          <Link to="/" className="kst_ab_back">
            <ArrowLeft size={15} /> Menu Par Wapas Jayein
          </Link>
          <span className="kst_ab_tag">
            Raees Khan Khyber Shinwari Tikka · University Road, Peshawar
          </span>
          <h1>Raees Khan Khyber Shinwari Tikka — Peshawar Ka Asli Shinwari Zaiqa</h1>
          <p>
            Hamara maqsad hai ke aapko behtareen khana, saaf mahol aur tez service mile — chahe aap restaurant aayein ya ghar se order karein.
          </p>
        </div>
      </section>

      <main className="kst_ab_container">
        <section className="kst_ab_story">
          <div className="kst_ab_story_img_wrap">
            <img
              src="/images/restaurant-owner.png"
              alt="Raees Khan — Owner of Raees Khan Khyber Shinwari Tikka Peshawar"
              className="kst_ab_owner_img"
            />
          </div>

          <div className="kst_ab_story_copy">
            <span className="kst_ab_eyebrow">Hamari Pehchan</span>
            <h2>Asli Taste, Saaf Mahol &amp; Dil Se Service</h2>
            <p>
              <strong>Raees Khan Khyber Shinwari Tikka</strong> (Shakeel Plaza,
              University Road, Opposite Islamia College, Peshawar) apni namkeen
              Dumba &amp; Mutton Karahi, charcoal Shinwari Tikka aur Kabli Pulao
              ki wajah se poore Peshawar mein mashhoor hai. Raees Khan ki
              zere-nigrani har order fresh tayyar hota hai — bilkul wahi
              traditional Shinwari zaiqa jo aap hamare restaurant par pasand
              karte hain.
            </p>

            <div className="kst_ab_visit_meta">
              <span>
                <MapPin size={15} /> {EXACT_ADDRESS}
              </span>
              <span>
                <Clock size={15} /> {hours}
              </span>
              <span>
                <Phone size={15} />
                <a href={`tel:${phone}`}>{phone}</a> ·{' '}
                <a href={`tel:${DEFAULT_LANDLINE}`}>{DEFAULT_LANDLINE}</a> ·{' '}
                <a href={waHref} target="_blank" rel="noopener noreferrer">
                  WhatsApp
                </a>
              </span>
              <a href={`mailto:${DEFAULT_EMAIL}`}>
                <Mail size={15} /> {DEFAULT_EMAIL}
              </a>
            </div>

            <div className="kst_ab_story_ctas">
              <Link to="/" className="kst_ab_primary_btn">
                Abhi Order Karein <ArrowRight size={16} />
              </Link>
              <a
                href={GOOGLE_MAPS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="kst_ab_secondary_btn"
              >
                <MapPin size={15} /> Google Maps Par Dekhein
              </a>
              <button
                type="button"
                className="kst_ab_secondary_btn"
                onClick={handleOrderPickUp}
              >
                Self Pick-Up Order
              </button>
            </div>
          </div>
        </section>

        {/* Exact Google Map & Directions */}
        <section className="kst_ab_map_card" aria-label="Restaurant Location Map">
          <div className="kst_ab_map_head">
            <div>
              <span className="kst_ab_eyebrow">Hamara Pata (Location)</span>
              <h2>Shakeel Plaza, Opposite Islamia College</h2>
              <p>{EXACT_ADDRESS}</p>
            </div>
            <a
              href={GOOGLE_MAPS_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="kst_ab_primary_btn"
            >
              Directions Kholen <ExternalLink size={15} />
            </a>
          </div>
          <div className="kst_ab_map_frame_wrap">
            <iframe
              title="Raees Khan Khyber Shinwari Tikka — Shakeel Plaza, University Rd, Peshawar"
              src={GOOGLE_MAPS_EMBED}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              allowFullScreen
            />
          </div>
        </section>

        <section className="kst_ab_pillars_sec">
          <div className="kst_ab_sec_head">
            <h2>Raees Khan Khyber Shinwari Tikka Kyun Khaas Hai?</h2>
            <p>Saaf niyat, taaza gosht aur asli koylay ki aag.</p>
          </div>
          <div className="kst_ab_pillars_grid">
            {CRAFT_PILLARS.map(({ icon: Icon, title, body }) => (
              <article key={title} className="kst_ab_pillar_card">
                <span className="kst_ab_pillar_icon">
                  <Icon size={22} />
                </span>
                <h3>{title}</h3>
                <p>{body}</p>
              </article>
            ))}
          </div>
        </section>
      </main>

      <Footer />
      <LocationModal />
    </div>
  );
}
