import { useEffect, useLayoutEffect } from "react";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";

gsap.registerPlugin(ScrollTrigger);

let lenis = null;

const prefersReducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Scroll to a position or element, smoothly when Lenis is running. */
export function scrollToTarget(target, { immediate = false } = {}) {
  if (lenis) {
    // Elements carry their own CSS scroll-margin-top (see index.css), which Lenis respects.
    lenis.scrollTo(target, { immediate });
    return;
  }
  if (typeof target === "number") window.scrollTo({ top: target, behavior: immediate ? "instant" : "auto" });
  else target?.scrollIntoView?.();
}

/** Pause page scrolling while an overlay (menu drawer, video) is open. */
export function lockScroll(locked) {
  if (lenis && locked) lenis.stop();
  else if (lenis) lenis.start();
  document.documentElement.style.overflow = locked ? "hidden" : "";
}

/**
 * Smooth, inertial page scrolling driven by GSAP's ticker so ScrollTrigger
 * animations stay frame-perfect. Native scrolling is kept for keyboard,
 * screen readers and reduced-motion users.
 */
export function useSmoothScroll() {
  useEffect(() => {
    if (prefersReducedMotion()) return;

    lenis = new Lenis({
      lerp: 0.1,
      wheelMultiplier: 1,
      smoothWheel: true,
      anchors: true,
    });
    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time) => lenis?.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis?.destroy();
      lenis = null;
    };
  }, []);
}

/**
 * Scroll-linked motion for the current page:
 *  - [data-reveal]           fades and lifts in as it enters the viewport (batched, staggered)
 *  - [data-reveal="scale"]   same, for photos: settles from a slight zoom
 *  - [data-parallax]         decorative/background layer drifts with scroll (value = yPercent range)
 * Re-runs when `key` (the route) changes.
 */
export function usePageMotion(key) {
  useLayoutEffect(() => {
    const mm = gsap.matchMedia();

    mm.add("(prefers-reduced-motion: no-preference)", () => {
      const items = gsap.utils.toArray("[data-reveal]");
      items.forEach((el) => {
        const scale = el.dataset.reveal === "scale";
        gsap.set(el, scale ? { autoAlpha: 0, scale: 1.04 } : { autoAlpha: 0, y: 16 });
      });

      ScrollTrigger.batch(items, {
        start: "top 90%",
        once: true,
        onEnter: (batch) =>
          gsap.to(batch, {
            autoAlpha: 1,
            y: 0,
            scale: 1,
            duration: 0.6,
            ease: "power2.out",
            stagger: 0.06,
            overwrite: true,
            clearProps: "transform,opacity,visibility",
          }),
      });

      // Hero background drifts down slower than the page (its layer starts 10% higher to hide the edge).
      gsap.utils.toArray("[data-parallax-hero]").forEach((el) => {
        gsap.to(el, {
          yPercent: 8,
          ease: "none",
          scrollTrigger: { trigger: el.parentElement, start: "top top", end: "bottom top", scrub: true },
        });
      });

      gsap.utils.toArray("[data-parallax]").forEach((el) => {
        const range = Number(el.dataset.parallax) || 8;
        gsap.fromTo(
          el,
          { yPercent: -range },
          {
            yPercent: range,
            ease: "none",
            scrollTrigger: { trigger: el.parentElement, start: "top bottom", end: "bottom top", scrub: true },
          }
        );
      });
    });

    // Images and fonts change the page height after first paint; keep trigger positions accurate.
    const refresh = () => ScrollTrigger.refresh();
    const timer = setTimeout(refresh, 400);
    window.addEventListener("load", refresh);
    document.fonts?.ready.then(refresh);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("load", refresh);
      mm.revert();
    };
  }, [key]);
}
