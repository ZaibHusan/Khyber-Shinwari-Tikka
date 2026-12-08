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
} from "lucide-react";
import { useState } from "react";
import "./Sidebar.css";
import { useAuth } from "../../hooks/useAuth";

const FRONTEND_URL = import.meta.env.VITE_FRONTEND_URL || "http://localhost:5173";

export const navItems = [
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
  const { logout } = useAuth();
  const [moreOpen, setMoreOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    setMoreOpen(false);
    const response = await logout();
    if (response?.success) {
      navigate("/login", { replace: true });
    } else {
      alert(response?.message ?? "Logout failed");
    }
  };

  const renderLink = (item, mobile = false) => {
    const Icon = item.icon;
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
        <Icon size={20} strokeWidth={1.8} />
        <span>{item.label}</span>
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
              alt="Khyber Shinwari Tikka"
              className="brand-logo-img"
            />
          </span>
          <span className="brand-text">
            <strong>Khyber Shinwari</strong>
            <small>Restaurant Admin</small>
          </span>
        </NavLink>

        <div className="sidebar-section-label">Management</div>

        <nav className="sidebar-nav">
          {navItems.map((item) => renderLink(item))}
        </nav>

        <div className="sidebar-bottom">
          <a
            href={FRONTEND_URL}
            target="_blank"
            rel="noreferrer"
            className="sidebar-website"
          >
            <span>
              <ArrowUpRight size={16} />
              Customer Site
            </span>
            <ArrowUpRight size={14} />
          </a>

          <button
            type="button"
            className="sidebar-logout"
            onClick={handleLogout}
          >
            <LogOut size={18} />
            <span>Log out</span>
          </button>

          <div className="sidebar-profile">
            <div className="profile-avatar">Z</div>
            <div className="profile-info">
              <strong>Zaib</strong>
              <small>Restaurant Admin</small>
            </div>
            <span className="profile-status" />
          </div>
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
            {navItems.slice(4).map((item) => renderLink(item, true))}

            <a
              href={FRONTEND_URL}
              target="_blank"
              rel="noreferrer"
              className="sidebar-link"
            >
              <ArrowUpRight size={18} />
              <span>Customer Site</span>
            </a>

            <button
              type="button"
              className="sidebar-link"
              onClick={handleLogout}
            >
              <LogOut size={18} />
              <span>Log out</span>
            </button>
          </div>
        </>
      )}
    </>
  );
}
