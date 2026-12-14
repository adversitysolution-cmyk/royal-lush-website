import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { HiChevronLeft, HiChevronRight } from "react-icons/hi2";

/** Side gallery from the live accommodation page: 815x521 main slide, prev/next, 4 thumbnails below. */
export default function RoomGallery({ images, name }) {
  const [active, setActive] = useState(0);
  const reduceMotion = useReducedMotion();
  const count = images.length;
  const go = (d) => setActive((a) => (a + d + count) % count);

  const onKeyDown = (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      go(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      go(1);
    }
  };

  const arrow =
    "absolute top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-white text-xl text-brand-text shadow-sm transition-colors hover:bg-brand-dark hover:text-white focus-visible:outline-3 focus-visible:outline-offset-0 focus-visible:outline-brand-copper";

  return (
    <section aria-roledescription="carousel" aria-label={`${name} photos`} onKeyDown={onKeyDown}>
      <div className="relative aspect-[815/521] overflow-hidden rounded-2xl bg-brand-cream">
        {/* Photos crossfade: the new one fades in as the old one fades out. */}
        <AnimatePresence initial={false} mode="sync">
          <motion.img
            key={images[active]}
            src={images[active]}
            alt={`${name} — photo ${active + 1} of ${count}`}
            initial={reduceMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.7, ease: "easeInOut" }}
            className="absolute inset-0 h-full w-full object-cover"
          />
        </AnimatePresence>
        <button type="button" onClick={() => go(-1)} aria-label="Previous photo" className={`${arrow} left-3 sm:left-6`}>
          <HiChevronLeft aria-hidden />
        </button>
        <button type="button" onClick={() => go(1)} aria-label="Next photo" className={`${arrow} right-3 sm:right-6`}>
          <HiChevronRight aria-hidden />
        </button>
        <p className="sr-only" aria-live="polite">
          Photo {active + 1} of {count}
        </p>
      </div>

      <ul className="mt-[15px] grid grid-cols-4 gap-2 sm:gap-[15px]">
        {images.map((src, i) => (
          <li key={src}>
            <button
              type="button"
              onClick={() => setActive(i)}
              aria-label={`Show photo ${i + 1}`}
              aria-current={active === i ? "true" : undefined}
              className={`block w-full overflow-hidden rounded-lg border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark ${
                active === i ? "border-brand-dark" : "border-transparent hover:border-brand-border"
              }`}
            >
              <img src={src} alt="" className="aspect-[193/120] w-full object-cover" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
