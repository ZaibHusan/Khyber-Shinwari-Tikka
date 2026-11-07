import React, { useState, useRef, useEffect, useCallback } from 'react';
import './StickyCartBar.css';
import { ChevronRight, ChevronLeft, Menu, X } from 'lucide-react';

const CATEGORIES = [
  { id: 'deals', name: 'Deals', icon: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=300&q=80' },
  { id: 'whats-new', name: "What's New", icon: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=300&q=80' },
  { id: 'appeteasers', name: 'Appeteasers', icon: 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=300&q=80' },
  { id: 'peri-chicken', name: 'PERi PERi Chicken', icon: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=300&q=80' },
  { id: 'sharing-platters', name: 'Sharing Platters', icon: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=300&q=80' },
  { id: 'burgers-pitas-wraps', name: 'Burgers, Pitas, Wraps', icon: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=300&q=80' },
  { id: 'salads', name: 'Salads', icon: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=300&q=80' },
  { id: 'sides', name: 'Sides', icon: 'https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=300&q=80' },
  { id: 'nandinos', name: "Nandino's", icon: 'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=300&q=80' },
  { id: 'drinks', name: 'Drinks', icon: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=300&q=80' },
  { id: 'desserts', name: 'Desserts', icon: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=300&q=80' },
  { id: 'add-ons', name: 'Add-ons', icon: 'https://images.unsplash.com/photo-1472476443507-c7a5948772fc?auto=format&fit=crop&w=300&q=80' }
];

export default function StickyCartBar({ onSelectCategory }) {
  const [activeCategory, setActiveCategory] = useState('deals');
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const scrollTrackRef = useRef(null);
  const itemRefs = useRef({});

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

    // rAF-throttled scroll listener (prevents setState storms)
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
  }, [updateScrollArrows]);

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
      behavior: 'smooth'
    });
  }, []);

  /* ---------- Category select ---------- */
  const handleCategorySelect = useCallback(
    (cat) => {
      setActiveCategory(cat.id);
      setIsMobileMenuOpen(false);

      // Center the clicked item (deferred so drawer close doesn't fight the scroll)
      requestAnimationFrame(() => {
        const btnNode = itemRefs.current[cat.id];
        const trackNode = scrollTrackRef.current;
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

      // Optional auto-scroll to matching section
      const sectionEl = document.getElementById(cat.id);
      if (sectionEl) {
        const yOffset = -130;
        const y =
          sectionEl.getBoundingClientRect().top +
          window.pageYOffset +
          yOffset;
        window.scrollTo({ top: y, behavior: 'smooth' });
      }
    },
    [onSelectCategory]
  );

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
          <div className="scb_sticky_scroll_track" ref={scrollTrackRef}>
            {CATEGORIES.map((cat) => {
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  ref={(node) => {
                    itemRefs.current[cat.id] = node;
                  }}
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
            })}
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
              {CATEGORIES.map((cat) => {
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