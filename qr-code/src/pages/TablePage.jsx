import { useState } from 'react';
import { useParams } from 'react-router-dom';
import {
  CheckCircle2,
  RefreshCw,
  ShoppingBag,
  X,
} from 'lucide-react';
import { useTableSession } from '../hooks/useTableSession';
import TableNavbar from '../components/TableNavbar';
import MenuBrowser from '../components/MenuBrowser';
import TableBillView from '../components/TableBillView';
import DishOptionModal from '../components/DishOptionModal';
import CartSheet from '../components/CartSheet';
import PaymentDetailsModal from '../components/PaymentDetailsModal';
import TablesDirectory from '../components/TablesDirectory';
import './TablePage.css';

export default function TablePage() {
  const { tableId: routeTableId } = useParams();
  const {
    tableId,
    tableState,
    menuData,
    catalogItems,
    loading,
    refreshing,
    errorMsg,
    socketLive,
    visitClosedNotice,
    setVisitClosedNotice,
    toast,
    showToast,
    loadTableState,
    cart,
    tableCode,
    setTableCode,
    hasSavedCode,
    submitting,
    submitError,
    setSubmitError,
    addDishToCart,
    changeQty,
    sendCartToStaff,
  } = useTableSession(routeTableId || '');

  const [activeView, setActiveView] = useState('menu'); // 'menu' | 'table'
  const [optionTarget, setOptionTarget] = useState(null);
  const [showCartSheet, setShowCartSheet] = useState(false);
  const [showPayModal, setShowPayModal] = useState(false);

  if (!tableId) {
    return <TablesDirectory />;
  }

  if (loading) {
    return (
      <div className="qr-center-screen">
        <RefreshCw size={28} className="qr-spin" color="#C83D2D" />
        <p>Loading your table menu...</p>
      </div>
    );
  }

  if (errorMsg && !tableState) {
    return (
      <div className="qr-center-screen">
        <h2>Table Not Found</h2>
        <p>{errorMsg}</p>
        <button
          type="button"
          className="qr-primary-btn"
          style={{ maxWidth: 220 }}
          onClick={() => loadTableState(false)}
        >
          Try Again
        </button>
      </div>
    );
  }

  const { table, activeOrder, pendingRequests = [], store } = tableState || {};
  const cartQty = cart.reduce((s, r) => s + r.qty, 0);
  const hasTableActivity = Boolean(activeOrder || pendingRequests.length > 0);

  return (
    <div className="qr-page-shell">
      {toast && <div className="qr-toast">{toast}</div>}

      <TableNavbar
        tableName={table?.name}
        activeView={activeView}
        onChangeView={setActiveView}
        hasTableActivity={hasTableActivity}
        socketLive={socketLive}
        refreshing={refreshing}
        onRefresh={() => loadTableState(false)}
        mainWebsiteUrl={store?.mainWebsiteUrl}
      />

      <main className="qr-main">
        {visitClosedNotice && (
          <div className="qr-notice-banner">
            <CheckCircle2 size={16} />
            <span>Previous table visit ended. Ready for a fresh order!</span>
            <button type="button" onClick={() => setVisitClosedNotice(false)}>
              <X size={14} />
            </button>
          </div>
        )}

        {store?.isAcceptingOrders === false && (
          <div className="qr-closed-banner">
            <strong>Restaurant Ordering Paused</strong>
            <span>{store.closedMessage || 'We are currently closed.'}</span>
          </div>
        )}

        {activeView === 'menu' ? (
          <MenuBrowser
            menuData={menuData}
            catalogItems={catalogItems}
            onSelectDish={setOptionTarget}
          />
        ) : (
          <TableBillView
            table={table}
            activeOrder={activeOrder}
            pendingRequests={pendingRequests}
            catalogItems={catalogItems}
            onBackToMenu={() => setActiveView('menu')}
            onOpenPayment={() => setShowPayModal(true)}
          />
        )}
      </main>

      {/* Full-Width Bottom Floating Cart Button */}
      <div className="qr-bottom-dock">
        <button
          type="button"
          className={`qr-dock-cart-btn ${cartQty > 0 ? 'has-items' : ''}`}
          onClick={() => {
            setSubmitError('');
            setShowCartSheet(true);
          }}
        >
          <span className="qr-dock-count">{cartQty}</span>
          <span className="qr-dock-label">
            {cartQty > 0 ? `View Cart (${cartQty}) & Send Order` : 'Open Table Cart'}
          </span>
          <ShoppingBag size={17} />
        </button>
      </div>

      {/* Dish Detail & Options Modal */}
      <DishOptionModal
        key={optionTarget?.key || 'none'}
        item={optionTarget}
        onClose={() => setOptionTarget(null)}
        onAdd={addDishToCart}
      />

      {/* Cart & 4-Digit Code Modal */}
      <CartSheet
        open={showCartSheet}
        tableName={table?.name}
        cart={cart}
        tableCode={tableCode}
        onChangeCode={setTableCode}
        hasSavedCode={hasSavedCode}
        submitting={submitting}
        submitError={submitError}
        onClearError={() => setSubmitError('')}
        onChangeQty={changeQty}
        onSubmit={(codeOverride) =>
          sendCartToStaff(() => {
            setShowCartSheet(false);
            setActiveView('table');
          }, codeOverride)
        }
        onClose={() => setShowCartSheet(false)}
      />

      {/* Pay Bill Modal (Cash / Card / Online + QR Download + Optional Proof) */}
      {showPayModal && activeOrder && (
        <PaymentDetailsModal
          tableId={tableId}
          activeOrder={activeOrder}
          paymentAccounts={tableState?.store?.paymentAccounts || []}
          tableCode={tableCode}
          hasSavedCode={hasSavedCode}
          onChangeCode={setTableCode}
          onClose={() => setShowPayModal(false)}
          onCopied={(msg) => showToast(msg)}
          onSubmitted={() => {
            setShowPayModal(false);
            showToast('Payment choice sent to staff!');
            loadTableState(true);
          }}
        />
      )}
    </div>
  );
}
