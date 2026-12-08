import { lazy, Suspense, useEffect } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import Home from "../pages/Home/Home";
import { PageRouteSkeleton } from "../components/Skeleton/Skeleton";

const Checkout = lazy(() => import("../pages/Checkout/Checkout"));
const Profile = lazy(() => import("../pages/Profile/Profile"));
const About = lazy(() => import("../pages/About/About"));
const MenuItemPage = lazy(() => import("../pages/MenuItemPage/MenuItemPage"));
const CategoryPage = lazy(() => import("../pages/CategoryPage/CategoryPage"));
const NotFound = lazy(() => import("../pages/NotFound/NotFound"));

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
}

export default function Approutes() {
  return (
    <>
      <ScrollToTop />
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
