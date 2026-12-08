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
  ArrowLeft,
  ArrowRight,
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

const DEFAULT_ADDRESS = 'Main University Road / Ring Road Kitchen, Peshawar';
const DEFAULT_PHONE = '+92 91 5842190';
const DEFAULT_HOURS = 'Daily · 12:00 PM – 02:00 AM';

const CRAFT_PILLARS = [
  {
    icon: Flame,
    title: 'Pure Dumba Fat & Pink Salt',
    body: 'True Shinwari craft avoids heavy artificial masala. Our iron karahis shimmer strictly with natural Dumba fat, Himalayan salt, green chilies, and fresh tomato pulp.',
  },
  {
    icon: UtensilsCrossed,
    title: 'Open-Pit Acacia Charcoal',
    body: 'Every skewer of Charsi Tikka, Mutton Chops, and Reshmi Kabab is hand-turned over seasoned acacia embers for an unmistakable smoky crust.',
  },
  {
    icon: Coffee,
    title: 'Hujra & Family Dera Hospitality',
    body: 'Traditional Peshawari family cabins paired with hot clay-oven Roghani Naan and aromatic Peshawari Green Qehwa after dinner.',
  },
  {
    icon: ShieldCheck,
    title: 'Daily Fresh Zabiha Halal',
    body: 'Fresh cuts sourced daily and cooked strictly to order when your online ticket reaches our charcoal station.',
  },
];

export default function About() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const settings = useSelector((state) => state.settings?.data);
  const phone = settings?.phone || DEFAULT_PHONE;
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
        title="Our Story, Heritage & Kitchen Hours Peshawar"
        description="Learn about Khyber Shinwari Tikka Peshawar: pure Dumba Karahi, open-pit acacia charcoal Charsi Tikka, Zabiha Halal cuts, and business hours."
        canonicalPath="/about"
        schemas={[
          buildRestaurantSchema(settings),
          buildBreadcrumbSchema([
            { name: 'Home', path: '/' },
            { name: 'Our Story & Hours', path: '/about' },
          ]),
        ]}
      />
      <Navbar />

      <section className="kst_ab_hero">
        <img
          src="/images/shinwari-karahi-feast.jpg"
          alt="Authentic Peshawari Khyber Shinwari Feast"
          className="kst_ab_hero_img"
        />
        <div className="kst_ab_hero_overlay" />
        <div className="kst_ab_hero_inner">
          <Link to="/" className="kst_ab_back">
            <ArrowLeft size={15} /> Back to Menu
          </Link>
          <span className="kst_ab_tag">Our Heritage · Peshawar, Khyber Pakhtunkhwa</span>
          <h1>Traditional Shinwari Craft, Cooked Fresh Over Charcoal</h1>
          <p>
            Khyber Shinwari Tikka brings authentic Pashtun flavors—sizzling salt-roasted Dumba Karahi, smoky tikka skewers, and warm Peshawari hospitality—straight to your table.
          </p>
        </div>
      </section>

      <main className="kst_ab_container">
        <section className="kst_ab_story">
          <div className="kst_ab_story_img_wrap">
            <img
              src="/images/shinwari-dera-banner.jpg"
              alt="Traditional Khyber Shinwari Kitchen"
            />
          </div>
          <div className="kst_ab_story_copy">
            <span className="kst_ab_eyebrow">The Shinwari Promise</span>
            <h2>Salt, Fresh Tomatoes &amp; Open Fire</h2>
            <p>
              Every Karahi and Tikka order is prepared individually in seasoned iron woks and open charcoal pits—packed piping hot in insulated delivery boxes or served fresh for Dine-In &amp; Self Pick-Up in Peshawar.
            </p>
            <div className="kst_ab_visit_meta">
              <span><MapPin size={15} /> {DEFAULT_ADDRESS}</span>
              <span><Clock size={15} /> {hours}</span>
              <a href={`tel:${phone}`}>
                <Phone size={15} /> {phone}
              </a>
            </div>
            <div className="kst_ab_story_ctas">
              <Link to="/" className="kst_ab_primary_btn">
                Order from Menu <ArrowRight size={16} />
              </Link>
              <button
                type="button"
                className="kst_ab_secondary_btn"
                onClick={handleOrderPickUp}
              >
                Order Self Pick-Up
              </button>
            </div>
          </div>
        </section>

        <section className="kst_ab_pillars_sec">
          <div className="kst_ab_sec_head">
            <h2>What Defines Our Kitchen</h2>
            <p>Simple ingredients, authentic fire, zero shortcuts.</p>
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
