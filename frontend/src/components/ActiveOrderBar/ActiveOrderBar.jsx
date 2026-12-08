import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bike, ChevronRight, X } from 'lucide-react';
import { trackOrderApi } from '../../api/orderApi';
import './ActiveOrderBar.css';

const STATUS_LABELS = {
  pending: 'Order Placed · Waiting for Kitchen',
  confirmed: 'Confirmed by Kitchen',
  preparing: 'Preparing on Charcoal',
  out_for_delivery: 'Out for Delivery',
};

export default function ActiveOrderBar() {
  const [dismissed, setDismissed] = useState(false);
  const [activeOrder, setActiveOrder] = useState(null);

  useEffect(() => {
    let savedCode;
    try {
      savedCode = localStorage.getItem('kst_last_order_code') || '';
    } catch {
      return;
    }
    if (!savedCode) return;

    trackOrderApi(savedCode)
      .then((res) => {
        const order = res.data?.data;
        if (order && order.status !== 'delivered' && order.status !== 'cancelled') {
          setActiveOrder(order);
        }
      })
      .catch(() => {});
  }, []);

  if (dismissed || !activeOrder) return null;

  return (
    <div className="kst_active_bar_wrap" role="region" aria-label="Live active order status">
      <div className="kst_active_bar">
        <Link
          to="/profile"
          state={{ highlightOrderCode: activeOrder.orderCode }}
          className="kst_active_bar_main"
        >
          <span className="kst_active_pulse" aria-hidden="true" />
          <span className="kst_active_bike" aria-hidden="true">
            <Bike size={13} />
          </span>
          <span className="kst_active_text">
            <strong>Order #{activeOrder.orderCode}</strong>
            <span>{STATUS_LABELS[activeOrder.status] || activeOrder.status}</span>
          </span>
          <span className="kst_active_cta">
            Track Live <ChevronRight size={15} />
          </span>
        </Link>

        <button
          type="button"
          className="kst_active_close"
          onClick={() => setDismissed(true)}
          aria-label="Dismiss active order banner"
        >
          <X size={15} />
        </button>
      </div>
    </div>
  );
}
