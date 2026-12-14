import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { scrollToTarget, usePageMotion, useSmoothScroll } from "../lib/motion";
import Navbar from "./Navbar";
import Footer from "./Footer";
import { useDocumentMeta } from "../seo/useDocumentMeta";
import { pageMetaFor } from "../seo/pages";
import { breadcrumbSchema, hotelSchema } from "../seo/schema";

export default function Layout() {
  const { pathname } = useLocation();
  useSmoothScroll();
  usePageMotion(pathname);

  const page = pageMetaFor(pathname);
  const jsonLd = [];
  if (page.home) jsonLd.push(hotelSchema());
  if (page.crumbs?.length) jsonLd.push(breadcrumbSchema(page.crumbs));
  // Room pages set their own title and details once the room has loaded.
  useDocumentMeta({
    enabled: !page.dynamic,
    title: page.title,
    description: page.description,
    path: page.path,
    noindex: page.noindex,
    jsonLd,
  });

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
          <div key={pathname} className="page-fade">
            <Outlet />
          </div>
        </Suspense>
      </main>
      <Footer />
    </div>
  );
}
