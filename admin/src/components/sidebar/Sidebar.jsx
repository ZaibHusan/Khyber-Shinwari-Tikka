import { NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard,
  ShoppingBag,
  Users,
  Layers,
  UtensilsCrossed,
  Coffee,
  Tag,
  Settings,
  LogOut,
  MoreHorizontal,
  X,
  ArrowUpRight,
  Store,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import "./Sidebar.css";
import { useAuth } from "../../hooks/useAuth";
import { getAdminSettingsApi } from "../../api/settingsApi";
import { setSettings } from "../../redux/settingsSlice";
import { disconnectAdminSocket } from "../../utils/socket";

function resolveFrontendUrl() {
  const envUrl = (import.meta.env.VITE_FRONTEND_URL || "http://localhost:5173").replace(/\/$/, "");
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (
      host &&
      host !== "localhost" &&
      host !== "127.0.0.1" &&
      /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?/i.test(envUrl)
    ) {
      return envUrl.replace(/\/\/(localhost|127\.0\.0\.1)/i, `//${host}`);
    }
  }
  return envUrl;
}

const FRONTEND_URL = resolveFrontendUrl();

function resolveQrTableUrl() {
  const envUrl = (import.meta.env.VITE_QR_TABLE_URL || "").replace(/\/$/, "");
  if (envUrl) return envUrl;
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "admin.shinwaritikka.com" || host.endsWith(".shinwaritikka.com")) {
      return "https://table.shinwaritikka.com";
    }
    if (host && host !== "localhost" && host !== "127.0.0.1") {
      return `http://${host}:5175`;
    }
  }
  return "http://localhost:5175";
}

const QR_TABLE_URL = resolveQrTableUrl();

const navItems = [
  { label: "Dashboard", path: "/home", icon: LayoutDashboard },
  { label: "Orders", path: "/orders", icon: ShoppingBag },
  { label: "Customers", path: "/customers", icon: Users },
  { label: "Categories", path: "/categories", icon: Layers },
  { label: "Menu Items", path: "/products", icon: UtensilsCrossed },
  { label: "Drinks & Add-ons", path: "/drinks-addons", icon: Coffee },
  { label: "Deals", path: "/deals", icon: Tag },
  { label: "Settings", path: "/settings", icon: Settings },
];

export default function Sidebar() {
  const dispatch = useDispatch();
  const { logout } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const navigate = useNavigate();
  const settings = useSelector((state) => state.settings.data);
  const settingsFetched = useSelector((state) => state.settings.hasFetched);
  const orderItems = useSelector((state) => state.order.items || []);
  const pendingOrdersCount = orderItems.filter(
    (o) => o.orderChannel !== "local" && o.status === "pending"
  ).length;

  useEffect(() => {
    if (!settingsFetched) {
      getAdminSettingsApi()
        .then((res) => {
          if (res.data?.data) dispatch(setSettings(res.data.data));
        })
        .catch(() => {});
    }
  }, [dispatch, settingsFetched]);

  const isStoreOpen = settings?.isStoreOpen !== false;
  const storePhone = settings?.phone || settings?.whatsapp || "";

  const handleLogout = async () => {
    setMoreOpen(false);
    disconnectAdminSocket();
    const response = await logout();
    if (response?.success) {
      navigate("/login", { replace: true });
    } else {
      alert(response?.message ?? "Logout failed");
    }
  };

  const renderLink = (item, mobile = false) => {
    const Icon = item.icon;
    const showOrderBadge = item.path === "/orders" && pendingOrdersCount > 0;
    return (
      <NavLink
        key={item.path}
        to={item.path}
        end
        onClick={() => setMoreOpen(false)}
        className={({ isActive }) =>
          `sidebar-link ${isActive ? "active" : ""} ${
            mobile ? "mobile-link" : ""
          }`
        }
      >
        <Icon size={17} strokeWidth={1.85} />
        <span>{item.label}</span>
        {showOrderBadge && (
          <span
            className={mobile ? "mobile-order-badge" : "sidebar-order-badge"}
            aria-label={`${pendingOrdersCount} pending orders`}
          >
            {pendingOrdersCount > 99 ? "99+" : pendingOrdersCount}
          </span>
        )}
      </NavLink>
    );
  };

  return (
    <>
      {/* ---------- Desktop sidebar ---------- */}
      <aside className="sidebar">
        <NavLink to="/home" className="sidebar-brand">
          <span className="brand-icon">
            <img
              src="/images/logo.png"
              alt="Raees Khan Khyber Shinwari Tikka"
              className="brand-logo-img"
            />
          </span>
          <span className="brand-text">
            <strong>Raees Khan Khyber Shinwari Tikka</strong>
            <small>Restaurant Admin</small>
          </span>
        </NavLink>

        <div className="sidebar-section-label">Management</div>

        <nav className="sidebar-nav">
          {navItems.map((item) => renderLink(item))}
        </nav>

        <div className="sidebar-bottom">
          <a
            href={QR_TABLE_URL}
            target="_blank"
            rel="noreferrer"
            className="sidebar-website"
          >
            <span>
              <UtensilsCrossed size={15} />
              Live Tables
            </span>
            <ArrowUpRight size={13} />
          </a>

          <a
            href={FRONTEND_URL}
            target="_blank"
            rel="noreferrer"
            className="sidebar-website"
          >
            <span>
              <ArrowUpRight size={15} />
              Customer Site
            </span>
            <ArrowUpRight size={13} />
          </a>

          <button
            type="button"
            className="sidebar-logout"
            onClick={handleLogout}
          >
            <LogOut size={15} />
            <span>Log out</span>
          </button>

          <NavLink to="/settings" className="sidebar-restaurant-card" title="Manage Restaurant Settings">
            <div className="restaurant-card-top">
              <div className="restaurant-card-icon">
                <Store size={15} />
              </div>
              <div className="restaurant-card-title">
                <strong>Raees Khan Khyber Shinwari Tikka</strong>
                <small>
                  {isStoreOpen ? "Open" : "Closed"}
                  {storePhone ? ` · ${storePhone}` : " · Peshawar"}
                </small>
              </div>
              <span
                className={`restaurant-status-dot ${isStoreOpen ? "open" : "closed"}`}
                title={isStoreOpen ? "Store Open" : "Store Closed"}
              />
            </div>
          </NavLink>
        </div>
      </aside>

      {/* ---------- Mobile bottom nav ---------- */}
      <nav className="mobile-bottom-nav" aria-label="Main navigation">
        {navItems.slice(0, 4).map((item) => renderLink(item, true))}

        <button
          type="button"
          className={`sidebar-link mobile-link ${moreOpen ? "active" : ""}`}
          onClick={() => setMoreOpen((open) => !open)}
          aria-expanded={moreOpen}
          aria-label="More options"
        >
          {moreOpen ? <X size={20} /> : <MoreHorizontal size={20} />}
          <span>More</span>
        </button>
      </nav>

      {/* ---------- Mobile More menu ---------- */}
      {moreOpen && (
        <>
          <button
            type="button"
            className="mobile-menu-backdrop"
            aria-label="Close menu"
            onClick={() => setMoreOpen(false)}
          />

          <div className="mobile-more-menu">
            <NavLink
              to="/settings"
              onClick={() => setMoreOpen(false)}
              className="mobile-more-store-head"
            >
              <div className="restaurant-card-icon">
                <Store size={15} />
              </div>
              <div className="restaurant-card-title">
                <strong>Raees Khan Khyber Shinwari Tikka</strong>
                <small>
                  {isStoreOpen ? "Store Open" : "Store Closed"}
                  {storePhone ? ` · ${storePhone}` : " · Peshawar"}
                </small>
              </div>
              <span
                className={`restaurant-status-dot ${isStoreOpen ? "open" : "closed"}`}
              />
            </NavLink>

            <div className="mobile-more-grid">
              {navItems.slice(4).map((item) => renderLink(item, false))}

              <a
                href={QR_TABLE_URL}
                target="_blank"
                rel="noreferrer"
                className="sidebar-link"
                onClick={() => setMoreOpen(false)}
              >
                <UtensilsCrossed size={17} />
                <span>Live Tables</span>
              </a>

              <a
                href={FRONTEND_URL}
                target="_blank"
                rel="noreferrer"
                className="sidebar-link"
                onClick={() => setMoreOpen(false)}
              >
                <ArrowUpRight size={17} />
                <span>Customer Site</span>
              </a>

              <button
                type="button"
                className="sidebar-link is-logout-tile"
                onClick={handleLogout}
              >
                <LogOut size={17} />
                <span>Log out</span>
              </button>
            </div>
          </div>
        </>
      )}
    </>
  );
}
