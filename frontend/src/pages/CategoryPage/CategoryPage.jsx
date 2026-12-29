import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useDispatch } from 'react-redux';
import { ChevronRight } from 'lucide-react';
import Navbar from '../../components/Navbar/Navbar';
import LocationModal from '../../components/LocationModal/LocationModal';
import CartDrawer from '../../components/CartDrawer/CartDrawer';
import FoodCard from '../../components/FoodCard/FoodCard';
import DealCard from '../../components/DealCard/DealCard';
import ProductDetailModal from '../../components/ProductDetailModal/ProductDetailModal';
import Footer from '../../components/Footer/Footer';
import SeoHead from '../../components/SeoHead/SeoHead';
import NotFound from '../NotFound/NotFound';
import { PageRouteSkeleton } from '../../components/Skeleton/Skeleton';
import { useMenu } from '../../hooks/useMenu';
import { useSettings } from '../../hooks/useSettings';
import { addToCart } from '../../redux/cartSlice';
import {
  buildBreadcrumbSchema,
  buildCategoryMenuSchema,
  buildRestaurantSchema,
  getCategorySeoPath,
  humanizeSlug,
  slugifyText,
} from '../../utils/seo';
import { trackAddToCart, trackViewItem } from '../../utils/analytics';
import './CategoryPage.css';

export default function CategoryPage() {
  const { slug } = useParams();
  const dispatch = useDispatch();
  const { categories, products, deals, drinks, error, hasFetched, refetchMenu } = useMenu();
  const { settings } = useSettings();
  const [selectedProduct, setSelectedProduct] = useState(null);

  useEffect(() => {
    if (!selectedProduct) return;
    trackViewItem({
      id: selectedProduct.id,
      name: selectedProduct.title,
      category: selectedProduct.itemType || 'Menu',
      price: selectedProduct.priceValue,
    });
  }, [selectedProduct]);

  const categoryData = useMemo(() => {
    const target = String(slug || '').toLowerCase();
    if (!target) return null;

    if (target === 'deals') {
      return {
        kind: 'deals',
        name: 'Special Deals & Family Bundles',
        description:
          'Save on value combos, Mutton Shinwari Karahi deals, and family BBQ bundles at Raees Khan Khyber Shinwari Tikka on University Road, Peshawar.',
        image: deals[0]?.image?.url || '/images/shinwari-karahi-feast.jpg',
        items: deals.map((deal) => {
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
        }),
      };
    }

    if (target === 'drinks') {
      return {
        kind: 'drinks',
        name: 'Fresh Drinks & Peshawari Qehwa',
        description:
          'Peshawari Green Qehwa, chilled Lassi, mineral water, and soft drinks from Raees Khan Khyber Shinwari Tikka Peshawar.',
        image: drinks[0]?.image?.url || '/images/dish-pulao.jpg',
        items: drinks.map((drink) => {
          const startPrice = Number(
            drink.startingPrice ?? drink.variants?.[0]?.price ?? 0
          );
          const hasMulti =
            Array.isArray(drink.variants) && drink.variants.length > 1;
          return {
            id: drink._id,
            itemType: 'drink',
            title: drink.name,
            image: drink.image?.url || '/images/dish-pulao.jpg',
            priceValue: startPrice,
            price: hasMulti
              ? `From Rs. ${startPrice.toLocaleString()}`
              : `Rs. ${startPrice.toLocaleString()}`,
            badge: null,
            raw: drink,
          };
        }),
      };
    }

    const cat = categories.find(
      (c) => (c.slug || slugifyText(c.name)).toLowerCase() === target
    );
    if (!cat) return null;

    const catItems = products
      .filter((p) => String(p.category?._id || p.category) === String(cat._id))
      .map((prod) => {
        const startPrice = Number(
          prod.startingPrice ?? prod.variants?.[0]?.price ?? 0
        );
        const hasMulti =
          Array.isArray(prod.variants) && prod.variants.length > 1;
        return {
          id: prod._id,
          itemType: 'product',
          title: prod.name,
          image: prod.image?.url || '/images/dish-karahi.jpg',
          priceValue: startPrice,
          price: hasMulti
            ? `From Rs. ${startPrice.toLocaleString()}`
            : `Rs. ${startPrice.toLocaleString()}`,
          badge: prod.isPopular ? 'Popular' : null,
          raw: prod,
        };
      });

    return {
      kind: 'category',
      name: cat.name,
      description:
        cat.description ||
        `Order ${cat.name} fresh from Raees Khan Khyber Shinwari Tikka at Shakeel Plaza, University Road, Peshawar.`,
      image: cat.image?.url || catItems[0]?.image || '/images/dish-karahi.jpg',
      items: catItems,
    };
  }, [slug, categories, products, deals, drinks]);

  const canonicalPath = `/category/${slug}`;
  const fallbackName = humanizeSlug(slug) || 'Menu Category';

  if (!hasFetched && !error) {
    const pendingCrumbs = [
      { name: 'Home', path: '/' },
      { name: fallbackName, path: canonicalPath },
    ];
    return (
      <>
        <SeoHead
          title={`${fallbackName} Menu & Prices Peshawar`}
          description={`Order fresh ${fallbackName} from Raees Khan Khyber Shinwari Tikka at Shakeel Plaza, University Road, Peshawar.`}
          canonicalPath={canonicalPath}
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
      <div className="kst_cat_page">
        <SeoHead
          title={`${fallbackName} Menu & Prices Peshawar`}
          description={`Order fresh ${fallbackName} from Raees Khan Khyber Shinwari Tikka at Shakeel Plaza, University Road, Peshawar.`}
          canonicalPath={canonicalPath}
          schemas={[buildRestaurantSchema(settings)]}
        />
        <Navbar />
        <main className="kst_cat_main" style={{ textAlign: 'center', padding: '48px 16px' }}>
          <h1>{fallbackName}</h1>
          <p style={{ margin: '10px 0 18px' }}>{error}</p>
          <button type="button" className="kst_cat_pill is-active" onClick={refetchMenu}>
            Retry Loading Menu
          </button>
        </main>
        <Footer />
      </div>
    );
  }

  if (!categoryData) {
    return (
      <NotFound
        title="Category Not Found"
        message="This menu category could not be found. Browse our full Raees Khan Khyber Shinwari Tikka menu instead."
      />
    );
  }

  const crumbs = [
    { name: 'Home', path: '/' },
    { name: categoryData.name, path: canonicalPath },
  ];

  const handleQuickAdd = (cardProduct) => {
    const raw = cardProduct?.raw;
    if (!raw) return;

    const variants = (raw.variants || []).filter((v) => v.isAvailable !== false);
    const hasChoices =
      cardProduct.itemType === 'deal'
        ? Boolean(raw.allowDrinkSelection || raw.description)
        : variants.length > 1 ||
          (raw.spiceOptions?.length || 0) > 0 ||
          (raw.extras?.length || 0) > 0 ||
          (raw.suggestedDrinks?.length || 0) > 0;

    if (hasChoices) {
      setSelectedProduct(cardProduct);
      return;
    }

    const firstVar = variants[0];
    const variantLabel =
      cardProduct.itemType === 'drink'
        ? firstVar?.size || ''
        : firstVar?.name || '';

    const payload = {
      itemType: cardProduct.itemType,
      itemId: raw._id,
      variantId: firstVar?._id,
      variantName: variantLabel,
      spiceLevel: '',
      extras: [],
      title: variantLabel
        ? `${cardProduct.title} (${variantLabel})`
        : cardProduct.title,
      image: cardProduct.image,
      priceValue: cardProduct.priceValue,
      qty: 1,
    };
    dispatch(addToCart(payload));
    trackAddToCart(payload);
  };

  return (
    <div className="kst_cat_page">
      <SeoHead
        title={`${categoryData.name} Menu & Prices Peshawar`}
        description={categoryData.description}
        canonicalPath={canonicalPath}
        image={categoryData.image}
        schemas={[
          buildRestaurantSchema(settings),
          buildBreadcrumbSchema(crumbs),
          buildCategoryMenuSchema(
            categoryData.name,
            categoryData.items,
            canonicalPath
          ),
        ]}
      />

      <Navbar />

      <main className="kst_cat_main">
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

        <header className="kst_cat_header">
          <h1>{categoryData.name}</h1>
          <p>{categoryData.description}</p>
        </header>

        {/* Internal Category Navigation */}
        <nav className="kst_cat_pills" aria-label="All menu categories">
          <Link to="/" className="kst_cat_pill">
            Full Menu
          </Link>
          <Link
            to="/category/deals"
            className={`kst_cat_pill ${slug === 'deals' ? 'is-active' : ''}`}
          >
            Special Deals
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat._id}
              to={getCategorySeoPath(cat)}
              className={`kst_cat_pill ${
                slug === cat.slug ? 'is-active' : ''
              }`}
            >
              {cat.name}
            </Link>
          ))}
          <Link
            to="/category/drinks"
            className={`kst_cat_pill ${slug === 'drinks' ? 'is-active' : ''}`}
          >
            Drinks
          </Link>
        </nav>

        {categoryData.kind === 'deals' ? (
          <div className="kst_cat_deals_grid">
            {categoryData.items.map((deal) => (
              <DealCard
                key={deal.id}
                deal={deal}
                onAdd={handleQuickAdd}
                onSelect={setSelectedProduct}
              />
            ))}
          </div>
        ) : (
          <div className="kst_cat_products_grid">
            {categoryData.items.map((product) => (
              <FoodCard
                key={product.id}
                product={product}
                onAdd={handleQuickAdd}
                onSelect={setSelectedProduct}
              />
            ))}
          </div>
        )}
      </main>

      {selectedProduct && (
        <ProductDetailModal
          key={selectedProduct.id}
          product={selectedProduct}
          onClose={() => setSelectedProduct(null)}
          onConfirmAdd={(itemsToAdd, note) => {
            itemsToAdd.forEach((entry) => {
              const item = { ...entry, note };
              dispatch(addToCart(item));
              trackAddToCart(item);
            });
          }}
        />
      )}

      <CartDrawer />
      <LocationModal />
      <Footer />
    </div>
  );
}
