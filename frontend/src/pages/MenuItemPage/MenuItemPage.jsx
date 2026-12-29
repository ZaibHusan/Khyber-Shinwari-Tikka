import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Flame,
  Minus,
  Plus,
  ShoppingBag,
  Sparkles,
} from 'lucide-react';
import Navbar from '../../components/Navbar/Navbar';
import LocationModal from '../../components/LocationModal/LocationModal';
import CartDrawer from '../../components/CartDrawer/CartDrawer';
import Footer from '../../components/Footer/Footer';
import SeoHead from '../../components/SeoHead/SeoHead';
import NotFound from '../NotFound/NotFound';
import { PageRouteSkeleton } from '../../components/Skeleton/Skeleton';
import { useMenu } from '../../hooks/useMenu';
import { useSettings } from '../../hooks/useSettings';
import { addToCart, openCartDrawer } from '../../redux/cartSlice';
import {
  buildBreadcrumbSchema,
  buildFaqSchema,
  buildMenuItemSchema,
  buildRestaurantSchema,
  getCategorySeoPath,
  getDrinkSlug,
  getItemSeoPath,
  humanizeSlug,
  slugifyText,
} from '../../utils/seo';
import { trackAddToCart, trackViewItem } from '../../utils/analytics';
import './MenuItemPage.css';

export default function MenuItemPage({ mode = 'product' }) {
  const { slug } = useParams();
  const dispatch = useDispatch();
  const { categories, products, deals, drinks, error, hasFetched, refetchMenu } = useMenu();
  const { settings } = useSettings();

  const matchInfo = useMemo(() => {
    const target = String(slug || '').toLowerCase();
    if (!target) return null;

    if (mode === 'deal') {
      const deal = deals.find(
        (d) => (d.slug || slugifyText(d.name)).toLowerCase() === target
      );
      if (!deal) return null;
      return { itemType: 'deal', raw: deal, category: null };
    }

    if (mode === 'drink') {
      const drink = drinks.find(
        (d) => getDrinkSlug(d).toLowerCase() === target
      );
      if (!drink) return null;
      return { itemType: 'drink', raw: drink, category: null };
    }

    const prod = products.find(
      (p) => (p.slug || slugifyText(p.name)).toLowerCase() === target
    );
    if (!prod) return null;
    const catId = prod.category?._id || prod.category;
    const cat = categories.find((c) => String(c._id) === String(catId)) || null;
    return { itemType: 'product', raw: prod, category: cat };
  }, [slug, mode, deals, drinks, products, categories]);

  const raw = matchInfo?.raw || null;
  const itemType = matchInfo?.itemType || mode;
  const category = matchInfo?.category || null;

  const availableVariants = useMemo(() => {
    if (!raw || itemType === 'deal') return [];
    const list = Array.isArray(raw.variants) ? raw.variants : [];
    return list.filter((v) => v.isAvailable !== false);
  }, [raw, itemType]);

  const spiceOptions = useMemo(() => {
    if (!raw || itemType !== 'product') return [];
    return Array.isArray(raw.spiceOptions) ? raw.spiceOptions : [];
  }, [raw, itemType]);

  const availableExtras = useMemo(() => {
    if (!raw || itemType !== 'product') return [];
    const list = Array.isArray(raw.extras) ? raw.extras : [];
    return list.filter((e) => e.isAvailable !== false);
  }, [raw, itemType]);

  const suggestedDrinks = useMemo(() => {
    if (!raw || itemType !== 'product') return [];
    const list = Array.isArray(raw.suggestedDrinks) ? raw.suggestedDrinks : [];
    return list.filter((d) => d && d.isAvailable !== false);
  }, [raw, itemType]);

  const [selectedVariantId, setSelectedVariantId] = useState('');
  const [selectedSpice, setSelectedSpice] = useState('');
  const [selectedExtras, setSelectedExtras] = useState([]);
  const [selectedDrinkIds, setSelectedDrinkIds] = useState([]);
  const [qty, setQty] = useState(1);

  const trackedItemPrice = raw
    ? itemType === 'deal'
      ? Number(raw.price || 0)
      : Number(availableVariants[0]?.price ?? raw.startingPrice ?? 0)
    : 0;

  useEffect(() => {
    if (!raw?._id) return;
    trackViewItem({
      id: raw._id,
      name: raw.name,
      category: category?.name || itemType,
      price: trackedItemPrice,
    });
  }, [raw?._id, raw?.name, category?.name, itemType, trackedItemPrice]);

  const routePrefix =
    mode === 'deal' ? '/deals' : mode === 'drink' ? '/drinks' : '/menu';
  const fallbackCanonicalPath = `${routePrefix}/${slug}`;
  const fallbackDishName = humanizeSlug(slug) || 'Menu Dish';

  if (!hasFetched && !error) {
    const pendingCrumbs = [
      { name: 'Home', path: '/' },
      { name: fallbackDishName, path: fallbackCanonicalPath },
    ];
    return (
      <>
        <SeoHead
          title={`${fallbackDishName} — Peshawar`}
          description={`Order ${fallbackDishName} fresh from Raees Khan Khyber Shinwari Tikka at Shakeel Plaza, University Road, Peshawar.`}
          canonicalPath={fallbackCanonicalPath}
          schemas={[
            buildRestaurantSchema(settings),
            buildBreadcrumbSchema(pendingCrumbs),
          ]}
        />
        <PageRouteSkeleton />
      </>
    );
  }

  if (!hasFetched && error) {
    return (
      <div className="kst_item_page">
        <SeoHead
          title={`${fallbackDishName} — Peshawar`}
          description={`Order ${fallbackDishName} fresh from Raees Khan Khyber Shinwari Tikka at Shakeel Plaza, University Road, Peshawar.`}
          canonicalPath={fallbackCanonicalPath}
          schemas={[buildRestaurantSchema(settings)]}
        />
        <Navbar />
        <main className="kst_item_main" style={{ textAlign: 'center', padding: '48px 16px' }}>
          <h1>{fallbackDishName}</h1>
          <p style={{ margin: '10px 0 18px' }}>{error}</p>
          <button type="button" className="kst_item_order_btn" onClick={refetchMenu}>
            Retry Loading Dish
          </button>
        </main>
        <Footer />
      </div>
    );
  }

  if (!matchInfo || !raw) {
    return (
      <NotFound
        title="Dish Not Found"
        message="This menu item is no longer available. Explore our fresh Shinwari Karahi, Tikka, Kabli Pulao, and family deals at Raees Khan Khyber Shinwari Tikka."
      />
    );
  }

  const activeVariant =
    availableVariants.find((v) => v._id === selectedVariantId) ||
    availableVariants[0] ||
    null;
  const activeSpice = selectedSpice || spiceOptions[0] || '';

  const basePrice =
    itemType === 'deal'
      ? Number(raw.price || 0)
      : Number(activeVariant?.price ?? raw.startingPrice ?? 0);

  const extrasTotal = selectedExtras.reduce((sum, exName) => {
    const found = availableExtras.find((e) => e.name === exName);
    return sum + (found ? Number(found.price || 0) : 0);
  }, 0);

  const drinksTotal = selectedDrinkIds.reduce((sum, drinkId) => {
    const d = suggestedDrinks.find((x) => x._id === drinkId);
    const firstVar =
      d?.variants?.find((v) => v.isAvailable !== false) || d?.variants?.[0];
    return sum + Number(firstVar?.price ?? d?.startingPrice ?? 0);
  }, 0);

  const unitItemPrice = basePrice + extrasTotal;
  const grandTotal = unitItemPrice * qty + drinksTotal;

  const fallbackImg =
    itemType === 'deal'
      ? '/images/shinwari-karahi-feast.jpg'
      : itemType === 'drink'
        ? '/images/dish-pulao.jpg'
        : '/images/dish-karahi.jpg';
  const itemImage = raw.image?.url || fallbackImg;
  const canonicalPath = getItemSeoPath({ itemType, raw });

  const categoryLabel =
    itemType === 'deal'
      ? 'Special Deals'
      : itemType === 'drink'
        ? 'Fresh Drinks'
        : category?.name || 'Shinwari Menu';
  const categoryPath =
    itemType === 'deal'
      ? '/category/deals'
      : itemType === 'drink'
        ? '/category/drinks'
        : category
          ? getCategorySeoPath(category)
          : '/';

  const crumbs = [
    { name: 'Home', path: '/' },
    { name: categoryLabel, path: categoryPath },
    { name: raw.name, path: canonicalPath },
  ];

  const seoDescription =
    raw.description?.trim() ||
    `Order ${raw.name} fresh from Raees Khan Khyber Shinwari Tikka (University Road, Peshawar) starting at Rs. ${basePrice.toLocaleString()}. Available for dine-in, self pick-up, and delivery across Peshawar.`;

  const relatedItems = (
    itemType === 'deal'
      ? deals.filter((d) => d._id !== raw._id).slice(0, 4).map((d) => ({
          id: d._id,
          name: d.name,
          price: Number(d.price || 0),
          image: d.image?.url || '/images/shinwari-karahi-feast.jpg',
          path: getItemSeoPath({ itemType: 'deal', raw: d }),
        }))
      : itemType === 'drink'
        ? drinks.filter((d) => d._id !== raw._id).slice(0, 4).map((d) => ({
            id: d._id,
            name: d.name,
            price: Number(d.startingPrice ?? d.variants?.[0]?.price ?? 0),
            image: d.image?.url || '/images/dish-pulao.jpg',
            path: getItemSeoPath({ itemType: 'drink', raw: d }),
          }))
        : products
            .filter(
              (p) =>
                p._id !== raw._id &&
                (!category ||
                  String(p.category?._id || p.category) === String(category._id))
            )
            .slice(0, 4)
            .map((p) => ({
              id: p._id,
              name: p.name,
              price: Number(p.startingPrice ?? p.variants?.[0]?.price ?? 0),
              image: p.image?.url || '/images/dish-karahi.jpg',
              path: getItemSeoPath({ itemType: 'product', raw: p }),
            }))
  );

  const toggleExtra = (name) => {
    setSelectedExtras((prev) =>
      prev.includes(name) ? prev.filter((x) => x !== name) : [...prev, name]
    );
  };

  const toggleDrink = (drinkId) => {
    setSelectedDrinkIds((prev) =>
      prev.includes(drinkId)
        ? prev.filter((x) => x !== drinkId)
        : [...prev, drinkId]
    );
  };

  const handleAddToOrder = () => {
    const variantLabel =
      itemType === 'drink'
        ? activeVariant?.size || ''
        : itemType === 'deal'
          ? raw.badge || 'Deal Bundle'
          : activeVariant?.name || '';

    const detailParts = [];
    if (variantLabel && itemType !== 'deal') detailParts.push(variantLabel);
    if (activeSpice) detailParts.push(activeSpice);
    if (selectedExtras.length > 0) detailParts.push(`+${selectedExtras.join(', ')}`);

    const displayTitle =
      detailParts.length > 0
        ? `${raw.name} (${detailParts.join(' · ')})`
        : raw.name;

    const mainCartItem = {
      itemType,
      itemId: raw._id,
      variantId: activeVariant?._id,
      variantName: variantLabel,
      spiceLevel: activeSpice,
      extras: selectedExtras,
      title: displayTitle,
      image: itemImage,
      priceValue: unitItemPrice,
      qty,
    };
    dispatch(addToCart(mainCartItem));
    trackAddToCart(mainCartItem);

    selectedDrinkIds.forEach((drinkId) => {
      const drink = suggestedDrinks.find((d) => d._id === drinkId);
      if (!drink) return;
      const drinkVar =
        drink.variants?.find((v) => v.isAvailable !== false) || drink.variants?.[0];
      const dPrice = Number(drinkVar?.price ?? drink.startingPrice ?? 0);
      const dSize = drinkVar?.size || 'Regular';
      dispatch(
        addToCart({
          itemType: 'drink',
          itemId: drink._id,
          variantId: drinkVar?._id,
          variantName: dSize,
          spiceLevel: '',
          extras: [],
          title: `${drink.name} (${dSize})`,
          image: drink.image?.url || '/images/dish-pulao.jpg',
          priceValue: dPrice,
          qty: 1,
        })
      );
    });

    dispatch(openCartDrawer());
  };

  const itemFaqs = [
    {
      q: `How much does ${raw.name} cost at Raees Khan Khyber Shinwari Tikka Peshawar?`,
      a: `${raw.name} starts at Rs. ${basePrice.toLocaleString()} at Raees Khan Khyber Shinwari Tikka (Shakeel Plaza, University Road, Opposite Islamia College, Peshawar), prepared fresh to order with 100% Zabiha Halal ingredients.`,
    },
    {
      q: `Can I order ${raw.name} for home delivery or dine-in in Peshawar?`,
      a: `Yes, ${raw.name} is available for hot home delivery across Peshawar, self pick-up, and family/executive dine-in at Raees Khan Khyber Shinwari Tikka on University Road.`,
    },
  ];

  return (
    <div className="kst_item_page">
      <SeoHead
        title={`${raw.name} — Rs. ${basePrice.toLocaleString()} | ${categoryLabel}`}
        description={seoDescription}
        canonicalPath={canonicalPath}
        image={itemImage}
        ogType="product"
        schemas={[
          buildRestaurantSchema(settings),
          buildBreadcrumbSchema(crumbs),
          buildMenuItemSchema({
            name: raw.name,
            description: seoDescription,
            image: itemImage,
            price: basePrice,
            isAvailable:
              itemType === 'deal'
                ? raw.isActive !== false
                : raw.isAvailable !== false,
            categoryName: categoryLabel,
            urlPath: canonicalPath,
          }),
          buildFaqSchema(itemFaqs),
        ]}
      />

      <Navbar />

      <main className="kst_item_main">
        {/* Crawlable Breadcrumb Navigation */}
        <nav className="kst_breadcrumbs" aria-label="Breadcrumb">
          {crumbs.map((c, idx) => (
            <span key={c.path} className="kst_bc_item">
              {idx > 0 && <ChevronRight size={14} aria-hidden="true" />}
              {idx === crumbs.length - 1 ? (
                <span aria-current="page">{c.name}</span>
              ) : (
                <Link to={c.path}>{c.name}</Link>
              )}
            </span>
          ))}
        </nav>

        <div className="kst_item_card">
          <div className="kst_item_media">
            <img
              src={itemImage}
              alt={`${raw.name} — Raees Khan Khyber Shinwari Tikka Peshawar`}
              loading="eager"
              fetchPriority="high"
            />
            {(raw.badge || raw.isPopular) && (
              <span className="kst_item_badge">
                {raw.badge || 'Popular Choice'}
              </span>
            )}
          </div>

          <div className="kst_item_info">
            <Link to={categoryPath} className="kst_item_cat_link">
              <ArrowLeft size={14} />
              <span>{categoryLabel}</span>
            </Link>

            <h1>{raw.name}</h1>

            <div className="kst_item_price_row">
              <strong>Rs. {unitItemPrice.toLocaleString()}</strong>
              {itemType === 'deal' && raw.originalValue > raw.price && (
                <span className="kst_item_orig">
                  Rs. {Number(raw.originalValue).toLocaleString()}
                </span>
              )}
              <span className="kst_item_halal">100% Zabiha Halal · Freshly Cooked</span>
            </div>

            <p className="kst_item_desc">{seoDescription}</p>

            {/* Deal Included Items */}
            {itemType === 'deal' &&
              Array.isArray(raw.itemsIncluded) &&
              raw.itemsIncluded.length > 0 && (
                <section className="kst_item_sec">
                  <h2>What&apos;s Included in This Deal</h2>
                  <div className="kst_item_chips">
                    {raw.itemsIncluded.map((it, idx) => (
                      <span key={idx} className="kst_item_chip">
                        <Sparkles size={13} /> {it.qty}x {it.name}
                      </span>
                    ))}
                  </div>
                </section>
              )}

            {/* Variants / Sizes */}
            {availableVariants.length > 0 && (
              <section className="kst_item_sec">
                <h2>{itemType === 'drink' ? 'Choose Size' : 'Choose Portion'}</h2>
                <div className="kst_item_opts">
                  {availableVariants.map((v) => {
                    const label = v.size || v.name;
                    const selected = activeVariant?._id === v._id;
                    return (
                      <button
                        key={v._id}
                        type="button"
                        className={`kst_item_opt ${selected ? 'is-selected' : ''}`}
                        onClick={() => setSelectedVariantId(v._id)}
                      >
                        <span>{label}</span>
                        <strong>Rs. {Number(v.price).toLocaleString()}</strong>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Spice Level */}
            {spiceOptions.length > 0 && (
              <section className="kst_item_sec">
                <h2>Spice Preference</h2>
                <div className="kst_item_opts">
                  {spiceOptions.map((sp) => (
                    <button
                      key={sp}
                      type="button"
                      className={`kst_item_opt ${
                        activeSpice === sp ? 'is-selected' : ''
                      }`}
                      onClick={() => setSelectedSpice(sp)}
                    >
                      <Flame size={14} />
                      <span>{sp}</span>
                    </button>
                  ))}
                </div>
              </section>
            )}

            {/* Extras */}
            {availableExtras.length > 0 && (
              <section className="kst_item_sec">
                <h2>Add-ons &amp; Extras</h2>
                <div className="kst_item_opts">
                  {availableExtras.map((ex) => {
                    const checked = selectedExtras.includes(ex.name);
                    return (
                      <button
                        key={ex._id || ex.name}
                        type="button"
                        className={`kst_item_opt ${checked ? 'is-selected' : ''}`}
                        onClick={() => toggleExtra(ex.name)}
                      >
                        {checked && <Check size={14} />}
                        <span>{ex.name}</span>
                        <strong>+Rs. {Number(ex.price).toLocaleString()}</strong>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Pair with a Drink */}
            {suggestedDrinks.length > 0 && (
              <section className="kst_item_sec">
                <h2>Pair with a Drink</h2>
                <div className="kst_item_opts">
                  {suggestedDrinks.map((drink) => {
                    const checked = selectedDrinkIds.includes(drink._id);
                    const firstVar =
                      drink.variants?.find((v) => v.isAvailable !== false) ||
                      drink.variants?.[0];
                    const dPrice = Number(
                      firstVar?.price ?? drink.startingPrice ?? 0
                    );
                    return (
                      <button
                        key={drink._id}
                        type="button"
                        className={`kst_item_opt is-drink ${
                          checked ? 'is-selected' : ''
                        }`}
                        onClick={() => toggleDrink(drink._id)}
                      >
                        <img
                          src={drink.image?.url || '/images/dish-pulao.jpg'}
                          alt={drink.name}
                          className="kst_item_drink_thumb"
                        />
                        <span>{drink.name}</span>
                        <strong>+Rs. {dPrice.toLocaleString()}</strong>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Quantity + Add to Order */}
            <div className="kst_item_buy_row">
              <div className="kst_item_qty">
                <button
                  type="button"
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                >
                  <Minus size={16} />
                </button>
                <span>{qty}</span>
                <button
                  type="button"
                  onClick={() => setQty((q) => q + 1)}
                  aria-label="Increase quantity"
                >
                  <Plus size={16} />
                </button>
              </div>

              <button
                type="button"
                className="kst_item_add_btn"
                disabled={settings?.isAcceptingOrders === false}
                onClick={handleAddToOrder}
              >
                <ShoppingBag size={17} />
                <span>
                  {settings?.isAcceptingOrders === false
                    ? 'Store Closed'
                    : `Add to Order · Rs. ${grandTotal.toLocaleString()}`}
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Related Items for Internal Linking */}
        {relatedItems.length > 0 && (
          <section className="kst_related_sec">
            <h2>More from {categoryLabel}</h2>
            <div className="kst_related_grid">
              {relatedItems.map((rel) => (
                <Link key={rel.id} to={rel.path} className="kst_related_card">
                  <img src={rel.image} alt={rel.name} loading="lazy" />
                  <div>
                    <h3>{rel.name}</h3>
                    <span>Rs. {rel.price.toLocaleString()}</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}
      </main>

      <CartDrawer />
      <LocationModal />
      <Footer />
    </div>
  );
}
