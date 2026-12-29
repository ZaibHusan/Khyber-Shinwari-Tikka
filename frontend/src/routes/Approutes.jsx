import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Home from "../pages/Home/Home";
import { PageRouteSkeleton } from "../components/Skeleton/Skeleton";
import { trackEvent, trackPageView } from "../utils/analytics";

const Checkout = lazy(() => import("../pages/Checkout/Checkout"));
const Profile = lazy(() => import("../pages/Profile/Profile"));
const About = lazy(() => import("../pages/About/About"));
const MenuItemPage = lazy(() => import("../pages/MenuItemPage/MenuItemPage"));
const CategoryPage = lazy(() => import("../pages/CategoryPage/CategoryPage"));
const NotFound = lazy(() => import("../pages/NotFound/NotFound"));

function ScrollAndAnalyticsTracker() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    window.scrollTo(0, 0);
    const rafId = window.requestAnimationFrame(() => {
      trackPageView(pathname, search);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [pathname, search]);

  useEffect(() => {
    const handleGlobalClick = (e) => {
      const anchor = e.target?.closest?.("a[href]");
      if (!anchor) return;
      const href = String(anchor.getAttribute("href") || "");
      if (href.startsWith("tel:")) {
        trackEvent("click_to_call", {
          phone_number: href.replace(/^tel:/i, ""),
          page_path: window.location.pathname,
        });
      } else if (
        href.includes("wa.me/") ||
        href.includes("api.whatsapp.com/")
      ) {
        trackEvent("whatsapp_order_click", {
          source: "whatsapp_link",
          page_path: window.location.pathname,
        });
      } else if (href.includes("maps.google.com")) {
        trackEvent("get_directions_click", {
          page_path: window.location.pathname,
        });
      }
    };

    document.addEventListener("click", handleGlobalClick, { passive: true });
    return () => document.removeEventListener("click", handleGlobalClick);
  }, []);

  return null;
}

export default function Approutes() {
  return (
    <>
      <ScrollAndAnalyticsTracker />
      <Suspense fallback={<PageRouteSkeleton />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/menu/:slug" element={<MenuItemPage mode="product" />} />
          <Route path="/deals/:slug" element={<MenuItemPage mode="deal" />} />
          <Route path="/drinks/:slug" element={<MenuItemPage mode="drink" />} />
          <Route path="/category/:slug" element={<CategoryPage />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/track" element={<Navigate to="/profile" replace />} />
          <Route path="/track/:orderCode" element={<Navigate to="/profile" replace />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}
