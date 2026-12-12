import { createSlice } from '@reduxjs/toolkit';

const initialState = {
  items: [],
  statusCounts: {},
  loading: false,
  updatingId: null,
  error: null,
  hasFetched: false,
};

const orderSlice = createSlice({
  name: 'order',
  initialState,
  reducers: {
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setUpdatingId: (state, action) => {
      state.updatingId = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
    },
    setOrdersData: (state, action) => {
      state.items = action.payload?.orders || [];
      state.statusCounts = action.payload?.statusCounts || {};
      state.hasFetched = true;
      state.loading = false;
      state.error = null;
    },
    addOrderToStore: (state, action) => {
      const created = action.payload;
      if (!created?._id) return;
      // Open local/table orders stay inside Local Orders until settled (delivered/cancelled)
      if (
        created.orderChannel === 'local' &&
        created.status !== 'delivered' &&
        created.status !== 'cancelled'
      ) {
        return;
      }
      const alreadyExists = state.items.some((o) => o._id === created._id);
      state.items = [created, ...state.items.filter((o) => o._id !== created._id)];
      if (!alreadyExists && created.status) {
        state.statusCounts[created.status] = (state.statusCounts[created.status] || 0) + 1;
      }
    },
    updateOrderInStore: (state, action) => {
      const updated = action.payload;
      const idx = state.items.findIndex((o) => o._id === updated._id);
      if (idx !== -1) {
        const oldStatus = state.items[idx].status;
        const newStatus = updated.status;

        // Keep statusCounts accurate immediately without waiting for re-fetch
        if (oldStatus !== newStatus) {
          state.statusCounts[oldStatus] = Math.max(
            0,
            (state.statusCounts[oldStatus] || 1) - 1
          );
          state.statusCounts[newStatus] = (state.statusCounts[newStatus] || 0) + 1;
        }

        state.items[idx] = {
          ...state.items[idx],
          ...updated,
        };
      } else if (
        updated?._id &&
        updated.orderChannel === 'local' &&
        (updated.status === 'delivered' || updated.status === 'cancelled')
      ) {
        state.items = [updated, ...state.items];
        state.statusCounts[updated.status] = (state.statusCounts[updated.status] || 0) + 1;
      }
    },
    removeOrderFromStore: (state, action) => {
      const targetId = action.payload;
      if (!targetId) return;
      const existing = state.items.find((o) => o._id === targetId);
      if (existing?.status) {
        state.statusCounts[existing.status] = Math.max(
          0,
          (state.statusCounts[existing.status] || 1) - 1
        );
      }
      state.items = state.items.filter((o) => o._id !== targetId);
    },
    setCustomerBlockInStore: (state, action) => {
      const { phone, isBlocked } = action.payload;
      state.items = state.items.map((o) =>
        o.customer?.phone === phone ? { ...o, isCustomerBlocked: isBlocked } : o
      );
    },
  },
});

export const {
  setLoading,
  setUpdatingId,
  setError,
  setOrdersData,
  addOrderToStore,
  updateOrderInStore,
  removeOrderFromStore,
  setCustomerBlockInStore,
} = orderSlice.actions;

export default orderSlice.reducer;
