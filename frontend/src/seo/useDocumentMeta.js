import { useEffect } from "react";
import { DEFAULT_IMAGE, SITE_URL } from "./config";

function setMeta(attr, key, content) {
  let el = document.head.querySelector(`meta[${attr}="${key}"]`);
  if (!content) {
    el?.remove();
    return;
  }
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

/**
 * Sets the page title, description, canonical link, robots, social-preview tags and JSON-LD.
 * Runs in the browser after each navigation. Crawlers that do not run JavaScript see the defaults in index.html.
 */
export function useDocumentMeta({ title, description, path = "/", noindex = false, image = DEFAULT_IMAGE, jsonLd = [], enabled = true }) {
  const jsonKey = JSON.stringify(jsonLd);
  useEffect(() => {
    if (!enabled) return;
    const url = `${SITE_URL}${path === "/" ? "/" : path}`;
    if (title) document.title = title;
    setMeta("name", "description", description);
    setMeta("name", "robots", noindex ? "noindex, nofollow" : "index, follow");

    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (noindex) {
      canonical?.remove();
    } else {
      if (!canonical) {
        canonical = document.createElement("link");
        canonical.setAttribute("rel", "canonical");
        document.head.appendChild(canonical);
      }
      canonical.setAttribute("href", url);
    }

    setMeta("property", "og:type", "website");
    setMeta("property", "og:site_name", "The Royal Lush");
    setMeta("property", "og:title", title);
    setMeta("property", "og:description", description);
    setMeta("property", "og:url", noindex ? "" : url);
    setMeta("property", "og:image", image);
    setMeta("name", "twitter:card", "summary_large_image");
    setMeta("name", "twitter:title", title);
    setMeta("name", "twitter:description", description);
    setMeta("name", "twitter:image", image);

    document.head.querySelectorAll('script[data-seo="jsonld"]').forEach((el) => el.remove());
    for (const block of JSON.parse(jsonKey)) {
      const script = document.createElement("script");
      script.type = "application/ld+json";
      script.dataset.seo = "jsonld";
      script.textContent = JSON.stringify(block);
      document.head.appendChild(script);
    }
  }, [enabled, title, description, path, noindex, image, jsonKey]);
}
