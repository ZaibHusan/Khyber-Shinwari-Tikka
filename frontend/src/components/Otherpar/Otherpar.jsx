import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import './Otherpar.css';
import { Search, ArrowRight, Plus, Flame, ChevronUp, Minus, Trash2, ShoppingBag, X } from 'lucide-react';

const SEARCH_PLACEHOLDERS = [
  'Search for Chicken Wrap...',
  'Search for Feta Cheese...',
  'Search for Online Exclusive Deal...',
  'Search for Zesty Smokey Burger...',
  'Search for PERi-PERi Bites...'
];

const POPULAR_ITEMS = [
  {
    id: 'pop-1',
    title: 'PERi-PERi Bites',
    price: 'From Rs. 740',
    priceValue: 740,
    badge: 'Popular',
    image: 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'pop-2',
    title: '1/4 Chicken',
    price: 'From Rs. 730',
    priceValue: 730,
    badge: 'Most Favourite',
    image: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'pop-3',
    title: 'Zesty Smokey Burger',
    price: 'From Rs. 990',
    priceValue: 990,
    badge: 'New Arrival',
    image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80'
  },
  {
    id: 'pop-4',
    title: 'Creamy Feta Salad',
    price: 'Rs. 1200',
    priceValue: 1200,
    badge: null,
    image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80'
  }
];

const MENU_SECTIONS = [
  {
    id: 'deals',
    title: 'Deals',
    highlightWord: 'Deals',
    highlightColor: '#ffea28',
    subtitle: 'Big crew, bigger PERi, zero excuses',
    products: [
      { id: 'deal-1', title: 'Online Exclusive Solo Meal', price: 'Rs. 1450', priceValue: 1450, badge: 'Popular', image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80' },
      { id: 'deal-2', title: 'Duo Feast Platter', price: 'Rs. 3250', priceValue: 3250, badge: 'Most Favourite', image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80' },
      { id: 'deal-3', title: 'Family Big Crew Bundle', price: 'Rs. 5900', priceValue: 5900, badge: null, image: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=600&q=80' },
      { id: 'deal-4', title: 'Zesty Burger & Drink Combo', price: 'Rs. 1390', priceValue: 1390, badge: 'New Arrival', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'whats-new',
    title: "What's",
    highlightWord: 'New',
    highlightColor: '#69f069',
    subtitle: 'New Flavors. Same PERi-PERi love.',
    products: [
      { id: 'wn-1', title: 'Casa Fattoush Salad', price: 'Rs. 850', priceValue: 850, badge: null, image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80' },
      { id: 'wn-2', title: 'Creamy Feta Salad', price: 'Rs. 1200', priceValue: 1200, badge: null, image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80' },
      { id: 'wn-3', title: 'Roasted Tomato & Feta Dip', price: 'Rs. 850', priceValue: 850, badge: null, image: 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=600&q=80' },
      { id: 'wn-4', title: 'Zesty Smokey Burger', price: 'From Rs. 990', priceValue: 990, badge: 'New Arrival', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80' },
      { id: 'wn-5', title: 'Sunset Burger', price: 'From Rs. 990', priceValue: 990, badge: 'New Arrival', image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'appeteasers',
    title: 'Appe',
    highlightWord: 'teasers',
    highlightColor: '#ffea28',
    subtitle: 'Start the fire before the main event',
    products: [
      { id: 'app-1', title: 'Chicken Livers & A Portug...', price: 'Rs. 520', priceValue: 520, badge: null, image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80' },
      { id: 'app-2', title: 'Hummus with Pulled Chic...', price: 'Rs. 870', priceValue: 870, badge: null, image: 'https://images.unsplash.com/photo-1577906096429-f73c2c312435?auto=format&fit=crop&w=600&q=80' },
      { id: 'app-3', title: 'Hummus & Pita Bread', price: 'Rs. 550', priceValue: 550, badge: null, image: 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=600&q=80' },
      { id: 'app-4', title: 'Cheesy Festa Fries', price: 'From Rs. 620', priceValue: 620, badge: null, image: 'https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=600&q=80' },
      { id: 'app-5', title: 'PERi-PERi Bites', price: 'From Rs. 740', priceValue: 740, badge: 'Most Favourite', image: 'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=600&q=80' },
      { id: 'app-6', title: 'Spicy Mixed Olives', price: 'Rs. 490', priceValue: 490, badge: null, image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'peri-chicken',
    title: 'PERi-PERi',
    highlightWord: 'Chicken',
    highlightColor: '#ff7043',
    subtitle: 'Flame-grilled, juicy & legendary',
    products: [
      { id: 'chk-1', title: '1/4 Chicken', price: 'From Rs. 730', priceValue: 730, badge: 'Most Favourite', image: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=600&q=80' },
      { id: 'chk-2', title: '1/2 Chicken', price: 'From Rs. 1420', priceValue: 1420, badge: 'Popular', image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80' },
      { id: 'chk-3', title: 'Espetada Carnival', price: 'From Rs. 1850', priceValue: 1850, badge: null, image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80' },
      { id: 'chk-4', title: 'Dukkah Lima Skewer', price: 'From Rs. 1750', priceValue: 1750, badge: 'New Arrival', image: 'https://images.unsplash.com/photo-1529193591184-b1d58069ecdd?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'sharing-platters',
    title: 'Sharing',
    highlightWord: 'Platters',
    highlightColor: '#ffea28',
    subtitle: 'Because PERi-PERi tastes better together',
    products: [
      { id: 'plt-1', title: 'Full Platter', price: 'Rs. 3450', priceValue: 3450, badge: 'Most Favourite', image: 'https://images.unsplash.com/photo-1555939594-58d7cb561ad1?auto=format&fit=crop&w=600&q=80' },
      { id: 'plt-2', title: 'No Bones Platter', price: 'Rs. 3650', priceValue: 3650, badge: null, image: 'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=600&q=80' },
      { id: 'plt-3', title: 'Jumbo Platter', price: 'Rs. 6200', priceValue: 6200, badge: 'Popular', image: 'https://images.unsplash.com/photo-1598515214211-89d3c73ae83b?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'burgers-pitas-wraps',
    title: 'Burgers, Pitas,',
    highlightWord: 'Wraps',
    highlightColor: '#69f069',
    subtitle: 'Handheld flame-grilled goodness',
    products: [
      { id: 'bpw-1', title: 'Zesty Smokey Burger', price: 'From Rs. 990', priceValue: 990, badge: 'New Arrival', image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80' },
      { id: 'bpw-2', title: 'Sunset Burger', price: 'From Rs. 990', priceValue: 990, badge: 'New Arrival', image: 'https://images.unsplash.com/photo-1550547660-d9450f859349?auto=format&fit=crop&w=600&q=80' },
      { id: 'bpw-3', title: 'Chicken Wrap', price: 'From Rs. 920', priceValue: 920, badge: 'Most Favourite', image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?auto=format&fit=crop&w=600&q=80' },
      { id: 'bpw-4', title: 'Chicken Pita', price: 'From Rs. 890', priceValue: 890, badge: null, image: 'https://images.unsplash.com/photo-1529006557810-274b9b2fc783?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'salads',
    title: 'Fresh',
    highlightWord: 'Salads',
    highlightColor: '#69f069',
    subtitle: 'Crisp greens with a PERi twist',
    products: [
      { id: 'sal-1', title: 'Casa Fattoush Salad', price: 'Rs. 850', priceValue: 850, badge: 'New Arrival', image: 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=600&q=80' },
      { id: 'sal-2', title: 'Creamy Feta Salad', price: 'Rs. 1200', priceValue: 1200, badge: null, image: 'https://images.unsplash.com/photo-1512621776951-a57141f2eefd?auto=format&fit=crop&w=600&q=80' },
      { id: 'sal-3', title: 'Mediterranean Salad', price: 'Rs. 790', priceValue: 790, badge: null, image: 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'sides',
    title: 'Signature',
    highlightWord: 'Sides',
    highlightColor: '#ffea28',
    subtitle: 'Every main deserves a wingman',
    products: [
      { id: 'side-1', title: 'PERi-PERi Fries', price: 'Rs. 380', priceValue: 380, badge: 'Most Favourite', image: 'https://images.unsplash.com/photo-1576107232684-1279f3908594?auto=format&fit=crop&w=600&q=80' },
      { id: 'side-2', title: 'Spicy Rice', price: 'Rs. 380', priceValue: 380, badge: null, image: 'https://images.unsplash.com/photo-1516684732162-798a0062be99?auto=format&fit=crop&w=600&q=80' },
      { id: 'side-3', title: 'Garlic Bread', price: 'Rs. 380', priceValue: 380, badge: null, image: 'https://images.unsplash.com/photo-1573140247632-f8fd74997d5c?auto=format&fit=crop&w=600&q=80' },
      { id: 'side-4', title: 'Grilled Corn on the Cob', price: 'Rs. 380', priceValue: 380, badge: null, image: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'nandinos',
    title: 'Nandinos',
    highlightWord: '',
    highlightColor: '#ffea28',
    subtitle: 'Little heroes, big PERi smiles',
    products: [
      { id: 'nan-1', title: 'Chicken Burger', price: 'Rs. 850', priceValue: 850, badge: null, image: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=600&q=80' },
      { id: 'nan-2', title: 'Grilled Chicken Strips', price: 'Rs. 850', priceValue: 850, badge: 'Most Favourite', image: 'https://images.unsplash.com/photo-1562967914-608f82629710?auto=format&fit=crop&w=600&q=80' },
      { id: 'nan-3', title: 'Nandino Meal Box', price: 'Rs. 950', priceValue: 950, badge: null, image: 'https://images.unsplash.com/photo-1541592106381-b31e9677c0e5?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'drinks',
    title: 'Chilled',
    highlightWord: 'Drinks',
    highlightColor: '#69f069',
    subtitle: 'Cool down the PERi heat',
    products: [
      { id: 'drk-1', title: 'Designer Drink — Citra', price: 'Rs. 450', priceValue: 450, badge: 'Most Favourite', image: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?auto=format&fit=crop&w=600&q=80' },
      { id: 'drk-2', title: 'Soft Drink Can', price: 'Rs. 220', priceValue: 220, badge: null, image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?auto=format&fit=crop&w=600&q=80' },
      { id: 'drk-3', title: 'Mineral Water', price: 'Rs. 130', priceValue: 130, badge: null, image: 'https://images.unsplash.com/photo-1548839140-29a749e1cf4d?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'desserts',
    title: 'Sweet',
    highlightWord: 'Desserts',
    highlightColor: '#ffea28',
    subtitle: 'Always room for a sweet finish',
    products: [
      { id: 'des-1', title: 'Choc-A-Lot Cake', price: 'Rs. 690', priceValue: 690, badge: 'Most Favourite', image: 'https://images.unsplash.com/photo-1578985545062-69928b1d9587?auto=format&fit=crop&w=600&q=80' },
      { id: 'des-2', title: 'Caramel Cheesecake', price: 'Rs. 750', priceValue: 750, badge: null, image: 'https://images.unsplash.com/photo-1533134242443-d4fd215305ad?auto=format&fit=crop&w=600&q=80' }
    ]
  },
  {
    id: 'add-ons',
    title: 'Extra',
    highlightWord: 'Add-ons',
    highlightColor: '#ffea28',
    subtitle: 'Extra dips, cheese & pitas',
    products: [
      { id: 'add-1', title: 'PERi-Mayo Dip', price: 'Rs. 150', priceValue: 150, badge: null, image: 'https://images.unsplash.com/photo-1472476443507-c7a5948772fc?auto=format&fit=crop&w=600&q=80' },
      { id: 'add-2', title: 'Portuguese Roll', price: 'Rs. 140', priceValue: 140, badge: null, image: 'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=600&q=80' }
    ]
  }
];

export default function Otherpar({ onSectionVisible }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [placeholderIndex, setPlaceholderIndex] = useState(0);
  const [cart, setCart] = useState([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [flyers, setFlyers] = useState([]);
  const [trayPulse, setTrayPulse] = useState(false);
  const [liveMsg, setLiveMsg] = useState('');

  const sectionRefs = useRef({});
  const trayRef = useRef(null);
  const flyerIdRef = useRef(0);

  /* -------- search placeholder rotation -------- */
  useEffect(() => {
    const id = setInterval(() => {
      setPlaceholderIndex((p) => (p + 1) % SEARCH_PLACEHOLDERS.length);
    }, 3000);
    return () => clearInterval(id);
  }, []);

  /* -------- section visibility spy -------- */
  useEffect(() => {
    if (typeof onSectionVisible !== 'function') return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) onSectionVisible(entry.target.id);
        });
      },
      { rootMargin: '-140px 0px -65% 0px', threshold: 0 }
    );
    Object.values(sectionRefs.current).forEach((n) => n && observer.observe(n));
    return () => observer.disconnect();
  }, [onSectionVisible]);

  /* -------- derived cart totals -------- */
  const cartCount = useMemo(() => cart.reduce((s, i) => s + i.qty, 0), [cart]);
  const cartSubtotal = useMemo(
    () => cart.reduce((s, i) => s + i.priceValue * i.qty, 0),
    [cart]
  );

  /* -------- body scroll lock while drawer open -------- */
  useEffect(() => {
    if (!isCartOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [isCartOpen]);

  /* -------- ESC closes drawer -------- */
  useEffect(() => {
    if (!isCartOpen) return;
    const onKey = (e) => e.key === 'Escape' && setIsCartOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isCartOpen]);

  /* -------- flying product animation -------- */
  const spawnFlyer = useCallback((sourceEl, image) => {
    if (!sourceEl || !trayRef.current) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const srcRect = sourceEl.getBoundingClientRect();
    const trayRect = trayRef.current.getBoundingClientRect();

    const id = ++flyerIdRef.current;
    const startX = srcRect.left + srcRect.width / 2 - 24;
    const startY = srcRect.top + srcRect.height / 2 - 24;
    const endX = trayRect.left + trayRect.width / 2 - 24;
    const endY = trayRect.top + trayRect.height / 2 - 24;

    const flyer = {
      id,
      image,
      startX,
      startY,
      endX,
      endY
    };

    setFlyers((prev) => [...prev, flyer]);

    // Remove after animation
    setTimeout(() => {
      setFlyers((prev) => prev.filter((f) => f.id !== id));
    }, 700);
  }, []);

  const pulseTray = useCallback(() => {
    setTrayPulse(true);
    setTimeout(() => setTrayPulse(false), 400);
  }, []);

  const addToCart = useCallback(
    (product, sourceEl) => {
      setCart((prev) => {
        const idx = prev.findIndex((i) => i.id === product.id);
        if (idx > -1) {
          const copy = [...prev];
          copy[idx] = { ...copy[idx], qty: copy[idx].qty + 1 };
          return copy;
        }
        return [
          ...prev,
          {
            id: product.id,
            title: product.title,
            image: product.image,
            priceLabel: product.price,
            priceValue: product.priceValue,
            qty: 1
          }
        ];
      });

      // Feedback
      setLiveMsg(`${product.title} added to tray`);
      pulseTray();
      spawnFlyer(sourceEl, product.image);
    },
    [spawnFlyer, pulseTray]
  );

  const changeQty = useCallback((id, delta) => {
    setCart((prev) =>
      prev
        .map((i) => (i.id === id ? { ...i, qty: i.qty + delta } : i))
        .filter((i) => i.qty > 0)
    );
  }, []);

  const removeItem = useCallback((id) => {
    setCart((prev) => prev.filter((i) => i.id !== id));
  }, []);

  const clearCart = useCallback(() => {
    setCart([]);
    setIsCartOpen(false);
  }, []);

  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const normalizedQuery = searchQuery.trim().toLowerCase();

  /* -------- reusable card renderer -------- */
  const renderCard = (product) => (
    <article key={product.id} className="nandos_product_card">
      <div className="nandos_card_img_wrap">
        {product.badge && (
          <span className="nandos_card_badge">{product.badge}</span>
        )}
        <img
          src={product.image}
          alt={product.title}
          className="nandos_card_img"
          loading="lazy"
        />
      </div>
      <div className="nandos_card_body">
        <h3 className="nandos_card_title" title={product.title}>
          {product.title}
        </h3>
        <div className="nandos_card_footer">
          <span className="nandos_card_price">{product.price}</span>
          <button
            type="button"
            className="nandos_add_btn"
            onClick={(e) => addToCart(product, e.currentTarget)}
            aria-label={`Add ${product.title} to cart`}
          >
            <Plus size={18} strokeWidth={2.8} />
          </button>
        </div>
      </div>
    </article>
  );

  return (
    <main className="nandos_menu_wrapper">
      {/* Search */}
      <div className="nandos_search_container">
        <div className="nandos_search_pill">
          <Search size={18} className="nandos_search_icon" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={SEARCH_PLACEHOLDERS[placeholderIndex]}
            className="nandos_search_input"
            aria-label="Search menu items"
          />
          <button type="button" className="nandos_search_submit" aria-label="Submit search">
            <ArrowRight size={17} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Popular */}
      {!normalizedQuery && (
        <section className="nandos_popular_section">
          <div className="nandos_popular_header">
            <span className="nandos_flame_wrap" aria-hidden="true">
              <Flame size={28} fill="#ff9800" color="#ff5722" />
            </span>
            <div>
              <h2 className="nandos_popular_title">Popular Items</h2>
              <p className="nandos_popular_sub">Most ordered right now</p>
            </div>
          </div>
          <div className="nandos_product_grid">
            {POPULAR_ITEMS.map(renderCard)}
          </div>
        </section>
      )}

      {/* Sections */}
      {MENU_SECTIONS.map((section) => {
        const filtered = normalizedQuery
          ? section.products.filter((p) =>
              p.title.toLowerCase().includes(normalizedQuery)
            )
          : section.products;

        if (normalizedQuery && filtered.length === 0) return null;

        return (
          <section
            key={section.id}
            id={section.id}
            ref={(el) => { sectionRefs.current[section.id] = el; }}
            className="nandos_category_section"
          >
            <div className="nandos_category_banner">
              <h2 className="nandos_banner_heading">
                <span>{section.title}</span>{' '}
                {section.highlightWord && (
                  <span
                    className="nandos_banner_highlight"
                    style={{ backgroundColor: section.highlightColor }}
                  >
                    {section.highlightWord}
                  </span>
                )}
              </h2>
              {section.subtitle && (
                <div className="nandos_banner_subtitle_pill">
                  {section.subtitle}
                </div>
              )}
            </div>
            <div className="nandos_product_grid">{filtered.map(renderCard)}</div>
          </section>
        );
      })}

      {/* Floating buttons */}
      <button
        type="button"
        className="nandos_floating_btn left"
        onClick={() => window.scrollTo({ top: 380, behavior: 'smooth' })}
        aria-label="Jump to search"
      >
        <Search size={20} />
      </button>
      <button
        type="button"
        className="nandos_floating_btn right"
        onClick={scrollToTop}
        aria-label="Scroll to top"
      >
        <ChevronUp size={22} strokeWidth={2.6} />
      </button>

      {/* ---------------- FLOATING FOOD TRAY ---------------- */}
      <button
        type="button"
        ref={trayRef}
        className={`nandos_tray ${cartCount > 0 ? 'has_items' : ''} ${trayPulse ? 'pulse' : ''}`}
        onClick={() => setIsCartOpen(true)}
        aria-label={`Open cart, ${cartCount} items, subtotal Rs. ${cartSubtotal}`}
      >
        <span className="nandos_tray_icon_wrap">
          <ShoppingBag size={22} strokeWidth={2.4} />
          {cartCount > 0 && <span className="nandos_tray_badge">{cartCount}</span>}
        </span>
        <span className="nandos_tray_text">
          <span className="nandos_tray_title">Your Tray</span>
          <span className="nandos_tray_sub">
            {cartCount > 0 ? `Rs. ${cartSubtotal.toLocaleString()}` : 'Empty'}
          </span>
        </span>
      </button>

      {/* ---------------- FLYING PRODUCTS ---------------- */}
      {flyers.map((f) => (
        <img
          key={f.id}
          src={f.image}
          alt=""
          className="nandos_flyer"
          style={{
            left: f.startX,
            top: f.startY,
            '--end-x': `${f.endX - f.startX}px`,
            '--end-y': `${f.endY - f.startY}px`
          }}
        />
      ))}

      {/* ---------------- CART DRAWER ---------------- */}
      {isCartOpen && (
        <div className="nandos_cart_backdrop" onClick={() => setIsCartOpen(false)}>
          <aside
            className="nandos_cart_drawer"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Your tray"
          >
            <header className="nandos_cart_head">
              <h3>
                <ShoppingBag size={20} />
                <span>Your Tray</span>
              </h3>
              <button
                type="button"
                className="nandos_cart_close"
                onClick={() => setIsCartOpen(false)}
                aria-label="Close cart"
              >
                <X size={20} />
              </button>
            </header>

            <div className="nandos_cart_body">
              {cart.length === 0 ? (
                <div className="nandos_cart_empty">
                  <ShoppingBag size={44} strokeWidth={1.4} />
                  <p>Your tray is empty</p>
                  <span>Add some PERi-PERi magic to get started.</span>
                </div>
              ) : (
                cart.map((item) => (
                  <div key={item.id} className="nandos_cart_row">
                    <img src={item.image} alt={item.title} />
                    <div className="nandos_cart_meta">
                      <h4>{item.title}</h4>
                      <p>Rs. {item.priceValue} each</p>
                      <div className="nandos_cart_qty">
                        <button
                          type="button"
                          onClick={() => changeQty(item.id, -1)}
                          aria-label="Decrease quantity"
                        >
                          <Minus size={13} />
                        </button>
                        <span>{item.qty}</span>
                        <button
                          type="button"
                          onClick={() => changeQty(item.id, 1)}
                          aria-label="Increase quantity"
                        >
                          <Plus size={13} />
                        </button>
                        <button
                          type="button"
                          className="nandos_cart_trash"
                          onClick={() => removeItem(item.id)}
                          aria-label="Remove item"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                    <strong className="nandos_cart_line">
                      Rs. {item.priceValue * item.qty}
                    </strong>
                  </div>
                ))
              )}
            </div>

            {cart.length > 0 && (
              <footer className="nandos_cart_foot">
                <button type="button" className="nandos_cart_clear" onClick={clearCart}>
                  Clear tray
                </button>
                <div className="nandos_cart_total">
                  <span>Subtotal</span>
                  <strong>Rs. {cartSubtotal.toLocaleString()}</strong>
                </div>
                <button type="button" className="nandos_cart_checkout">
                  Proceed to Checkout
                </button>
              </footer>
            )}
          </aside>
        </div>
      )}

      {/* Live region for screen readers */}
      <div className="nandos_sr_live" role="status" aria-live="polite">
        {liveMsg}
      </div>
    </main>
  );
}