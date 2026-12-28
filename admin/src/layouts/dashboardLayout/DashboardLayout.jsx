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
    const handleUnlock = () => {
      unlockAudio();
      if (
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "default"
      ) {
        Notification.requestPermission().catch(() => {});
      }
    };

    const notifyIfBackground = (title, body) => {
      if (
        typeof document !== "undefined" &&
        document.hidden &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        try {
          new Notification(title, { body });
        } catch {
          // ignore notification errors
        }
      }
    };
    window.addEventListener("pointerdown", handleUnlock, { once: true });
    window.addEventListener("keydown", handleUnlock, { once: true });

    const socket = getAdminSocket();

    const onNewWebOrder = (order) => {
      if (!order?._id) return;
      dispatch(addOrderToStore(order));
      const hasProof = Boolean(
        order.paymentProof?.url || order.paymentProof?.transactionId
      );
      const isWa = order.orderSource === "whatsapp";
      const voiceText = isWa
        ? hasProof
          ? "New WhatsApp order with payment proof"
          : "New WhatsApp order"
        : hasProof
          ? "New online order with payment proof"
          : "New online order";
      playSoundEvent("newWebOrder", { voiceOverride: voiceText });
      const msg = `${isWa ? "New WhatsApp Order" : "New Online Order"} #${
        order.orderCode
      } · Rs. ${Number(order.totalAmount || 0).toLocaleString()}`;
      setLiveToast({
        message: msg,
        type: "success",
      });
      notifyIfBackground("Raees Khan Khyber Shinwari Tikka · New Order", msg);
    };

    const onOrderUpdated = (order) => {
      if (!order?._id) return;
      dispatch(updateOrderInStore(order));
    };

    const onOrderDeleted = (payload) => {
      if (!payload?._id) return;
      dispatch(removeOrderFromStore(payload._id));
    };

    const onTableRequestCreated = (req) => {
      const tableName = req?.tableName || "Table";
      const count = (req?.items || []).reduce((s, i) => s + Number(i.qty || 1), 0);
      playSoundEvent("localOrderPlaced", {
        voiceOverride: `${tableName} requested new dishes`,
      });
      const msg = `${tableName} requested ${count} item(s)!`;
      setLiveToast({
        message: msg,
        type: "success",
      });
      notifyIfBackground("Raees Khan Khyber Shinwari Tikka · Table Request", msg);
      window.dispatchEvent(new CustomEvent("kst:table-request"));
    };

    const onTablePaymentChoice = (payload) => {
      const tableName = payload?.tableName || "Table";
      const method = payload?.method || "";
      const hasProof = Boolean(payload?.hasProof);

      let voice = `${tableName} selected ${method} payment`;
      let toastMsg = `${tableName} selected ${method} payment (#${payload?.orderCode || ""})`;
      let eventKey = "localOrderPlaced";

      if (hasProof) {
        voice = `${tableName} uploaded payment proof`;
        toastMsg = `${tableName} uploaded payment proof (#${payload?.orderCode || ""})`;
        eventKey = "localPaymentConfirmed";
      } else if (method === "card") {
        voice = `${tableName} wants to pay by card`;
        toastMsg = `${tableName} selected Card payment — bring card machine`;
      } else if (method === "cash") {
        voice = `${tableName} wants to pay cash`;
        toastMsg = `${tableName} selected Cash payment`;
      }

      playSoundEvent(eventKey, { voiceOverride: voice });
      setLiveToast({ message: toastMsg, type: "success" });
      notifyIfBackground("Raees Khan Khyber Shinwari Tikka · Table Payment", toastMsg);
      window.dispatchEvent(new CustomEvent("kst:table-request"));
    };

    const onTableRequestResolved = () => {
      window.dispatchEvent(new CustomEvent("kst:table-request"));
    };

    socket.on("new_web_order", onNewWebOrder);
    socket.on("order_updated", onOrderUpdated);
    socket.on("order_deleted", onOrderDeleted);
    socket.on("table_request_created", onTableRequestCreated);
    socket.on("table_payment_choice", onTablePaymentChoice);
    socket.on("table_request_resolved", onTableRequestResolved);
    if (!socket.connected) {
      socket.connect();
    }

    return () => {
      socket.off("new_web_order", onNewWebOrder);
      socket.off("order_updated", onOrderUpdated);
      socket.off("order_deleted", onOrderDeleted);
      socket.off("table_request_created", onTableRequestCreated);
      socket.off("table_payment_choice", onTablePaymentChoice);
      socket.off("table_request_resolved", onTableRequestResolved);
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
