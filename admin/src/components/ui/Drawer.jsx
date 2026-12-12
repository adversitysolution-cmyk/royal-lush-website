import { useEffect, useRef } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { HiXMark } from "react-icons/hi2";
import { cx } from "../../lib/format";

/**
 * Right-hand detail drawer from the mockups. Traps focus, closes on Escape or
 * backdrop click, returns focus to the element that opened it.
 */
export default function Drawer({ open, onClose, title, image, children, footer, width = "w-[460px]" }) {
  const panel = useRef(null);
  const reduce = useReducedMotion();
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (!open) return;
    const opener = document.activeElement;
    const el = panel.current;
    const focusables = () => [...el.querySelectorAll('a[href],button:not([disabled]),input,select,textarea,[tabindex]:not([tabindex="-1"])')];
    requestAnimationFrame(() => (focusables()[0] ?? el).focus());
    const onKey = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeRef.current();
      }
      if (e.key === "Tab") {
        const f = focusables();
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) {
          e.preventDefault();
          f.at(-1).focus();
        } else if (!e.shiftKey && document.activeElement === f.at(-1)) {
          e.preventDefault();
          f[0].focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      opener?.focus?.();
    };
  }, [open]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50">
          <motion.div className="absolute inset-0 bg-forest-950/30" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.aside
            ref={panel}
            role="dialog"
            aria-modal="true"
            aria-label={typeof title === "string" ? title : undefined}
            tabIndex={-1}
            initial={reduce ? { opacity: 0 } : { x: "100%" }}
            animate={reduce ? { opacity: 1 } : { x: 0 }}
            exit={reduce ? { opacity: 0 } : { x: "100%" }}
            transition={{ type: "tween", duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className={cx("absolute right-0 top-0 flex h-full max-w-full flex-col overflow-hidden bg-page shadow-2xl outline-none", width)}
          >
            <div className="relative">
              {image && <img src={image} alt="" className="h-44 w-full object-cover" />}
              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className={cx("absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full text-xl", image ? "bg-white/90 text-ink shadow" : "bg-white text-ink ring-1 ring-line")}
              >
                <HiXMark aria-hidden />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto px-6 pb-6 pt-5">{children}</div>
            {footer && <div className="border-t border-line bg-white px-6 py-4">{footer}</div>}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
