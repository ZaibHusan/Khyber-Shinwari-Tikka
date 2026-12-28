import { useEffect, useMemo, useState } from 'react';
import {
  X,
  Plus,
  Minus,
  Trash2,
  Share2,
  Check,
  Flame,
  ArrowRight,
  Sparkles,
  MessageCircle,
  Copy,
} from 'lucide-react';
import { getItemSeoPath, toAbsoluteUrl } from '../../utils/seo';
import './ProductDetailModal.css';

export default function ProductDetailModal({ product, onClose, onConfirmAdd }) {
  const raw = product?.raw || null;
  const itemType = product?.itemType || 'product';

  // Available variants for product or drink
  const availableVariants = useMemo(() => {
    if (!raw || itemType === 'deal') return [];
    const list = Array.isArray(raw.variants) ? raw.variants : [];
    return list.filter((v) => v.isAvailable !== false);
  }, [raw, itemType]);

  // Available spice options for product
  const spiceOptions = useMemo(() => {
    if (!raw || itemType !== 'product') return [];
    return Array.isArray(raw.spiceOptions) ? raw.spiceOptions : [];
  }, [raw, itemType]);

  // Available extras for product
  const availableExtras = useMemo(() => {
    if (!raw || itemType !== 'product') return [];
    const list = Array.isArray(raw.extras) ? raw.extras : [];
    return list.filter((e) => e.isAvailable !== false);
  }, [raw, itemType]);

  // Suggested drinks populated on product
  const suggestedDrinks = useMemo(() => {
    if (!raw || itemType !== 'product') return [];
    const list = Array.isArray(raw.suggestedDrinks) ? raw.suggestedDrinks : [];
    return list.filter((d) => d && d.isAvailable !== false);
  }, [raw, itemType]);

  const [selectedVariantId, setSelectedVariantId] = useState(
    () => availableVariants[0]?._id || ''
  );
  const [selectedSpice, setSelectedSpice] = useState(
    () => spiceOptions[0] || ''
  );
  const [selectedExtras, setSelectedExtras] = useState([]);
  const [selectedDrinkIds, setSelectedDrinkIds] = useState([]);
  const [note, setNote] = useState('');
  const [qty, setQty] = useState(1);
  const [copied, setCopied] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);

  useEffect(() => {
    if (!product) return undefined;
    const scrollY = window.scrollY || window.pageYOffset || 0;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    const prevBodyPosition = document.body.style.position;
    const prevBodyTop = document.body.style.top;
    const prevBodyLeft = document.body.style.left;
    const prevBodyRight = document.body.style.right;
    const prevBodyWidth = document.body.style.width;

    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';
    document.body.style.position = 'fixed';
    document.body.style.top = `-${scrollY}px`;
    document.body.style.left = '0';
    document.body.style.right = '0';
    document.body.style.width = '100%';

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
      document.body.style.position = prevBodyPosition;
      document.body.style.top = prevBodyTop;
      document.body.style.left = prevBodyLeft;
      document.body.style.right = prevBodyRight;
      document.body.style.width = prevBodyWidth;
      window.scrollTo(0, scrollY);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [product, onClose]);

  const activeVariant =
    availableVariants.find((v) => v._id === selectedVariantId) ||
    availableVariants[0] ||
    null;

  const basePrice =
    itemType === 'deal'
      ? Number(raw?.price || product?.priceValue || 0)
      : Number(activeVariant?.price ?? product?.priceValue ?? 0);

  const extrasTotal = useMemo(
    () =>
      selectedExtras.reduce((sum, extraName) => {
        const found = availableExtras.find((e) => e.name === extraName);
        return sum + (found ? Number(found.price || 0) : 0);
      }, 0),
    [selectedExtras, availableExtras]
  );

  const drinksTotal = useMemo(
    () =>
      selectedDrinkIds.reduce((sum, drinkId) => {
        const d = suggestedDrinks.find((x) => x._id === drinkId);
        const firstVar = d?.variants?.find((v) => v.isAvailable !== false) || d?.variants?.[0];
        return sum + Number(firstVar?.price ?? d?.startingPrice ?? 0);
      }, 0),
    [selectedDrinkIds, suggestedDrinks]
  );

  const unitItemPrice = basePrice + extrasTotal;
  const grandTotal = unitItemPrice * qty + drinksTotal;

  if (!product || !raw) return null;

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

  const shareUrl = toAbsoluteUrl(getItemSeoPath(product));
  const shareText = `Check out ${product.title} (Rs. ${unitItemPrice.toLocaleString()}) at Raees Khan Khyber Shinwari Tikka!`;

  const handleCopyLink = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareUrl);
      } else {
        const ta = document.createElement('textarea');
        ta.value = shareUrl;
        ta.setAttribute('readonly', '');
        ta.style.position = 'absolute';
        ta.style.left = '-9999px';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      setCopied(true);
      setTimeout(() => {
        setCopied(false);
        setShareOpen(false);
      }, 1400);
    } catch {
      // Ignore copy failure
    }
  };

  const handleShare = () => {
    setShareOpen((prev) => !prev);
  };

  const renderShareStrip = (variantClass = '') => {
    if (!shareOpen) return null;
    const encodedUrl = encodeURIComponent(shareUrl);
    const encodedText = encodeURIComponent(shareText);
    const encodedFull = encodeURIComponent(`${shareText} ${shareUrl}`);

    return (
      <div
        className={`kst_pd_share_strip ${variantClass}`}
        onClick={(e) => e.stopPropagation()}
        role="menu"
        aria-label="Share options"
      >
        <button
          type="button"
          className={`kst_share_tile is-copy ${copied ? 'is-copied' : ''}`}
          onClick={handleCopyLink}
          title={copied ? 'Copied!' : 'Copy Link'}
          aria-label="Copy link"
        >
          {copied ? <Check size={16} /> : <Copy size={16} />}
        </button>

        <a
          href={`https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`}
          target="_blank"
          rel="noreferrer"
          className="kst_share_tile is-fb"
          onClick={() => setShareOpen(false)}
          title="Share on Facebook"
          aria-label="Share on Facebook"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V5c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.6v3h2.7v8h3.2z" />
          </svg>
        </a>

        <a
          href={`https://wa.me/?text=${encodedFull}`}
          target="_blank"
          rel="noreferrer"
          className="kst_share_tile is-wa"
          onClick={() => setShareOpen(false)}
          title="Share on WhatsApp"
          aria-label="Share on WhatsApp"
        >
          <MessageCircle size={16} />
        </a>

        <a
          href={`https://twitter.com/intent/tweet?text=${encodedText}&url=${encodedUrl}`}
          target="_blank"
          rel="noreferrer"
          className="kst_share_tile is-tw"
          onClick={() => setShareOpen(false)}
          title="Share on X"
          aria-label="Share on X"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M22.46 6c-.77.35-1.6.58-2.46.69a4.3 4.3 0 0 0 1.88-2.38 8.59 8.59 0 0 1-2.72 1.04 4.28 4.28 0 0 0-7.29 3.9A12.14 12.14 0 0 1 3.04 4.8a4.28 4.28 0 0 0 1.32 5.71 4.24 4.24 0 0 1-1.94-.54v.05a4.28 4.28 0 0 0 3.43 4.2 4.3 4.3 0 0 1-1.93.07 4.28 4.28 0 0 0 4 2.97A8.58 8.58 0 0 1 2 19.07a12.1 12.1 0 0 0 6.56 1.92c7.88 0 12.2-6.53 12.2-12.2 0-.19 0-.37-.01-.56A8.72 8.72 0 0 0 22.46 6z" />
          </svg>
        </a>

        <a
          href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`}
          target="_blank"
          rel="noreferrer"
          className="kst_share_tile is-in"
          onClick={() => setShareOpen(false)}
          title="Share on LinkedIn"
          aria-label="Share on LinkedIn"
        >
          <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M6.94 8.5H3.56V19.5H6.94V8.5ZM5.25 3.5C4.14 3.5 3.25 4.39 3.25 5.5C3.25 6.6 4.14 7.5 5.25 7.5C6.35 7.5 7.25 6.6 7.25 5.5C7.25 4.39 6.35 3.5 5.25 3.5ZM20.44 13.02C20.44 9.88 18.76 8.22 16.16 8.22C14.37 8.22 13.48 9.2 13.02 9.93V8.5H9.65C9.7 9.48 9.65 19.5 9.65 19.5H13.02V13.36C13.02 13.02 13.05 12.69 13.15 12.45C13.42 11.78 14.03 11.09 15.07 11.09C16.41 11.09 17.06 12.11 17.06 13.6V19.5H20.44V13.02Z" />
          </svg>
        </a>
      </div>
    );
  };

  const handleAdd = () => {
    const variantLabel =
      itemType === 'drink'
        ? activeVariant?.size || ''
        : itemType === 'deal'
          ? raw.badge || 'Deal Bundle'
          : activeVariant?.name || '';

    const detailParts = [];
    if (variantLabel && itemType !== 'deal') detailParts.push(variantLabel);
    if (selectedSpice) detailParts.push(selectedSpice);
    if (selectedExtras.length > 0) detailParts.push(`+${selectedExtras.join(', ')}`);

    const displayTitle =
      detailParts.length > 0
        ? `${product.title} (${detailParts.join(' · ')})`
        : product.title;

    const itemsToAdd = [
      {
        itemType,
        itemId: raw._id,
        variantId: activeVariant?._id,
        variantName: variantLabel,
        spiceLevel: selectedSpice,
        extras: selectedExtras,
        title: displayTitle,
        image: product.image,
        priceValue: unitItemPrice,
        qty,
      },
    ];

    // Add checked suggested drinks as separate backend-valid drink cart items
    selectedDrinkIds.forEach((drinkId) => {
      const drink = suggestedDrinks.find((d) => d._id === drinkId);
      if (!drink) return;
      const drinkVar =
        drink.variants?.find((v) => v.isAvailable !== false) || drink.variants?.[0];
      const dPrice = Number(drinkVar?.price ?? drink.startingPrice ?? 0);
      const dSize = drinkVar?.size || 'Regular';
      itemsToAdd.push({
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
      });
    });

    onConfirmAdd(itemsToAdd, note.trim());
    onClose();
  };

  return (
    <div
      className="kst_pd_backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={product.title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="kst_pd_modal">
        {/* LEFT: Full-bleed Photo & Dish Summary */}
        <div className="kst_pd_media">
          <img
            src={product.image}
            alt={product.title}
            className="kst_pd_hero_img"
          />
          <div className="kst_pd_media_scrim" />

          {/* Floating Mobile Actions */}
          <div className="kst_pd_floating_actions">
            <button
              type="button"
              className="kst_pd_circle_btn"
              onClick={handleShare}
              aria-label="Share item"
            >
              {copied ? <Check size={17} /> : <Share2 size={17} />}
            </button>
            <button
              type="button"
              className="kst_pd_circle_btn is-dark"
              onClick={onClose}
              aria-label="Close modal"
            >
              <X size={18} strokeWidth={2.5} />
            </button>
          </div>

          {renderShareStrip('is-mobile')}

          <div className="kst_pd_media_caption">
            {product.badge && (
              <span className="kst_pd_hero_badge">{product.badge}</span>
            )}
            <h2 className="kst_pd_hero_title">{product.title}</h2>
            {raw.description && (
              <p className="kst_pd_hero_desc">{raw.description}</p>
            )}
          </div>
        </div>

        {/* RIGHT: Price, Live MongoDB Options & Sticky Footer */}
        <div className="kst_pd_content_col">
          <header className="kst_pd_top_bar">
            <div className="kst_pd_price_head">
              <strong className="kst_pd_price_main">
                Rs. {unitItemPrice.toLocaleString()}
              </strong>
              {product.originalPrice && (
                <span className="kst_pd_price_orig">{product.originalPrice}</span>
              )}
            </div>

            <div className="kst_pd_top_actions">
              <button
                type="button"
                className="kst_pd_circle_btn"
                onClick={handleShare}
                aria-label="Share dish link"
                title={copied ? 'Link copied!' : 'Share'}
              >
                {copied ? <Check size={17} /> : <Share2 size={17} />}
              </button>
              <button
                type="button"
                className="kst_pd_circle_btn is-dark"
                onClick={onClose}
                aria-label="Close dish options"
              >
                <X size={18} strokeWidth={2.5} />
              </button>
              {renderShareStrip('is-desktop')}
            </div>
          </header>

          <div className="kst_pd_scroll_body">
            {/* Deal Included Items */}
            {itemType === 'deal' && Array.isArray(raw.includedItems) && raw.includedItems.length > 0 && (
              <section className="kst_pd_section">
                <div className="kst_pd_combo_box">
                  <div className="kst_pd_combo_head">
                    <Sparkles size={15} />
                    <strong>What&apos;s Included</strong>
                    <span>{raw.includedItems.length} items</span>
                  </div>
                  <div className="kst_pd_combo_pills">
                    {raw.includedItems.map((inc, idx) => (
                      <span key={inc._id || idx} className="kst_pd_combo_pill">
                        <b>{inc.qty}</b> {inc.name}
                      </span>
                    ))}
                  </div>
                  {raw.optionalChoices && (
                    <p className="kst_pd_deal_choices">{raw.optionalChoices}</p>
                  )}
                </div>
              </section>
            )}

            {/* Dynamic Variants (Portion for Products / Size for Drinks) */}
            {availableVariants.length > 0 && (
              <section className="kst_pd_section">
                <div className="kst_pd_sec_head">
                  <h3>
                    {itemType === 'drink' ? 'CHOOSE A SIZE' : 'CHOOSE AN OPTION'}
                  </h3>
                  <span className="kst_pd_pill_req">Required</span>
                </div>
                <div className="kst_pd_option_grid">
                  {availableVariants.map((v) => {
                    const label = itemType === 'drink' ? v.size : v.name;
                    const active = (activeVariant?._id || '') === v._id;
                    return (
                      <button
                        key={v._id}
                        type="button"
                        className={`kst_pd_opt_card ${active ? 'is-selected' : ''}`}
                        onClick={() => setSelectedVariantId(v._id)}
                      >
                        <span className="kst_pd_radio" aria-hidden="true" />
                        <div className="kst_pd_opt_text">
                          <strong>{label}</strong>
                          {v.portion && itemType !== 'drink' && (
                            <small>{v.portion}</small>
                          )}
                          <span>Rs. {Number(v.price).toLocaleString()}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Dynamic Spice Options (Only shown if product has spiceOptions) */}
            {spiceOptions.length > 0 && (
              <section className="kst_pd_section">
                <div className="kst_pd_sec_head">
                  <h3>SPICE PREFERENCE</h3>
                  <span className="kst_pd_pill_opt">Choose 1</span>
                </div>
                <div className="kst_pd_spice_row">
                  {spiceOptions.map((spice) => {
                    const active = selectedSpice === spice;
                    return (
                      <button
                        key={spice}
                        type="button"
                        className={`kst_pd_spice_chip ${active ? 'is-selected' : ''}`}
                        onClick={() => setSelectedSpice(spice)}
                      >
                        <Flame size={14} />
                        <span>{spice}</span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Dynamic Extras (Only shown if product has available extras) */}
            {availableExtras.length > 0 && (
              <section className="kst_pd_section">
                <div className="kst_pd_sec_head">
                  <h3>ADD-ONS &amp; EXTRAS</h3>
                  <span className="kst_pd_pill_opt">Optional</span>
                </div>
                <div className="kst_pd_option_grid">
                  {availableExtras.map((extra) => {
                    const checked = selectedExtras.includes(extra.name);
                    return (
                      <button
                        key={extra._id || extra.name}
                        type="button"
                        className={`kst_pd_opt_card ${checked ? 'is-selected' : ''}`}
                        onClick={() => toggleExtra(extra.name)}
                      >
                        <span className="kst_pd_checkbox" aria-hidden="true">
                          {checked && <Check size={12} strokeWidth={3} />}
                        </span>
                        <div className="kst_pd_opt_text">
                          <strong>{extra.name}</strong>
                          <span>+Rs. {Number(extra.price).toLocaleString()}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Dynamic Suggested Drinks (Only shown if product has suggestedDrinks) */}
            {suggestedDrinks.length > 0 && (
              <section className="kst_pd_section">
                <div className="kst_pd_sec_head">
                  <h3>PAIR WITH A DRINK</h3>
                  <span className="kst_pd_pill_opt">Popular</span>
                </div>
                <div className="kst_pd_option_grid">
                  {suggestedDrinks.map((drink) => {
                    const checked = selectedDrinkIds.includes(drink._id);
                    const firstVar =
                      drink.variants?.find((v) => v.isAvailable !== false) ||
                      drink.variants?.[0];
                    const dPrice = Number(
                      firstVar?.price ?? drink.startingPrice ?? 0
                    );
                    const drinkImg =
                      drink.image?.url || '/images/dish-pulao.jpg';
                    return (
                      <button
                        key={drink._id}
                        type="button"
                        className={`kst_pd_opt_card is-drink ${
                          checked ? 'is-selected' : ''
                        }`}
                        onClick={() => toggleDrink(drink._id)}
                      >
                        <img
                          src={drinkImg}
                          alt={drink.name}
                          className="kst_pd_drink_thumb"
                          loading="lazy"
                        />
                        <div className="kst_pd_opt_text">
                          <strong>{drink.name}</strong>
                          <span>+Rs. {dPrice.toLocaleString()}</span>
                        </div>
                        <span className="kst_pd_checkbox" aria-hidden="true">
                          {checked && <Check size={12} strokeWidth={3} />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Special Instructions */}
            <section className="kst_pd_section">
              <div className="kst_pd_sec_head">
                <h3>Special Instructions</h3>
              </div>
              <div className="kst_pd_note_wrap">
                <textarea
                  rows={2}
                  maxLength={300}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Please enter any special cooking instructions..."
                  className="kst_pd_textarea"
                />
                <span className="kst_pd_char_count">{note.length}/300</span>
              </div>
            </section>
          </div>

          {/* Sticky Footer */}
          <footer className="kst_pd_footer">
            <div className="kst_pd_qty_bar">
              <button
                type="button"
                className="kst_pd_qty_action is-soft"
                onClick={() => (qty > 1 ? setQty((q) => q - 1) : onClose())}
                aria-label={qty > 1 ? 'Decrease quantity' : 'Cancel item'}
              >
                {qty > 1 ? <Minus size={16} strokeWidth={2.5} /> : <Trash2 size={16} />}
              </button>
              <span className="kst_pd_qty_num">{qty}</span>
              <button
                type="button"
                className="kst_pd_qty_action is-solid"
                onClick={() => setQty((q) => Math.min(25, q + 1))}
                aria-label="Increase quantity"
              >
                <Plus size={16} strokeWidth={2.6} />
              </button>
            </div>

            <button type="button" className="kst_pd_add_cta" onClick={handleAdd}>
              <span>Rs. {grandTotal.toLocaleString()}</span>
              <span className="kst_pd_cta_div">|</span>
              <span className="kst_pd_cta_label">
                Add to Cart <ArrowRight size={16} />
              </span>
            </button>
          </footer>
        </div>
      </div>
    </div>
  );
}
