import { useEffect, useState } from "react";
import { Outlet } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import Sidebar from "../../components/sidebar/Sidebar";
import Toast from "../../components/Toast/Toast";
import { getAdminOrdersApi } from "../../api/orderApi";
import {
  setOrdersData,
  addOrderToStore,
  updateOrderInStore,
  removeOrderFromStore,
} from "../../redux/orderSlice";
import { getAdminSocket, disconnectAdminSocket } from "../../utils/socket";
import { playSoundEvent, unlockAudio } from "../../utils/soundSystem";
import "./DashboardLayout.css";

export default function DashboardLayout() {
  const dispatch = useDispatch();
  const ordersHasFetched = useSelector((state) => state.order.hasFetched);
  const [liveToast, setLiveToast] = useState(null);

  // Load initial orders once so Sidebar Pending badge is accurate on every page
  useEffect(() => {
    if (!ordersHasFetched) {
      getAdminOrdersApi({ excludeOpenLocal: true })
        .then((res) => {
          if (res.data?.data) dispatch(setOrdersData(res.data.data));
        })
        .catch(() => {});
    }
  }, [dispatch, ordersHasFetched]);

  // Real-time WebSocket connection for instant new Website Orders + Sound Alert
  useEffect(() => {
    const handleUnlock = () => unlockAudio();
    window.addEventListener("pointerdown", handleUnlock, { once: true });
    window.addEventListener("keydown", handleUnlock, { once: true });

    const socket = getAdminSocket();

    const onNewWebOrder = (order) => {
      if (!order?._id) return;
      dispatch(addOrderToStore(order));
      playSoundEvent("newWebOrder");
      setLiveToast({
        message: `New Online Order #${order.orderCode} · Rs. ${Number(
          order.totalAmount || 0
        ).toLocaleString()}`,
        type: "success",
      });
    };

    const onOrderUpdated = (order) => {
      if (!order?._id) return;
      dispatch(updateOrderInStore(order));
    };

    const onOrderDeleted = (payload) => {
      if (!payload?._id) return;
      dispatch(removeOrderFromStore(payload._id));
    };

    socket.on("new_web_order", onNewWebOrder);
    socket.on("order_updated", onOrderUpdated);
    socket.on("order_deleted", onOrderDeleted);
    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.off("new_web_order", onNewWebOrder);
      socket.off("order_updated", onOrderUpdated);
      socket.off("order_deleted", onOrderDeleted);
      disconnectAdminSocket();
      window.removeEventListener("pointerdown", handleUnlock);
      window.removeEventListener("keydown", handleUnlock);
    };
  }, [dispatch]);

  return (
    <div className="dashboard-layout">
      <Toast toast={liveToast} onClose={() => setLiveToast(null)} />
      <Sidebar />
      <div className="dashboard-content">
        <Outlet />
      </div>
    </div>
  );
}
