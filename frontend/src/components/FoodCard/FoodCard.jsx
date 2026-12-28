import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { getItemSeoPath } from '../../utils/seo';
import './FoodCard.css';

export default function FoodCard({ product, onAdd, onSelect }) {
  const seoPath = getItemSeoPath(product);

  return (
    <article
      className="nandos_product_card"
      onClick={onSelect ? () => onSelect(product) : undefined}
      style={onSelect ? { cursor: 'pointer' } : undefined}
    >
      <Link
        to={seoPath}
        className="kst_sr_only_link"
        onClick={(e) => e.stopPropagation()}
        tabIndex={-1}
      >
        {product.title} — {product.price}
      </Link>

      <div className="nandos_card_img_wrap">
        {product.badge && (
          <span className="nandos_card_badge">{product.badge}</span>
        )}
        <img
          src={product.image}
          alt={`${product.title} — Raees Khan Khyber Shinwari Tikka Peshawar`}
          className="nandos_card_img"
          loading="lazy"
          onError={(e) => {
            if (e.currentTarget.dataset.fallbackApplied) return;
            e.currentTarget.dataset.fallbackApplied = '1';
            e.currentTarget.src = '/images/dish-karahi.jpg';
          }}
        />
      </div>

      <div className="nandos_card_body">
        <h3 className="nandos_card_title" title={product.title}>
          {product.title}
        </h3>

        <div className="nandos_card_footer">
          <div className="nandos_card_price_wrap">
            <span className="nandos_card_price">{product.price}</span>
            {product.originalPrice && (
              <span className="nandos_card_orig_price">
                {product.originalPrice}
              </span>
            )}
          </div>
          <button
            type="button"
            className="nandos_add_btn"
            onClick={(e) => {
              e.stopPropagation();
              onAdd(product, e.currentTarget);
            }}
            aria-label={`Add ${product.title} to cart`}
          >
            <Plus size={18} strokeWidth={2.8} />
          </button>
        </div>
      </div>
    </article>
  );
}
