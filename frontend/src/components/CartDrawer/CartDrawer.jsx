import { useEffect, useMemo, useRef, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Plus,
  Minus,
  Trash2,
  X,
  ArrowRight,
  Flame,
  ChevronLeft,
  ChevronRight,
  Receipt,
  Truck,
  XCircle,
} from 'lucide-react';
import {
  openCartDrawer,
  closeCartDrawer,
  addToCart,
  changeCartQty,
  removeCartItem,
} from '../../redux/cartSlice';
import './CartDrawer.css';

export default function CartDrawer({ trayRef, trayPulse, flyers = [] }) {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const upsellRef = useRef(null);
  const [closedAlert, setClosedAlert] = useState(false);

  const { items: cart, drawerOpen: isCartOpen } = useSelector(
    (state) => state.cart
  );
  const { orderType, deliveryFee } = useSelector((state) => state.fulfillment);
  const settings = useSelector((state) => state.settings?.data);
  const drinks = useSelector((state) => state.menu?.drinks || []);
  const products = useSelector((state) => state.menu?.products || []);

  const cartCount = useMemo(
    () => cart.reduce((s, i) => s + i.qty, 0),
    [cart]
  );
  const cartSubtotal = useMemo(
    () => cart.reduce((s, i) => s + i.priceValue * i.qty, 0),
    [cart]
  );

  const effectiveDeliveryFee =
    orderType === 'delivery' ? Number(deliveryFee || 0) : 0;
  const grandTotal = cartSubtotal + effectiveDeliveryFee;

  // Build "Popular with your order" upsells from live drinks & quick sides
  const upsellItems = useMemo(() => {
    const list = [];
    drinks.forEach((d) => {
      if (d.isAvailable === false) return;
      const v =
        d.variants?.find((x) => x.isAvailable !== false) || d.variants?.[0];
      list.push({
        id: d._id,
        itemType: 'drink',
        itemId: d._id,
        variantId: v?._id,
        variantName: v?.size || 'Regular',
        title: d.name,
        image: d.image?.url || '/images/dish-pulao.jpg',
        priceValue: Number(v?.price ?? d.startingPrice ?? 0),
      });
    });
    products
      .filter((p) => p.isAvailable && !p.isPopular)
      .slice(0, 3)
      .forEach((p) => {
        const v =
          p.variants?.find((x) => x.isAvailable !== false) || p.variants?.[0];
        list.push({
          id: p._id,
          itemType: 'product',
          itemId: p._id,
          variantId: v?._id,
          variantName: v?.name || 'Regular',
          title: p.name,
          image: p.image?.url || '/images/dish-karahi.jpg',
          priceValue: Number(v?.price ?? p.startingPrice ?? 0),
        });
      });
    return list.slice(0, 8);
  }, [drinks, products]);

  useEffect(() => {
    if (!isCartOpen) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [isCartOpen]);

  useEffect(() => {
    if (!isCartOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') dispatch(closeCartDrawer());
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isCartOpen, dispatch]);

  const scrollUpsell = (dir) => {
    const el = upsellRef.current;
    if (!el) return;
    el.scrollBy({ left: dir === 'left' ? -180 : 180, behavior: 'smooth' });
  };

  const handleCheckout = () => {
    if (settings && settings.isAcceptingOrders === false) {
      setClosedAlert(true);
      setTimeout(() => setClosedAlert(false), 3500);
      return;
    }
    dispatch(closeCartDrawer());
    navigate('/checkout');
  };

  return (
    <>
      {cartCount > 0 && (
        <button
          type="button"
          ref={trayRef}
          className={`nandos_tray ${trayPulse ? 'pulse' : ''}`}
          onClick={() => dispatch(openCartDrawer())}
          aria-label={`View cart, ${cartCount} items, subtotal Rs. ${cartSubtotal}`}
        >
          <span className="nandos_tray_count">{cartCount}</span>
          <span className="nandos_tray_label">View Cart</span>
          <span className="nandos_tray_total">
            Rs. {cartSubtotal.toLocaleString()}{' '}
            <ArrowRight size={15} strokeWidth={2.5} />
          </span>
        </button>
      )}

      {flyers.map((f) => (
        <img
          key={f.id}
          src={f.image}
          alt=""
          className="nandos_flyer"
          style={{
            left: f.startX,
            top: f.startY,
            '--end-x': `${f.endX - f.startX}px`,
            '--end-y': `${f.endY - f.startY}px`,
          }}
        />
      ))}

      {isCartOpen && (
        <div
          className="nandos_cart_backdrop"
          onClick={() => dispatch(closeCartDrawer())}
        >
          <aside
            className="nandos_cart_drawer"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
            aria-label="Your Cart"
          >
            {/* Red Header Bar */}
            <header className="nandos_cart_head">
              <h3>
                <ShoppingBag size={19} strokeWidth={2.3} />
                <span>Your Cart</span>
              </h3>
              <button
                type="button"
                className="nandos_cart_close"
                onClick={() => dispatch(closeCartDrawer())}
                aria-label="Close cart"
              >
                <X size={18} strokeWidth={2.5} />
              </button>
            </header>

            {/* Closed Store Alert Toast */}
            {closedAlert && (
              <div className="nandos_closed_toast" role="alert">
                <XCircle size={19} />
                <span>
                  {settings?.closedMessage ||
                    'Sorry, we are closed right now. Please check back during open hours.'}
                </span>
              </div>
            )}

            <div className="nandos_cart_body">
              {cart.length === 0 ? (
                <div className="nandos_cart_empty">
                  <ShoppingBag size={44} strokeWidth={1.4} />
                  <p>Your cart is empty</p>
                  <span>Add some delicious Shinwari items to get started.</span>
                </div>
              ) : (
                <>
                  {/* Item Cards */}
                  <div className="nandos_cart_cards">
                    {cart.map((item) => {
                      const baseTitle = item.title.split(' (')[0];
                      return (
                        <div key={item.id} className="nandos_cart_card">
                          <img src={item.image} alt={baseTitle} />
                          <div className="nandos_cart_meta">
                            <h4>{baseTitle}</h4>
                            <div className="nandos_cart_tags">
                              {item.variantName && (
                                <span className="nandos_cart_chip">
                                  {item.variantName}
                                </span>
                              )}
                              {item.spiceLevel && (
                                <span className="nandos_cart_chip">
                                  {item.spiceLevel}
                                </span>
                              )}
                              {Array.isArray(item.extras) &&
                                item.extras.map((ex) => (
                                  <span key={ex} className="nandos_cart_chip">
                                    +{ex}
                                  </span>
                                ))}
                            </div>
                            <strong className="nandos_cart_item_price">
                              Rs. {(item.priceValue * item.qty).toLocaleString()}
                            </strong>
                          </div>

                          <div className="nandos_cart_stepper">
                            <button
                              type="button"
                              onClick={() =>
                                item.qty === 1
                                  ? dispatch(removeCartItem(item.id))
                                  : dispatch(
                                      changeCartQty({ id: item.id, delta: -1 })
                                    )
                              }
                              aria-label={
                                item.qty === 1
                                  ? 'Remove item'
                                  : 'Decrease quantity'
                              }
                            >
                              {item.qty === 1 ? (
                                <Trash2 size={14} />
                              ) : (
                                <Minus size={14} />
                              )}
                            </button>
                            <span>{item.qty}</span>
                            <button
                              type="button"
                              onClick={() =>
                                dispatch(changeCartQty({ id: item.id, delta: 1 }))
                              }
                              aria-label="Increase quantity"
                            >
                              <Plus size={14} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* + Add more items dashed button */}
                  <button
                    type="button"
                    className="nandos_add_more_btn"
                    onClick={() => dispatch(closeCartDrawer())}
                  >
                    <Plus size={15} strokeWidth={2.5} /> Add more items
                  </button>

                  {/* Popular with your order upsell strip */}
                  {upsellItems.length > 0 && (
                    <section className="nandos_upsell_sec">
                      <div className="nandos_upsell_head">
                        <div className="nandos_upsell_title">
                          <Flame size={16} fill="#ff7a00" color="#e31837" />
                          <strong>Popular with your order</strong>
                        </div>
                        <div className="nandos_upsell_nav">
                          <button
                            type="button"
                            onClick={() => scrollUpsell('left')}
                            aria-label="Scroll upsells left"
                          >
                            <ChevronLeft size={14} />
                          </button>
                          <button
                            type="button"
                            onClick={() => scrollUpsell('right')}
                            aria-label="Scroll upsells right"
                          >
                            <ChevronRight size={14} />
                          </button>
                        </div>
                      </div>

                      <div className="nandos_upsell_track" ref={upsellRef}>
                        {upsellItems.map((up) => (
                          <div key={up.id} className="nandos_upsell_card">
                            <div className="nandos_upsell_img_wrap">
                              <img src={up.image} alt={up.title} />
                              <button
                                type="button"
                                className="nandos_upsell_add"
                                onClick={() =>
                                  dispatch(
                                    addToCart({
                                      itemType: up.itemType,
                                      itemId: up.itemId,
                                      variantId: up.variantId,
                                      variantName: up.variantName,
                                      spiceLevel: '',
                                      extras: [],
                                      title: up.title,
                                      image: up.image,
                                      priceValue: up.priceValue,
                                      qty: 1,
                                    })
                                  )
                                }
                                aria-label={`Add ${up.title}`}
                              >
                                <Plus size={14} strokeWidth={3} />
                              </button>
                            </div>
                            <strong className="nandos_upsell_price">
                              Rs. {up.priceValue.toLocaleString()}
                            </strong>
                            <span className="nandos_upsell_name">
                              {up.title}
                            </span>
                          </div>
                        ))}
                      </div>
                    </section>
                  )}

                  {/* Summary Card */}
                  <div className="nandos_cart_summary_card">
                    <div className="nandos_sum_row">
                      <span>
                        <Receipt size={14} /> Total
                      </span>
                      <strong>Rs. {cartSubtotal.toLocaleString()}</strong>
                    </div>
                    <div className="nandos_sum_row">
                      <span>
                        <Truck size={14} /> Delivery Fee
                      </span>
                      <strong>
                        {effectiveDeliveryFee === 0
                          ? 'Free'
                          : `Rs. ${effectiveDeliveryFee.toLocaleString()}`}
                      </strong>
                    </div>
                    <div className="nandos_sum_grand">
                      <span>Grand Total</span>
                      <strong>Rs. {grandTotal.toLocaleString()}</strong>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Sticky Bottom Red Checkout Bar */}
            {cart.length > 0 && (
              <footer className="nandos_cart_foot">
                <button
                  type="button"
                  className="nandos_cart_checkout_pill"
                  onClick={handleCheckout}
                >
                  <div className="nandos_chk_left">
                    <small>Grand Total</small>
                    <strong>Rs. {grandTotal.toLocaleString()}</strong>
                  </div>
                  <span className="nandos_chk_right">
                    checkout <ArrowRight size={16} strokeWidth={2.5} />
                  </span>
                </button>
                <p className="nandos_cart_eta_note">
                  {orderType === 'takeaway'
                    ? 'Ready for Self Pick-Up in approximately 20 minutes'
                    : orderType === 'dine_in'
                      ? 'Served fresh to your table in approximately 25 minutes'
                      : 'Your order will be delivered in approximately 35 – 45 minutes'}
                </p>
              </footer>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
