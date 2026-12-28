import { Link } from 'react-router-dom';
import { Plus, Flame } from 'lucide-react';
import { getItemSeoPath } from '../../utils/seo';
import './DealCard.css';

export default function DealCard({
  deal,
  onAdd,
  onSelect,
  isSpotlight = false,
}) {
  const raw = deal.raw || {};
  const dealPrice = Number(deal.priceValue || raw.price || 0);
  const origPrice = Number(raw.originalValue || 0);
  const discountPct =
    origPrice > dealPrice
      ? Math.round(((origPrice - dealPrice) / origPrice) * 100)
      : 0;

  const badgeText =
    deal.badge || (discountPct >= 5 ? `${discountPct}% OFF` : 'Special Deal');

  const summaryText =
    raw.description?.trim() ||
    (Array.isArray(raw.itemsIncluded) && raw.itemsIncluded.length > 0
      ? raw.itemsIncluded.join(' • ')
      : 'Limited-time Shinwari value bundle');

  const seoPath = getItemSeoPath(deal);

  return (
    <article
      className={`kst_deal_card ${isSpotlight ? 'is-spotlight' : ''}`}
      onClick={onSelect ? () => onSelect(deal) : undefined}
    >
      <Link
        to={seoPath}
        className="kst_sr_only_link"
        onClick={(e) => e.stopPropagation()}
        tabIndex={-1}
      >
        {deal.title} — {deal.price}
      </Link>
      <div className="kst_deal_left">
        <div>
          {isSpotlight && (
            <span className="kst_deal_eyebrow">
              <Flame size={12} fill="#c83d2d" color="#c83d2d" />
              <span>Deal Spotlight</span>
            </span>
          )}
          <h3 className="kst_deal_title">{deal.title}</h3>
          <p className="kst_deal_desc">{summaryText}</p>
        </div>

        <div className="kst_deal_price_row">
          {deal.originalPrice && (
            <span className="kst_deal_orig">{deal.originalPrice}</span>
          )}
          <span className="kst_deal_price">{deal.price}</span>
        </div>
      </div>

      <div className="kst_deal_right">
        {badgeText && <span className="kst_deal_badge">{badgeText}</span>}
        <img
          src={deal.image}
          alt={`${deal.title} — Raees Khan Khyber Shinwari Tikka Deal`}
          className="kst_deal_img"
          loading="lazy"
          onError={(e) => {
            if (e.currentTarget.dataset.fallbackApplied) return;
            e.currentTarget.dataset.fallbackApplied = '1';
            e.currentTarget.src = '/images/shinwari-karahi-feast.jpg';
          }}
        />
        <button
          type="button"
          className="kst_deal_add_btn"
          onClick={(e) => {
            e.stopPropagation();
            onAdd(deal, e.currentTarget);
          }}
          aria-label={`Add ${deal.title} to cart`}
        >
          <Plus size={18} strokeWidth={2.8} />
        </button>
      </div>
    </article>
  );
}
