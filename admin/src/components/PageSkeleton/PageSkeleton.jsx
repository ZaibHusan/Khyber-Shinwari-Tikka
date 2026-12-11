import './PageSkeleton.css';

export default function PageSkeleton({ variant = 'cards', count = 6 }) {
  const items = Array.from({ length: count }, (_, idx) => idx);

  if (variant === 'orders') {
    return (
      <div className="pskel-orders-grid" aria-label="Loading orders">
        {items.map((i) => (
          <div key={i} className="pskel-card pskel-order-card">
            <div className="pskel-row-between">
              <div className="pskel-line w-35 h-md" />
              <div className="pskel-pill w-22" />
            </div>
            <div className="pskel-line w-55" />
            <div className="pskel-box-soft">
              <div className="pskel-line w-60" />
              <div className="pskel-line w-85" />
            </div>
            <div className="pskel-row-between">
              <div className="pskel-line w-45" />
              <div className="pskel-line w-25 h-md" />
            </div>
            <div className="pskel-line w-full h-btn" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'table') {
    return (
      <div className="pskel-table-card" aria-label="Loading list">
        {items.map((i) => (
          <div key={i} className="pskel-table-row">
            <div className="pskel-thumb" />
            <div className="pskel-table-info">
              <div className="pskel-line w-40 h-md" />
              <div className="pskel-line w-65" />
            </div>
            <div className="pskel-pill w-20" />
            <div className="pskel-pill w-15" />
          </div>
        ))}
      </div>
    );
  }

  if (variant === 'settings') {
    return (
      <div className="pskel-settings-card" aria-label="Loading settings">
        <div className="pskel-line w-35 h-md" />
        <div className="pskel-line w-60" />
        <div className="pskel-box-soft">
          <div className="pskel-line w-full h-btn" />
        </div>
        <div className="pskel-box-soft">
          <div className="pskel-line w-full h-btn" />
        </div>
        <div className="pskel-line w-40 h-btn" />
      </div>
    );
  }

  // Default: 'cards' (Categories, Deals)
  return (
    <div className="pskel-cards-grid" aria-label="Loading items">
      {items.map((i) => (
        <div key={i} className="pskel-card">
          <div className="pskel-img" />
          <div className="pskel-line w-65 h-md" />
          <div className="pskel-line w-45" />
          <div className="pskel-row-between">
            <div className="pskel-pill w-30" />
            <div className="pskel-pill w-30" />
          </div>
        </div>
      ))}
    </div>
  );
}
