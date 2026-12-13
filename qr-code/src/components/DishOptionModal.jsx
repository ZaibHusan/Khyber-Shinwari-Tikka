import { useState } from 'react';
import { Minus, Plus, X } from 'lucide-react';

export default function DishOptionModal({ item, onClose, onAdd }) {
  const [variantId, setVariantId] = useState(() => item?.variants?.[0]?._id || '');
  const [spiceLevel, setSpiceLevel] = useState(() => item?.spiceLevels?.[0] || '');
  const [selectedExtras, setSelectedExtras] = useState([]);
  const [qty, setQty] = useState(1);

  if (!item) return null;

  const activeVariant =
    item.variants?.find((v) => v._id === variantId) || item.variants?.[0] || null;
  const basePrice = Number(activeVariant?.price ?? item.price ?? 0);
  const extrasTotal = selectedExtras.reduce((s, ex) => s + Number(ex.price || 0), 0);
  const unitPrice = basePrice + extrasTotal;

  const toggleExtra = (ex) => {
    setSelectedExtras((prev) =>
      prev.some((p) => p.name === ex.name)
        ? prev.filter((p) => p.name !== ex.name)
        : [...prev, ex]
    );
  };

  return (
    <div className="qr-backdrop" onClick={onClose}>
      <div
        className="qr-modal-sheet"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={item.title}
      >
        <div className="qr-sheet-head">
          <div>
            <h3>{item.title}</h3>
            <small>{item.categoryName}</small>
          </div>
          <button type="button" className="qr-close-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <div className="qr-sheet-body">
          {item.image && (
            <img src={item.image} alt={item.title} className="qr-modal-dish-img" />
          )}

          {item.description && (
            <p className="qr-modal-dish-desc">{item.description}</p>
          )}

          {item.variants?.length > 0 && (
            <div className="qr-opt-group">
              <label>Choose Portion / Size</label>
              <div className="qr-opt-grid">
                {item.variants.map((v) => (
                  <button
                    key={v._id || v.name}
                    type="button"
                    className={`qr-opt-pill ${activeVariant?._id === v._id ? 'active' : ''}`}
                    onClick={() => setVariantId(v._id)}
                  >
                    <span>{v.name}</span>
                    <strong>Rs. {Number(v.price || 0).toLocaleString()}</strong>
                  </button>
                ))}
              </div>
            </div>
          )}

          {item.spiceLevels?.length > 0 && (
            <div className="qr-opt-group">
              <label>Spice Level</label>
              <div className="qr-chip-row">
                {item.spiceLevels.map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    className={`qr-chip-btn ${spiceLevel === sp ? 'active' : ''}`}
                    onClick={() => setSpiceLevel(sp)}
                  >
                    {sp}
                  </button>
                ))}
              </div>
            </div>
          )}

          {item.extras?.length > 0 && (
            <div className="qr-opt-group">
              <label>Add-ons / Extras</label>
              <div className="qr-chip-row">
                {item.extras.map((ex) => {
                  const picked = selectedExtras.some((p) => p.name === ex.name);
                  return (
                    <button
                      key={ex.name}
                      type="button"
                      className={`qr-chip-btn ${picked ? 'active' : ''}`}
                      onClick={() => toggleExtra(ex)}
                    >
                      {ex.name} (+Rs. {ex.price})
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="qr-qty-row">
            <span>Quantity</span>
            <div className="qr-stepper">
              <button type="button" onClick={() => setQty((q) => Math.max(1, q - 1))}>
                <Minus size={14} />
              </button>
              <span>{qty}</span>
              <button type="button" onClick={() => setQty((q) => Math.min(50, q + 1))}>
                <Plus size={14} />
              </button>
            </div>
          </div>
        </div>

        <div className="qr-sheet-foot">
          <button
            type="button"
            className="qr-primary-btn"
            onClick={() => {
              onAdd({
                itemType: item.itemType,
                itemId: item.itemId,
                variantId: activeVariant?._id || '',
                variantName: activeVariant?.name || '',
                spiceLevel,
                extras: selectedExtras.map((e) => e.name),
                title: item.title,
                image: item.image || '',
                unitPrice,
                qty,
              });
              onClose();
            }}
          >
            Add to Cart · {qty} item(s)
          </button>
        </div>
      </div>
    </div>
  );
}
