import { useMemo, useState } from 'react';
import { Flame, Plus, Search } from 'lucide-react';

export default function MenuBrowser({ menuData, catalogItems, onSelectDish }) {
  const [activeCat, setActiveCat] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return catalogItems.filter((item) => {
      if (activeCat !== 'all' && String(item.categoryId) !== String(activeCat)) {
        return false;
      }
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.categoryName.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [catalogItems, activeCat, searchQuery]);

  return (
    <section className="qr-menu-wrap">
      {/* Search Bar */}
      <div className="qr-search-bar">
        <Search size={16} />
        <input
          type="search"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search Karahi, Tikka, Rosh, Deals or Drinks..."
        />
      </div>

      {/* Category Pills */}
      <div className="qr-cats-row">
        <button
          type="button"
          className={`qr-cat-pill ${activeCat === 'all' ? 'active' : ''}`}
          onClick={() => setActiveCat('all')}
        >
          All Menu
        </button>
        {(menuData.categories || []).map((cat) => (
          <button
            key={cat._id}
            type="button"
            className={`qr-cat-pill ${activeCat === cat._id ? 'active' : ''}`}
            onClick={() => setActiveCat(cat._id)}
          >
            {cat.name}
          </button>
        ))}
        {(menuData.deals || []).length > 0 && (
          <button
            type="button"
            className={`qr-cat-pill ${activeCat === 'deals' ? 'active' : ''}`}
            onClick={() => setActiveCat('deals')}
          >
            Deals
          </button>
        )}
        {(menuData.drinks || []).length > 0 && (
          <button
            type="button"
            className={`qr-cat-pill ${activeCat === 'drinks' ? 'active' : ''}`}
            onClick={() => setActiveCat('drinks')}
          >
            Drinks
          </button>
        )}
      </div>

      {/* Section Title */}
      <div className="qr-sec-heading">
        <Flame size={17} color="#C83D2D" />
        <div>
          <h2>Our Fresh Menu</h2>
          <small>Tap any dish to choose size, spice &amp; add to your table</small>
        </div>
      </div>

      {/* Dish Cards Grid */}
      {filteredItems.length === 0 ? (
        <div className="qr-empty-card">No dishes match your search.</div>
      ) : (
        <div className="qr-menu-grid">
          {filteredItems.map((item) => (
            <article
              key={item.key}
              className="qr-dish-card"
              onClick={() => onSelectDish(item)}
            >
              <div className="qr-dish-media">
                {item.image ? (
                  <img src={item.image} alt={item.title} loading="lazy" />
                ) : (
                  <div className="qr-dish-placeholder">KST</div>
                )}
                {item.isPopular && <span className="qr-popular-tag">Popular</span>}
              </div>

              <div className="qr-dish-body">
                <strong>{item.title}</strong>
                <small>{item.categoryName}</small>
                <div className="qr-dish-foot">
                  <span className="qr-dish-price">
                    Rs. {Number(item.price || 0).toLocaleString()}
                  </span>
                  <button
                    type="button"
                    className="qr-dish-add-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectDish(item);
                    }}
                  >
                    <Plus size={14} /> Add
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
