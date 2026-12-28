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
        q: 'What are the most popular meat & Shinwari dishes at Raees Khan Khyber Shinwari Tikka Peshawar?',
        a: 'At Raees Khan Khyber Shinwari Tikka (Raees Khan Shinwari), our signature dishes include Mutton Shinwari Karahi, Mutton Tikka, Mutton Pyaz Karahi, Mutton Gunderii, Chicken Karahi, Chicken Bar BQ, Chicken Badami, and authentic Kabli Pulao.',
      },
      {
        q: 'Which areas in Peshawar does Raees Khan Khyber Shinwari Tikka deliver to?',
        a:
          activeZones.length > 0
            ? `Raees Khan Khyber Shinwari Tikka delivers hot across ${activeZones.join(', ')} in Peshawar, and also offers executive & family dine-in and self pick-up at Shakeel Plaza, University Road, Opposite Islamia College.`
            : 'Raees Khan Khyber Shinwari Tikka delivers across major areas of Peshawar and offers executive & family dine-in and self pick-up at Shakeel Plaza, University Road, Opposite Islamia College.',
      },
      {
        q: 'What are the opening and closing hours of Raees Khan Khyber Shinwari Tikka?',
        a: `Our University Road Peshawar kitchen at Raees Khan Khyber Shinwari Tikka operates ${hoursLabel} (Pakistan Standard Time).`,
      },
      {
        q: 'Is all meat served at Raees Khan Khyber Shinwari Tikka 100% fresh Zabiha Halal?',
        a: 'Yes, all Mutton Karahi, Shinwari Tikka, Gunderii, Kabli Pulao, and BBQ dishes at Raees Khan Khyber Shinwari Tikka are prepared daily with 100% fresh Zabiha Halal meat cooked to order over charcoal.',
      },
      {
        q: 'What payment methods are accepted for online and dine-in orders?',
        a: `We accept ${
          settings?.codEnabled !== false ? 'Cash on Delivery (COD), ' : ''
        }Easypaisa, JazzCash, Bank Transfer (IBFT), and Card at Raees Khan Khyber Shinwari Tikka.`,
      },
    ],
    [activeZones, hoursLabel, settings?.codEnabled]
  );

  return (
    <div className="home">
      <SeoHead
        title="Raees Khan Khyber Shinwari Tikka Peshawar | Mutton Karahi, Tikka & Kabli Pulao"
        description="Raees Khan Khyber Shinwari Tikka (Khyber Shinwari Tikka) at Shakeel Plaza, University Road, Opposite Islamia College, Peshawar. Authentic Mutton Karahi Peshawar, Shinwari Tikka, Mutton Gunderii, Chicken BBQ & Kabli Pulao. Order online or dine in."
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
            <h1>Raees Khan Khyber Shinwari Tikka Peshawar — Mutton Karahi, Tikka &amp; Kabli Pulao</h1>
            <p>
              Located at {DEFAULT_ADDRESS}, <strong>Raees Khan Khyber Shinwari Tikka</strong>{' '}
              (widely known across Shinwari Peshawar as Raees Khan Shinwari and Khyber Shinwari
              Tikka) is a premier meat &amp; charcoal dining destination on University Road
              Peshawar — serving fresh Mutton Karahi Peshawar, Mutton Shinwari Tikka, Mutton Pyaz
              Karahi, Mutton Gunderii, Chicken Karahi, Chicken Bar BQ, Chicken Badami, and Kabli
              Pulao ({hoursLabel} · Tel: <a href={`tel:${phone}`}>{phone}</a>).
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
