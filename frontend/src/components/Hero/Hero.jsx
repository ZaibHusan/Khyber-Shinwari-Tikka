import { useState, useEffect } from 'react';
import { useSelector } from 'react-redux';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './Hero.css';

const FALLBACK_BANNERS = [
  {
    id: 'fallback-1',
    image: '/images/shinwari-dera-banner.jpg',
    alt: 'Raees Khan Khyber Shinwari Tikka Traditional Dera & Charcoal Kitchen Peshawar',
  },
  {
    id: 'fallback-2',
    image: '/images/shinwari-karahi-feast.jpg',
    alt: 'Authentic Peshawari Shinwari Mutton Karahi Feast at Raees Khan Khyber Shinwari Tikka',
  },
  {
    id: 'fallback-3',
    image: '/images/hero-1.jpg',
    alt: 'Raees Khan Khyber Shinwari Tikka Special Platter',
  },
  {
    id: 'fallback-4',
    image: '/images/hero-2.jpg',
    alt: 'Royal BBQ Charcoal Skewers',
  },
  {
    id: 'fallback-5',
    image: '/images/hero-3.jpg',
    alt: 'Peshawari Dumba Karahi & Naan',
  },
];

export default function Hero() {
  const settingsData = useSelector((state) => state.settings?.data);
  const settingsBanners = settingsData?.banners;

  const heroBanners =
    Array.isArray(settingsBanners) && settingsBanners.length > 0
      ? settingsBanners.map((b, idx) => ({
          id: b._id || `banner-${idx}`,
          image: b.url,
          alt: b.title || 'Raees Khan Khyber Shinwari Tikka Promotion',
        }))
      : FALLBACK_BANNERS;

  const [currentSlide, setCurrentSlide] = useState(0);
  const safeSlide = currentSlide % heroBanners.length;

  useEffect(() => {
    if (heroBanners.length <= 1) return undefined;
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroBanners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [heroBanners.length]);

  const nextSlide = () =>
    setCurrentSlide((prev) => (prev + 1) % heroBanners.length);

  const prevSlide = () =>
    setCurrentSlide(
      (prev) => (prev - 1 + heroBanners.length) % heroBanners.length
    );

  return (
    <section className="nandos_hero_section">
      <div className="nandos_hero_card">
        {/* TOP PART: Pure Uncropped Image Slider */}
        <div className="nandos_slider_viewport">
          <div
            className="nandos_slider_track"
            style={{ transform: `translateX(-${safeSlide * 100}%)` }}
          >
            {heroBanners.map((banner, index) => (
              <div className="nandos_slide" key={banner.id}>
                <img
                  src={banner.image}
                  alt={banner.alt}
                  className="nandos_banner_img"
                  loading={index === 0 ? 'eager' : 'lazy'}
                  fetchPriority={index === 0 ? 'high' : 'auto'}
                  decoding={index === 0 ? 'sync' : 'async'}
                />
              </div>
            ))}
          </div>

          {heroBanners.length > 1 && (
            <>
              <button
                type="button"
                className="nandos_arrow nandos_arrow_left"
                onClick={prevSlide}
                aria-label="Previous slide"
              >
                <ChevronLeft className="nandos_arrow_icon" strokeWidth={2.5} />
              </button>

              <button
                type="button"
                className="nandos_arrow nandos_arrow_right"
                onClick={nextSlide}
                aria-label="Next slide"
              >
                <ChevronRight className="nandos_arrow_icon" strokeWidth={2.5} />
              </button>
            </>
          )}
        </div>

        {/* BOTTOM PART: The Premium Spacer Bar below the image */}
        <div className="nandos_bottom_spacer">
          <div className="nandos_pagination">
            {heroBanners.map((_, index) => (
              <button
                key={index}
                type="button"
                className={`nandos_dot ${safeSlide === index ? 'is_active' : ''}`}
                onClick={() => setCurrentSlide(index)}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>

          <div className="nandos_secure_box">
            <span className="nandos_secure_label">SECURE PAYMENTS</span>
            <div className="nandos_payment_logos">
              <div className="nandos_pay_card">
                <span className="nandos_visa_text">VISA</span>
              </div>

              <div className="nandos_pay_card">
                <svg
                  className="nandos_mc_svg"
                  viewBox="0 0 36 22"
                  fill="none"
                  xmlns="http://www.w3.org/2000/svg"
                >
                  <circle cx="13" cy="11" r="9" fill="#EB001B" />
                  <circle cx="23" cy="11" r="9" fill="#F79E1B" fillOpacity="0.9" />
                </svg>
              </div>

              <div className="nandos_pay_card">
                <div className="nandos_easypaisa_badge">
                  <img
                    src="/images/easypisa.svg"
                    alt="Easypaisa"
                    className="nandos_easypaisa_img"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
