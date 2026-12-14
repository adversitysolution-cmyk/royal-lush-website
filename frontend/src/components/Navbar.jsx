import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { HiX } from "react-icons/hi";
import { lockScroll } from "../lib/motion";
import { HiChevronDown, HiBars3BottomRight, HiOutlineEnvelope, HiOutlinePhone } from "react-icons/hi2";
import { PRIMARY_PHONE, CONTACT } from "../data/contact";
import Button from "./ui/Button";

const navLinks = [
  { label: "Home", to: "/" },
  {
    label: "Accommodations",
    to: "/accommodations",
    children: [
      { label: "Rooms & Suites", to: "/accommodations/rooms-suites" },
      { label: "Banquet & Wedding", to: "/banquet-wedding" },
      { label: "Swimming Pools", to: "/swimming-pool" },
    ],
  },
  { label: "About Us", to: "/about" },
  { label: "Contact", to: "/contact" },
];

const sidebarImages = ["/images/sidebar-01.png", "/images/sidebar-02.png", "/images/sidebar-03.png"];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const { pathname } = useLocation();
  // The drawer remembers which page it was opened on, so navigating closes it.
  const [openOn, setOpenOn] = useState(null);
  const open = openOn === pathname;
  const setOpen = (v) => setOpenOn(v ? pathname : null);
  const closeRef = useRef(null);
  const menuButtonRef = useRef(null);

  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 40);
      // Hide while reading downwards, show again as soon as the visitor scrolls back up.
      if (y > 120 && y > lastY + 4) setHidden(true);
      else if (y < lastY - 4 || y <= 120) setHidden(false);
      lastY = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!open) return;
    lockScroll(true);
    closeRef.current?.focus();
    const menuButton = menuButtonRef.current;
    const onKey = (e) => e.key === "Escape" && setOpenOn(null);
    window.addEventListener("keydown", onKey);
    return () => {
      lockScroll(false);
      window.removeEventListener("keydown", onKey);
      menuButton?.focus({ preventScroll: true });
    };
  }, [open]);

  const isActive = (link) =>
    link.to === "/" ? pathname === "/" : link.children ? link.children.some((c) => pathname.startsWith(c.to)) : pathname.startsWith(link.to);

  return (
    <header
      inert={hidden && !open ? true : undefined}
      className={`sticky top-0 z-50 bg-white transition-[transform,box-shadow] duration-300 motion-reduce:transition-none ${scrolled ? "shadow-[0_8px_30px_rgba(4,28,0,0.08)]" : ""} ${hidden && !open ? "-translate-y-full" : "translate-y-0"}`}
    >
      <div className="mx-auto flex h-[84px] max-w-[1392px] items-center justify-between px-4 sm:px-6 lg:h-[100px]">
        <Link to="/" className="shrink-0 transition-opacity hover:opacity-80" aria-label="The Royal Lush home">
          <img src="/images/cropped-rls.png" alt="The Royal Lush" className="h-[64px] w-auto lg:h-[82px]" />
        </Link>

        <nav aria-label="Main" className="hidden rounded-[28px] bg-brand-cream px-1.5 lg:block">
          <ul className="flex h-[55px] items-center">
            {navLinks.map((link) => (
              <li key={link.label} className="group relative">
                <Link
                  to={link.to}
                  className={`flex h-[43px] items-center gap-1 rounded-full px-[23px] text-lg transition-colors ${
                    isActive(link) ? "bg-white text-brand-dark" : "text-brand-heading hover:text-brand-dark"
                  }`}
                >
                  {link.label}
                  {link.children && (
                    <HiChevronDown className="text-sm transition-transform duration-200 group-hover:rotate-180" aria-hidden />
                  )}
                </Link>
                {link.children && (
                  <ul className="invisible absolute left-0 top-full z-10 mt-3 w-[230px] translate-y-2 rounded-lg bg-white py-5 opacity-0 shadow-[0_20px_50px_rgba(4,28,0,0.12)] transition-all duration-200 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                    {link.children.map((c) => (
                      <li key={c.label}>
                        <Link to={c.to} className="block px-[25px] py-1 text-lg text-brand-heading transition-colors hover:text-brand-secondary">
                          {c.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            ))}
          </ul>
        </nav>

        <div className="flex items-center gap-3 lg:gap-4">
          <a
            href={`tel:${PRIMARY_PHONE.tel}`}
            className="hidden border-b border-brand-heading pb-1 text-[15px] text-brand-heading xl:mr-4 xl:inline-block"
          >
            {PRIMARY_PHONE.display}
          </a>
          <div className="hidden sm:block"><Button as={Link} to="/accommodations/rooms-suites" arrow={false}>Book now</Button></div>
          <button
            ref={menuButtonRef}
            type="button"
            onClick={() => setOpen(true)}
            className="flex h-14 w-16 items-center justify-center rounded-full bg-brand-heading text-2xl text-white transition-colors hover:bg-brand-dark lg:w-20"
            aria-label="Open menu"
            aria-expanded={open}
          >
            <HiBars3BottomRight />
          </button>
        </div>
      </div>

      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/50"
              onClick={() => setOpen(false)}
            />
            <motion.aside
              role="dialog"
              aria-modal="true"
              aria-label="Menu"
              data-lenis-prevent
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              className="fixed right-0 top-0 z-50 h-full w-[460px] max-w-[92%] overflow-y-auto bg-brand-heading px-8 py-10 text-white sm:px-10"
            >
              <div className="flex items-center justify-between">
                <img src="/images/cropped-rls.png" alt="The Royal Lush" className="h-16 w-auto" />
                <button
                  ref={closeRef}
                  type="button"
                  onClick={() => setOpen(false)}
                  className="flex h-12 w-12 items-center justify-center rounded-full bg-white text-2xl text-brand-heading"
                  aria-label="Close menu"
                >
                  <HiX />
                </button>
              </div>

              <nav aria-label="Mobile" className="mt-10 lg:hidden">
                <motion.ul
                  className="flex flex-col gap-4"
                  initial="hidden"
                  animate="show"
                  variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.15 } } }}
                >
                  {navLinks.map((link) => (
                    <motion.li
                      key={link.label}
                      variants={{ hidden: { opacity: 0, x: 12 }, show: { opacity: 1, x: 0, transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } } }}
                    >
                      <NavLink to={link.to} end className="font-heading text-2xl">
                        {link.label}
                      </NavLink>
                      {link.children && (
                        <ul className="mt-3 flex flex-col gap-2 border-l border-white/20 pl-4">
                          {link.children.map((c) => (
                            <li key={c.label}>
                              <Link to={c.to} className="text-white/75 hover:text-white">
                                {c.label}
                              </Link>
                            </li>
                          ))}
                        </ul>
                      )}
                    </motion.li>
                  ))}
                </motion.ul>
              </nav>

              <h4 className="mt-10 font-heading text-[28px] leading-tight">Reserve Your Stay at The Royal Lush</h4>
              <p className="mt-4 text-base leading-relaxed text-white/75">
                Plan your perfect getaway at The Royal Lush, Patratu. Enjoy comfortable stays, delicious dining, and warm
                hospitality in a relaxing atmosphere. Book your stay today and create unforgettable memories with your
                loved ones.
              </p>
              <div className="mt-8 grid grid-cols-3 gap-3">
                {sidebarImages.map((src) => (
                  <img key={src} src={src} alt="" className="aspect-square w-full rounded-xl object-cover" loading="lazy" />
                ))}
              </div>

              <h4 className="mt-10 font-heading text-[28px]">Contact Us Anytime</h4>
              <ul className="mt-6 flex flex-col gap-5">
                <li className="flex items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10 text-xl">
                    <HiOutlineEnvelope aria-hidden />
                  </span>
                  <span>
                    <span className="block text-sm text-white/60">Need Live Support?</span>
                    <a href={`mailto:${CONTACT.email}`} className="hover:underline">
                      {CONTACT.email}
                    </a>
                  </span>
                </li>
                <li className="flex items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/10 text-xl">
                    <HiOutlinePhone aria-hidden />
                  </span>
                  <span>
                    <span className="block text-sm text-white/60">Customer Support?</span>
                    <a href={`tel:${PRIMARY_PHONE.tel}`} className="hover:underline">
                      {PRIMARY_PHONE.display}
                    </a>
                  </span>
                </li>
              </ul>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
