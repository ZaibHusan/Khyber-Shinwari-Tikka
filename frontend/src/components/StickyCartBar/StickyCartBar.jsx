import { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import './StickyCartBar.css';
import { ChevronRight, ChevronLeft, Menu, X } from 'lucide-react';
import { useMenu } from '../../hooks/useMenu';

export default function StickyCartBar({ onSelectCategory, activeCategoryId }) {
  const { categories, products, deals, drinks, loading } = useMenu();

  // Build dynamic category bar: Deals first -> Drinks second -> Active Categories
  const categoriesList = useMemo(() => {
    const list = [];

    if (deals.length > 0) {
      list.push({
        id: 'deals',
        name: 'Deals',
        icon: deals[0]?.image?.url || '/images/shinwari-karahi-feast.jpg',
      });
    }

    if (drinks.length > 0) {
      list.push({
        id: 'drinks',
        name: 'Drinks',
        icon: drinks[0]?.image?.url || '/images/dish-pulao.jpg',
      });
    }

    categories.forEach((cat) => {
      const hasProducts = products.some(
        (p) => (p.category?._id || p.category) === cat._id
      );
      if (hasProducts) {
        list.push({
          id: cat.slug,
          name: cat.name,
          icon: cat.image?.url || '/images/dish-karahi.jpg',
        });
      }
    });

    return list;
  }, [categories, products, deals, drinks]);

  const [internalActive, setInternalActive] = useState('deals');
  const activeCategory = activeCategoryId || internalActive;
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const scrollTrackRef = useRef(null);

  /* ---------- Chevron visibility ---------- */
  const updateScrollArrows = useCallback(() => {
    const el = scrollTrackRef.current;
    if (!el) return;
    const { scrollLeft, scrollWidth, clientWidth } = el;
    setCanScrollLeft(scrollLeft > 8);
    setCanScrollRight(scrollLeft + clientWidth < scrollWidth - 8);
  }, []);

  useEffect(() => {
    const el = scrollTrackRef.current;
    if (!el) return;

    updateScrollArrows();

    let frame = null;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        updateScrollArrows();
        frame = null;
      });
    };

    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', updateScrollArrows);

    return () => {
      el.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', updateScrollArrows);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [updateScrollArrows, categoriesList.length]);

  /* ---------- Body scroll lock while drawer open ---------- */
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isMobileMenuOpen]);

  /* ---------- ESC to close drawer ---------- */
  useEffect(() => {
    if (!isMobileMenuOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setIsMobileMenuOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isMobileMenuOpen]);

  /* ---------- Arrow scroll ---------- */
  const handleScrollBy = useCallback((direction) => {
    const el = scrollTrackRef.current;
    if (!el) return;
    const amount = Math.max(el.clientWidth * 0.65, 200);
    el.scrollBy({
      left: direction === 'left' ? -amount : amount,
      behavior: 'smooth',
    });
  }, []);

  /* ---------- Category select ---------- */
  const handleCategorySelect = (cat) => {
    setInternalActive(cat.id);
    setIsMobileMenuOpen(false);

    requestAnimationFrame(() => {
      const btnNode = document.getElementById(`scb-tab-${cat.id}`);
      const trackNode = document.getElementById('scb-scroll-track');
      if (!btnNode || !trackNode) return;
      const trackRect = trackNode.getBoundingClientRect();
      const btnRect = btnNode.getBoundingClientRect();
      const offset =
        btnRect.left -
        trackRect.left -
        trackRect.width / 2 +
        btnRect.width / 2;
      trackNode.scrollBy({ left: offset, behavior: 'smooth' });
    });

    if (typeof onSelectCategory === 'function') onSelectCategory(cat);

    const sectionEl = document.getElementById(cat.id);
    if (sectionEl) {
      const yOffset = -130;
      const y =
        sectionEl.getBoundingClientRect().top +
        window.pageYOffset +
        yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  return (
    <>
      <div className="scb_sticky_bar">
        <div className="scb_sticky_inner">
          {/* Mobile hamburger */}
          <button
            type="button"
            className="scb_mobile_menu_btn"
            aria-label="Open categories menu"
            aria-expanded={isMobileMenuOpen}
            onClick={() => setIsMobileMenuOpen(true)}
          >
            <Menu size={16} strokeWidth={2.3} />
          </button>

          {/* Left chevron */}
          <button
            type="button"
            className={`scb_sticky_nav_arrow left ${
              canScrollLeft ? 'is_visible' : 'is_hidden'
            }`}
            aria-label="Scroll categories left"
            tabIndex={canScrollLeft ? 0 : -1}
            onClick={() => handleScrollBy('left')}
          >
            <ChevronLeft size={18} strokeWidth={2.5} />
          </button>

          {/* Track */}
          <div id="scb-scroll-track" className="scb_sticky_scroll_track" ref={scrollTrackRef}>
            {loading && categoriesList.length === 0 ? (
              Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="scb_skeleton_item" aria-hidden="true">
                  <div className="scb_skeleton_thumb" />
                  <div className="scb_skeleton_text" />
                </div>
              ))
            ) : (
              categoriesList.map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    id={`scb-tab-${cat.id}`}
                    type="button"
                    onClick={() => handleCategorySelect(cat)}
                    className={`scb_sticky_item ${isActive ? 'active' : ''}`}
                    aria-pressed={isActive}
                  >
                    <div className="scb_sticky_badge">
                      <div className="scb_badge_red_card">
                        <svg
                          className="scb_badge_pattern"
                          viewBox="0 0 60 12"
                          fill="none"
                          xmlns="http://www.w3.org/2000/svg"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                          focusable="false"
                        >
                          <rect width="60" height="12" fill="#ffffff" />
                          <polygon points="0,0 12,0 6,12" fill="#f9424a" />
                          <polygon points="12,12 22,0 30,12" fill="#f9424a" />
                          <line x1="32" y1="12" x2="38" y2="0" stroke="#f9424a" strokeWidth="2.2" />
                          <line x1="36" y1="12" x2="42" y2="0" stroke="#f9424a" strokeWidth="2.2" />
                          <line x1="40" y1="12" x2="46" y2="0" stroke="#f9424a" strokeWidth="2.2" />
                          <line x1="44" y1="12" x2="50" y2="0" stroke="#f9424a" strokeWidth="2.2" />
                          <polygon points="48,12 55,2 60,12" fill="#f9424a" />
                        </svg>
                      </div>

                      <span className="scb_badge_pointer" aria-hidden="true" />

                      <img
                        src={cat.icon}
                        alt={cat.name}
                        className="scb_sticky_img"
                        loading="lazy"
                        draggable={false}
                      />
                    </div>

                    <span className="scb_sticky_label">{cat.name}</span>
                  </button>
                );
              })
            )}
          </div>

          {/* Right chevron */}
          <button
            type="button"
            className={`scb_sticky_nav_arrow right ${
              canScrollRight ? 'is_visible' : 'is_hidden'
            }`}
            aria-label="Scroll categories right"
            tabIndex={canScrollRight ? 0 : -1}
            onClick={() => handleScrollBy('right')}
          >
            <ChevronRight size={18} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {isMobileMenuOpen && (
        <div
          className="scb_drawer_backdrop"
          onClick={() => setIsMobileMenuOpen(false)}
          role="presentation"
        >
          <div
            className="scb_drawer_sheet"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Menu categories"
          >
            <div className="scb_drawer_handle" aria-hidden="true" />
            <div className="scb_drawer_header">
              <h3 className="scb_drawer_title">Menu</h3>
              <button
                type="button"
                className="scb_drawer_close"
                onClick={() => setIsMobileMenuOpen(false)}
                aria-label="Close menu"
              >
                <X size={20} />
              </button>
            </div>

            <div className="scb_drawer_list">
              {categoriesList.map((cat) => {
                const isActive = activeCategory === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    className={`scb_drawer_item ${isActive ? 'active' : ''}`}
                    onClick={() => handleCategorySelect(cat)}
                  >
                    <span>{cat.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
