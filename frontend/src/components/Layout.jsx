import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { scrollToTarget, usePageMotion, useSmoothScroll } from "../lib/motion";
import Navbar from "./Navbar";
import Footer from "./Footer";

export default function Layout() {
  const { pathname } = useLocation();
  useSmoothScroll();
  usePageMotion(pathname);

  useEffect(() => {
    scrollToTarget(0, { immediate: true });
  }, [pathname]);

  return (
    <div className="min-h-screen bg-white">
      <a
        href="#main"
        className="fixed left-4 top-4 z-[200] -translate-y-24 rounded-full bg-brand-dark px-5 py-3 text-white transition-transform focus:translate-y-0"
      >
        Skip to content
      </a>
      <Navbar />
      <main id="main" tabIndex={-1} className="outline-none">
        <Suspense fallback={<p role="status" className="p-6">Loading page…</p>}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
