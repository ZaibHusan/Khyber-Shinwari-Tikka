import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Search, ArrowRight, Flame, ChevronUp, RotateCw } from 'lucide-react';
import { useMenu } from '../../hooks/useMenu';
import { addToCart } from '../../redux/cartSlice';
import FoodCard from '../FoodCard/FoodCard';
import DealCard from '../DealCard/DealCard';
import CartDrawer from '../CartDrawer/CartDrawer';
import ProductDetailModal from '../ProductDetailModal/ProductDetailModal';
import { trackAddToCart, trackViewItem } from '../../utils/analytics';
import './MenuSection.css';

const HIGHLIGHT_COLORS = ['#c5e898', '#fbc4ab', '#ffd166', '#bde4f4'];
const DEFAULT_WHATSAPP = '+92 333 9585884';

const formatWhatsAppNumber = (raw = '') => {
  const digits = String(raw).replace(/\D/g, '');
  if (!digits || digits.startsWith('091') || digits.startsWith('9291')) {
    return '923339585884';
  }
  if (digits.startsWith('0')) return `92${digits.slice(1)}`;
  return digits;
};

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

    const cartEntry = {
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
    };
    dispatch(addToCart(cartEntry));
    trackAddToCart(cartEntry);
    pulseTray();
  };

  useEffect(() => {
    if (!selectedProduct) return;
    trackViewItem({
      id: selectedProduct.id,
      name: selectedProduct.title,
      category: selectedProduct.itemType || 'Menu',
      price: selectedProduct.priceValue,
    });
  }, [selectedProduct]);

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
  const settings = useSelector((state) => state.settings?.data);
  const cartItems = useSelector((state) => state.cart?.items || []);
  const selectedArea = useSelector((state) => state.fulfillment?.area || '');
  const whatsappNumber = formatWhatsAppNumber(
    settings?.whatsapp || settings?.whatsappNumber || DEFAULT_WHATSAPP
  );
  const whatsappText = useMemo(() => {
    if (cartItems.length > 0) {
      const cartSummary = cartItems
        .map((it) => `• ${it.qty}x ${it.title} (Rs. ${(Number(it.priceValue || 0) * it.qty).toLocaleString()})`)
        .join('\n');
      const subtotal = cartItems.reduce(
        (sum, it) => sum + Number(it.priceValue || 0) * it.qty,
        0
      );
      return [
        'Assalam-o-Alaikum Raees Khan Khyber Shinwari Tikka!',
        'I need assistance with my order:',
        cartSummary,
        `Items Total: Rs. ${subtotal.toLocaleString()}${selectedArea ? ` · Area: ${selectedArea}` : ''}`,
      ].join('\n');
    }
    return `Assalam-o-Alaikum Raees Khan Khyber Shinwari Tikka! I am browsing your menu on shinwaritikka.com${
      selectedArea ? ` (Area: ${selectedArea})` : ''
    } and want help placing an order.`;
  }, [cartItems, selectedArea]);
  const whatsappUrl = `https://wa.me/${whatsappNumber}?text=${encodeURIComponent(whatsappText)}`;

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

      <div className="nandos_floating_right_stack">
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="nandos_floating_whatsapp"
          aria-label="Chat with us on WhatsApp"
          title="Chat on WhatsApp"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            width="24"
            height="24"
            fill="#FFFFFF"
            aria-hidden="true"
          >
            <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z" />
          </svg>
        </a>

        <button
          type="button"
          className="nandos_floating_btn right"
          onClick={scrollToTop}
          aria-label="Scroll to top"
        >
          <ChevronUp size={22} strokeWidth={2.6} />
        </button>
      </div>

      <CartDrawer trayRef={trayRef} trayPulse={trayPulse} flyers={[]} />

      <ProductDetailModal
        key={selectedProduct?.id || 'none'}
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onConfirmAdd={(itemsToAdd) => {
          itemsToAdd.forEach((item) => {
            dispatch(addToCart(item));
            trackAddToCart(item);
          });
          pulseTray();
        }}
      />
    </main>
  );
}
