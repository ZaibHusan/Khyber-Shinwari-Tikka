import { Routes, Route, Navigate } from "react-router-dom";
import Login from "../pages/login/Login";
import ProtectRoutes from "../utils/ProtectRoutes";
import DashboardLayout from "../layouts/dashboardLayout/DashboardLayout";

import Dashboard from "../pages/dashboard/Dashboard";
import Orders from "../pages/orders/Orders";
import Customers from "../pages/customers/Customers";
import Categories from "../pages/categories/Categories";
import Products from "../pages/products/Products";
import DrinksAddons from "../pages/drinksAddons/DrinksAddons";
import Deals from "../pages/deals/Deals";
import Settings from "../pages/settings/Settings";

export default function AppRoutes() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<Login />} />

      {/* Protected Dashboard Layout */}
      <Route
        element={
          <ProtectRoutes>
            <DashboardLayout />
          </ProtectRoutes>
        }
      >
        <Route index element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Dashboard />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/orders" element={<Orders />} />
        <Route path="/customers" element={<Customers />} />
        <Route path="/categories" element={<Categories />} />
        <Route path="/products" element={<Products />} />
        <Route path="/drinks-addons" element={<DrinksAddons />} />
        <Route path="/drinksAddons" element={<Navigate to="/drinks-addons" replace />} />
        <Route path="/deals" element={<Deals />} />
        <Route path="/settings" element={<Settings />} />
      </Route>

      {/* Not Found */}
      <Route
        path="*"
        element={
          <section style={{ padding: "48px", color: "#252321", background: "#FFFFFF", borderRadius: "16px", margin: "24px", border: "1px solid #EAEAEA" }}>
            <h1 style={{ fontSize: "28px", fontWeight: "700", color: "#C83D2D" }}>404 - Page Not Found</h1>
            <p style={{ color: "#77716A", marginTop: "8px" }}>
              The requested admin section does not exist.
            </p>
          </section>
        }
      />
    </Routes>
  );
}
