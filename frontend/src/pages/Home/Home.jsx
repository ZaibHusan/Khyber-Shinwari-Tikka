import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import Navbar from '../../components/Navbar/Navbar';
import Hero from '../../components/Hero/Hero';
import LocationModal from '../../components/LocationModal/LocationModal';
import StickyCartBar from '../../components/StickyCartBar/StickyCartBar';
import MenuSection from '../../components/MenuSection/MenuSection';
import ActiveOrderBar from '../../components/ActiveOrderBar/ActiveOrderBar';
import Footer from '../../components/Footer/Footer';
import SeoHead from '../../components/SeoHead/SeoHead';
import { formatBusinessHours, useSettings } from '../../hooks/useSettings';
import {
  buildFaqSchema,
  buildRestaurantSchema,
  buildWebSiteSchema,
  DEFAULT_ADDRESS,
  DEFAULT_PHONE,
  getCategorySeoPath,
} from '../../utils/seo';
import './Home.css';

export default function Home() {
  const { settings } = useSettings();
  const categories = useSelector((state) => state.menu?.categories || []);
  const [activeCategory, setActiveCategory] = useState('deals');

  const handleActiveCategoryChange = (categoryId) => {
    setActiveCategory(categoryId);
  };

  const activeZones = useMemo(
    () =>
      (settings?.deliveryZones || [])
        .filter((z) => z.isActive !== false && z.areaName)
        .map((z) => z.areaName),
    [settings]
  );

  const hoursLabel = settings?.businessHours
    ? formatBusinessHours(settings.businessHours)
    : 'Daily · 12:00 PM – 11:59 PM';

  const phone = settings?.phone || DEFAULT_PHONE;

  const faqs = useMemo(
    () => [
      {
        q: 'Which areas in Peshawar does Khyber Shinwari Tikka deliver to?',
        a:
          activeZones.length > 0
            ? `We currently deliver hot across ${activeZones.join(', ')} in Peshawar, and also offer self pick-up and dine-in.`
            : 'We deliver across major areas of Peshawar and also offer self pick-up and dine-in.',
      },
      {
        q: 'What are the opening and closing hours of Khyber Shinwari Tikka?',
        a: `Our kitchen operates ${hoursLabel} (Pakistan Standard Time).`,
      },
      {
        q: 'Is all meat served at Khyber Shinwari Tikka 100% Halal?',
        a: 'Yes, all mutton, chicken, beef, and BBQ items are prepared daily with fresh Zabiha Halal meat cooked to order over charcoal.',
      },
      {
        q: 'What payment methods are accepted for online orders?',
        a: `We accept ${
          settings?.codEnabled !== false ? 'Cash on Delivery (COD), ' : ''
        }Easypaisa, JazzCash, and Bank Transfer (IBFT).`,
      },
    ],
    [activeZones, hoursLabel, settings?.codEnabled]
  );

  return (
    <div className="home">
      <SeoHead
        title="Khyber Shinwari Tikka Peshawar | Authentic Karahi, Tikka & Rosh"
        description="Order Mutton Shinwari Karahi, Dumba Rosh, Charsi Tikka, and family deals online in Peshawar. Fresh Zabiha Halal charcoal BBQ delivered hot or ready for pick-up."
        canonicalPath="/"
        schemas={[
          buildRestaurantSchema(settings),
          buildWebSiteSchema(),
          buildFaqSchema(faqs),
        ]}
      />

      <Navbar />

      {settings && settings.isAcceptingOrders === false && (
        <div className="home-closed-banner">
          <strong>Store Currently Closed:</strong>{' '}
          <span>
            {settings.closedMessage ||
              'Online ordering is paused right now. Please check back soon.'}
          </span>
        </div>
      )}

      <ActiveOrderBar />
      <Hero />
      <StickyCartBar
        activeCategoryId={activeCategory}
        onSelectCategory={handleActiveCategoryChange}
      />
      <MenuSection onSectionVisible={setActiveCategory} />

      {/* Semantic Local SEO, Crawlable Category Links & AI Overview FAQ Band */}
      <section className="kst_home_seo_band" aria-label="Restaurant information and FAQs">
        <div className="kst_home_seo_inner">
          <div className="kst_home_seo_intro">
            <h1>Khyber Shinwari Tikka Peshawar — Karahi, Tikka &amp; Rosh</h1>
            <p>
              Located at {DEFAULT_ADDRESS}, Khyber Shinwari Tikka serves authentic
              Peshawari Mutton Karahi, Dumba Rosh, Charsi Tikka, and family BBQ
              bundles ({hoursLabel} · Tel: <a href={`tel:${phone}`}>{phone}</a>).
            </p>
            {categories.length > 0 && (
              <nav className="kst_home_seo_links" aria-label="Menu categories">
                <Link to="/category/deals">Special Deals</Link>
                {categories.map((cat) => (
                  <Link key={cat._id} to={getCategorySeoPath(cat)}>
                    {cat.name}
                  </Link>
                ))}
                <Link to="/category/drinks">Drinks &amp; Qehwa</Link>
              </nav>
            )}
          </div>

          <div className="kst_home_faq_grid">
            {faqs.map((item) => (
              <details key={item.q} className="kst_home_faq_item">
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <Footer />
      <LocationModal />
    </div>
  );
}
