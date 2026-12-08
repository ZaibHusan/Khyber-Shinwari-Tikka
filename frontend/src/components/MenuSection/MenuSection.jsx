import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch } from 'react-redux';
import { Search, ArrowRight, Flame, ChevronUp, RotateCw } from 'lucide-react';
import { useMenu } from '../../hooks/useMenu';
import { addToCart } from '../../redux/cartSlice';
import FoodCard from '../FoodCard/FoodCard';
import DealCard from '../DealCard/DealCard';
import CartDrawer from '../CartDrawer/CartDrawer';
import ProductDetailModal from '../ProductDetailModal/ProductDetailModal';
import './MenuSection.css';

const HIGHLIGHT_COLORS = ['#c5e898', '#fbc4ab', '#ffd166', '#bde4f4'];

const mapProductToCard = (prod) => {
  const startPrice = Number(prod.startingPrice ?? prod.variants?.[0]?.price ?? 0);
  const hasMultipleVariants = Array.isArray(prod.variants) && prod.variants.length > 1;
  return {
    id: prod._id,
    itemType: 'product',
    title: prod.name,
    image: prod.image?.url || '/images/dish-karahi.jpg',
    priceValue: startPrice,
    price: hasMultipleVariants
      ? `From Rs. ${startPrice.toLocaleString()}`
      : `Rs. ${startPrice.toLocaleString()}`,
    badge: prod.isPopular ? 'Popular' : null,
    raw: prod,
  };
};

const mapDealToCard = (deal) => {
  const dealPrice = Number(deal.price || 0);
  const orig = Number(deal.originalValue || 0);
  return {
    id: deal._id,
    itemType: 'deal',
    title: deal.name,
    image: deal.image?.url || '/images/shinwari-karahi-feast.jpg',
    priceValue: dealPrice,
    price: `Rs. ${dealPrice.toLocaleString()}`,
    originalPrice: orig > dealPrice ? `Rs. ${orig.toLocaleString()}` : null,
    badge: deal.badge || (deal.isFeatured ? 'Deal' : null),
    raw: deal,
  };
};

const mapDrinkToCard = (drink) => {
  const startPrice = Number(drink.startingPrice ?? drink.variants?.[0]?.price ?? 0);
  const hasMultipleVariants = Array.isArray(drink.variants) && drink.variants.length > 1;
  return {
    id: drink._id,
    itemType: 'drink',
    title: drink.name,
    image: drink.image?.url || '/images/dish-pulao.jpg',
    priceValue: startPrice,
    price: hasMultipleVariants
      ? `From Rs. ${startPrice.toLocaleString()}`
      : `Rs. ${startPrice.toLocaleString()}`,
    badge: null,
    raw: drink,
  };
};

export default function MenuSection({ onSectionVisible }) {
  const dispatch = useDispatch();
  const { categories, products, deals, drinks, loading, error, refetchMenu } =
    useMenu();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [trayPulse, setTrayPulse] = useState(false);
  const sectionRefs = useRef({});
  const trayRef = useRef(null);
  const popularGridRef = useRef(null);
  const dealsRowRef = useRef(null);
  const dealsPausedRef = useRef(false);
  const hasNudgedPopularRef = useRef(false);

  const pulseTray = () => {
    setTrayPulse(true);
    setTimeout(() => setTrayPulse(false), 400);
  };

  // Quick '+' adds simple items directly; multi-option items open customizer
  const handleQuickAdd = (cardProduct) => {
    const raw = cardProduct?.raw;
    if (!raw) return;

    const variants = (raw.variants || []).filter((v) => v.isAvailable !== false);
    const hasChoices =
      variants.length > 1 ||
      (raw.spiceOptions?.length || 0) > 0 ||
      (raw.extras?.filter((e) => e.isAvailable !== false).length || 0) > 0 ||
      (raw.suggestedDrinks?.filter((d) => d.isAvailable !== false).length || 0) > 0;

    if (hasChoices) {
      setSelectedProduct(cardProduct);
      return;
    }

    const firstVar = variants[0];
    const variantLabel =
      cardProduct.itemType === 'drink'
        ? firstVar?.size || ''
        : cardProduct.itemType === 'deal'
          ? raw.badge || 'Deal Bundle'
          : firstVar?.name || '';

    dispatch(
      addToCart({
        itemType: cardProduct.itemType,
        itemId: raw._id,
        variantId: firstVar?._id,
        variantName: variantLabel,
        spiceLevel: '',
        extras: [],
        title: cardProduct.title,
        image: cardProduct.image,
        priceValue: Number(firstVar?.price ?? cardProduct.priceValue ?? 0),
        qty: 1,
      })
    );
    pulseTray();
  };

  // Build popular cards
  const popularCards = useMemo(
    () => products.filter((p) => p.isPopular).map(mapProductToCard),
    [products]
  );

  // Gentle one-time horizontal scroll nudge on mobile so users notice more items
  useEffect(() => {
    const el = popularGridRef.current;
    if (!el || popularCards.length <= 2 || hasNudgedPopularRef.current) {
      return undefined;
    }
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    let backTimer;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries[0]?.isIntersecting || hasNudgedPopularRef.current) return;
        if (el.scrollWidth <= el.clientWidth + 10) return;

        hasNudgedPopularRef.current = true;
        observer.disconnect();
        el.scrollBy({ left: 48, behavior: 'smooth' });
        backTimer = setTimeout(() => {
          el.scrollBy({ left: -48, behavior: 'smooth' });
        }, 480);
      },
      { threshold: 0.45 }
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      if (backTimer) clearTimeout(backTimer);
    };
  }, [popularCards.length]);

  // Build deal cards
  const dealCards = useMemo(() => {
    const mapped = deals.map(mapDealToCard);
    return [
      ...mapped.filter((d) => d.raw?.isFeatured),
      ...mapped.filter((d) => !d.raw?.isFeatured),
    ];
  }, [deals]);

  // Continuous one-by-one auto-scroll for Special Deals when visible
  useEffect(() => {
    const el = dealsRowRef.current;
    if (!el || dealCards.length <= 1) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return undefined;
    }

    let isVisible = false;
    const observer = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
      },
      { threshold: 0.3 }
    );
    observer.observe(el);

    const timer = setInterval(() => {
      if (!isVisible || dealsPausedRef.current) return;
      if (el.scrollWidth <= el.clientWidth + 8) return;

      const firstCard = el.firstElementChild;
      const step = firstCard ? firstCard.getBoundingClientRect().width + 12 : 320;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 10;

      if (atEnd) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: step, behavior: 'smooth' });
      }
    }, 3200);

    return () => {
      observer.disconnect();
      clearInterval(timer);
    };
  }, [dealCards.length]);

  // Build ordered sections: Special Deals (right after Popular) -> Categories -> Drinks
  const sections = useMemo(() => {
    const list = [];

    if (dealCards.length > 0) {
      list.push({
        id: 'deals',
        kind: 'deals',
        title: 'Special',
        highlightWord: 'Deals',
        highlightColor: '#ffea28',
        subtitle: 'Value combos & family Shinwari bundles',
        items: dealCards,
      });
    }

    categories.forEach((cat, idx) => {
      const catProducts = products.filter(
        (p) => (p.category?._id || p.category) === cat._id
      );
      if (catProducts.length > 0) {
        const words = cat.name.trim().split(/\s+/);
        const highlightWord = words.length > 1 ? words.pop() : '';
        const title = words.join(' ');
        list.push({
          id: cat.slug,
          kind: 'category',
          title,
          highlightWord,
          highlightColor: HIGHLIGHT_COLORS[idx % HIGHLIGHT_COLORS.length],
          subtitle: cat.description || '',
          items: catProducts.map(mapProductToCard),
        });
      }
    });

    if (drinks.length > 0) {
      list.push({
        id: 'drinks',
        kind: 'drinks',
        title: 'Fresh',
        highlightWord: 'Drinks',
        highlightColor: '#bde4f4',
        subtitle: 'Peshawari Qehwa, Lassi & chilled beverages',
        items: drinks.map(mapDrinkToCard),
      });
    }

    return list;
  }, [categories, products, dealCards, drinks]);

  useEffect(() => {
    if (!onSectionVisible || sections.length === 0) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) onSectionVisible(entry.target.id);
        });
      },
      { rootMargin: '-30% 0px -60% 0px', threshold: 0.01 }
    );
    Object.values(sectionRefs.current).forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, [onSectionVisible, sections.length]);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const scrollToTop = () => window.scrollTo({ top: 0, behavior: 'smooth' });

  const visibleSections = useMemo(() => {
    if (!normalizedQuery) return sections;
    return sections
      .map((sec) => ({
        ...sec,
        items: sec.items.filter((item) =>
          item.title.toLowerCase().includes(normalizedQuery)
        ),
      }))
      .filter((sec) => sec.items.length > 0);
  }, [sections, normalizedQuery]);

  return (
    <main className="nandos_menu_wrapper">
      <div className="nandos_search_container">
        <div className="nandos_search_pill">
          <Search size={18} className="nandos_search_icon" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Karahi, Tikka, Rosh, Deals or Drinks..."
            className="nandos_search_input"
            aria-label="Search menu items"
          />
          <button
            type="button"
            className="nandos_search_submit"
            aria-label="Submit search"
          >
            <ArrowRight size={17} strokeWidth={2.5} />
          </button>
        </div>
      </div>

      {/* Loading Skeleton */}
      {loading && sections.length === 0 && (
        <div className="nandos_product_grid" aria-busy="true">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="nandos_skeleton_card">
              <div className="nandos_skeleton_img" />
              <div className="nandos_skeleton_line" />
              <div className="nandos_skeleton_line short" />
            </div>
          ))}
        </div>
      )}

      {/* Error State */}
      {!loading && error && sections.length === 0 && (
        <div className="nandos_menu_state_box">
          <p>{error}</p>
          <button
            type="button"
            className="nandos_retry_btn"
            onClick={refetchMenu}
          >
            <RotateCw size={15} /> Retry Loading Menu
          </button>
        </div>
      )}

      {/* Popular Items */}
      {!normalizedQuery && popularCards.length > 0 && (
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
          <div ref={popularGridRef} className="nandos_product_grid">
            {popularCards.map((product) => (
              <FoodCard
                key={`pop-${product.id}`}
                product={product}
                onAdd={handleQuickAdd}
                onSelect={setSelectedProduct}
              />
            ))}
          </div>
        </section>
      )}

      {/* Dynamic Special Deals -> Food Categories -> Drinks */}
      {visibleSections.map((section) => {
        const isDealsSection = section.id === 'deals';

        return (
          <section
            key={section.id}
            id={section.id}
            ref={(el) => {
              sectionRefs.current[section.id] = el;
            }}
            className="nandos_category_section"
          >
            <div className="nandos_category_banner">
              <h2 className="nandos_banner_heading">
                {section.title && <span>{section.title} </span>}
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

            {isDealsSection ? (
              <div
                ref={dealsRowRef}
                className="kst_deals_scroll_row"
                onMouseEnter={() => {
                  dealsPausedRef.current = true;
                }}
                onMouseLeave={() => {
                  dealsPausedRef.current = false;
                }}
                onTouchStart={() => {
                  dealsPausedRef.current = true;
                }}
                onTouchEnd={() => {
                  setTimeout(() => {
                    dealsPausedRef.current = false;
                  }, 2500);
                }}
              >
                {section.items.map((deal) => (
                  <DealCard
                    key={deal.id}
                    deal={deal}
                    onAdd={handleQuickAdd}
                    onSelect={setSelectedProduct}
                  />
                ))}
              </div>
            ) : (
              <div className="nandos_product_grid">
                {section.items.map((product) => (
                  <FoodCard
                    key={product.id}
                    product={product}
                    onAdd={handleQuickAdd}
                    onSelect={setSelectedProduct}
                  />
                ))}
              </div>
            )}
          </section>
        );
      })}

      {/* Empty Search Result */}
      {!loading && normalizedQuery && visibleSections.length === 0 && (
        <div className="nandos_menu_state_box">
          <p>No dishes matched &ldquo;{searchQuery}&rdquo;.</p>
          <button
            type="button"
            className="nandos_retry_btn"
            onClick={() => setSearchQuery('')}
          >
            Clear Search
          </button>
        </div>
      )}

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

      <CartDrawer trayRef={trayRef} trayPulse={trayPulse} flyers={[]} />

      <ProductDetailModal
        key={selectedProduct?.id || 'none'}
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onConfirmAdd={(itemsToAdd) => {
          itemsToAdd.forEach((item) => dispatch(addToCart(item)));
          pulseTray();
        }}
      />
    </main>
  );
}
