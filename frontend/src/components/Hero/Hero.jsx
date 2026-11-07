import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import './Hero.css';

const heroBanners = [
  {
    id: 1,
    image: "https://assets.indolj.io/upload/1786613266-03.jpg", // Bold Espetada Dukkah Lima
    alt: "Espetada Dukkah Lima Promotion"
  },
  {
    id: 2,
    image: "https://assets.indolj.io/upload/1790837033-Main-Header-Banner-V2----Online-Deals--Oct-2026--New-Price.webp", // Big Crew Platter
    alt: "Big Crew Bigger PERI Promotion"
  },
  {
    id: 3,
    image: "https://assets.indolj.io/upload/web_banner-221195-74d107fcdebeda4a870f713322bac517.webp", // Zesty Smokey & Sunset Burger
    alt: "Zesty Smokey & Sunset Burger Promotion"
  },
  {
    id: 4,
    image: "https://scontent-waw2-2.xx.fbcdn.net/v/t39.30808-6/468836274_122180572622061351_830457143998753051_n.jpg?stp=dst-jpg_tt6&cstp=mx936x504&ctp=s936x504&_nc_cat=100&ccb=1-7&_nc_sid=86c6b0&_nc_eui2=AeF7IKGLLhs0wqADOE3bF3pzcgEBNztxvE1yAQE3O3G8TSD98XTww1fLO3_ln-AsK8p9Ohut0PugMFykhmwqtrh-&_nc_ohc=U2D4QbV3V9gQ7kNvwFzZ9-s&_nc_oc=Adok_5lD3AE85skXjtmWD5wWA_VpHWCHm1VYeAq3tMF9xkoIvJLA1IEQPJQvIxEviXY&_nc_zt=23&_nc_ht=scontent-waw2-2.xx&_nc_gid=GtQWdNsBRfHk1ym1FGvfqA&_nc_ss=792a8&oh=00_AQMgPVI4tUbfuYwFawEBQVDf6th0BHumUbiMBdSBqOYphQ&oe=6AE0E3CB",
    alt: "Family Platter Promotion"
  },
  {
    id: 5,
    image: "https://scontent-waw2-2.xx.fbcdn.net/v/t39.30808-6/438128763_122151015020061351_7406018047410243640_n.png?stp=dst-png&cstp=mx3365x1246&ctp=s3365x1246&_nc_cat=105&ccb=1-7&_nc_sid=cc71e4&_nc_eui2=AeG-DJOgHflgs_CE0sz0Sco2SdmY0JSolaVJ2ZjQlKiVpaXioNAIq1ti139E6GXi8AbWvOImdnjgptjdIojUQenh&_nc_ohc=JkOP0cB4lFsQ7kNvwFmeHjc&_nc_oc=AdrqQE8ii74PiJBtmxBFaAFAofIfhLqZAQdQZBdJlR8wNvmiExuLNj7C1Q0PV59DVdA&_nc_zt=23&_nc_ht=scontent-waw2-2.xx&_nc_gid=7v2XM5iYuWCwjRm1NMKEiQ&_nc_ss=792a8&oh=00_AQMW3qp6bG34Bs8gWHVQz4UK1aOjewEz4n6ZTjOyot5JKA&oe=6AE0E041", // Bold Espetada Dukkah Lima
    alt: "Espetada Dukkah Lima Promotion"
  }
];

export default function Hero() {
  const [currentSlide, setCurrentSlide] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentSlide((prev) => (prev + 1) % heroBanners.length);
    }, 5000);
    return () => clearInterval(timer);
  }, []);

  const nextSlide = () =>
    setCurrentSlide((prev) => (prev + 1) % heroBanners.length);

  const prevSlide = () =>
    setCurrentSlide((prev) => (prev - 1 + heroBanners.length) % heroBanners.length);

  return (
    <section className="nandos_hero_section">
      <div className="nandos_hero_card">

        {/* TOP PART: Pure Uncropped Image Slider */}
        <div className="nandos_slider_viewport">
          <div
            className="nandos_slider_track"
            style={{ transform: `translateX(-${currentSlide * 100}%)` }}
          >
            {heroBanners.map((banner, index) => (
              <div className="nandos_slide" key={banner.id}>
                <img
                  src={banner.image}
                  alt={banner.alt}
                  className="nandos_banner_img"
                  loading={index === 0 ? "eager" : "lazy"}
                />
              </div>
            ))}
          </div>

          {/* Left & Right Circular Arrows (Centered on Image Only) */}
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
        </div>

        {/* BOTTOM PART: The Premium Spacer Bar below the image */}
        <div className="nandos_bottom_spacer">

          {/* Center Pagination Dots */}
          <div className="nandos_pagination">
            {heroBanners.map((_, index) => (
              <button
                key={index}
                type="button"
                className={`nandos_dot ${currentSlide === index ? 'is_active' : ''}`}
                onClick={() => setCurrentSlide(index)}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>

          <div className="nandos_secure_box">
            <span className="nandos_secure_label">SECURE PAYMENTS</span>
            <div className="nandos_payment_logos">
              {/* VISA */}
              <div className="nandos_pay_card">
                <span className="nandos_visa_text">VISA</span>
              </div>

              {/* Mastercard */}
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

              {/* Easypaisa */}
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