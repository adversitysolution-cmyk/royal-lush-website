import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { HiMenu, HiX, HiPhone } from "react-icons/hi";
import { HiChevronDown } from "react-icons/hi2";

const navLinks = [
  { label: "Home", to: "/" },
  {
    label: "Accommodations",
    to: "/accommodations/rooms-suites",
    children: [
      { label: "Rooms & Suites", to: "/accommodations/rooms-suites" },
      { label: "Banquet & Wedding", to: "/banquet-wedding" },
      { label: "Swimming Pools", to: "/swimming-pool" },
    ],
  },
  { label: "About Us", to: "/about" },
  { label: "Contact", to: "/contact" },
];

export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${
        scrolled ? "bg-white shadow-lg py-3" : "bg-transparent py-6"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 lg:px-10">
        <Link to="/" className="flex items-center gap-2">
          <img
            src="/images/cropped-rls.png"
            alt="The Royal Lush"
            className="h-12 w-auto object-contain"
          />
        </Link>

        <nav className="hidden items-center gap-8 lg:flex">
          {navLinks.map((link) => (
            <div key={link.label} className="group relative">
              <Link
                to={link.to}
                className={`flex items-center gap-1 font-body text-[15px] font-medium tracking-wide transition-colors ${
                  scrolled ? "text-brand-dark" : "text-white"
                } hover:text-brand-gold`}
              >
                {link.label}
                {link.children && <HiChevronDown className="text-xs" />}
              </Link>
              {link.children && (
                <div className="invisible absolute left-0 top-full mt-2 w-56 rounded-md bg-white py-2 opacity-0 shadow-xl transition-all duration-200 group-hover:visible group-hover:opacity-100">
                  {link.children.map((c) => (
                    <Link
                      key={c.label}
                      to={c.to}
                      className="block px-5 py-2.5 text-sm text-brand-dark hover:bg-brand-cream hover:text-brand-green"
                    >
                      {c.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className="hidden items-center gap-6 lg:flex">
          <a
            href="tel:+919153989089"
            className={`flex items-center gap-2 text-sm font-medium ${
              scrolled ? "text-brand-dark" : "text-white"
            }`}
          >
            <HiPhone />
            +91 9153989089
          </a>
          <Link
            to="/accommodations/rooms-suites"
            className="rounded-full bg-brand-dark px-6 py-3 text-sm font-semibold text-white transition-transform hover:scale-105 hover:bg-brand-green"
          >
            BOOK NOW
          </Link>
        </div>

        <button
          onClick={() => setOpen(true)}
          className={`text-3xl lg:hidden ${scrolled ? "text-brand-dark" : "text-white"}`}
          aria-label="Open menu"
        >
          <HiMenu />
        </button>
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
            <motion.div
              initial={{ x: "100%" }}
              animate={{ x: 0 }}
              exit={{ x: "100%" }}
              transition={{ type: "tween", duration: 0.35 }}
              className="fixed right-0 top-0 z-50 h-full w-80 max-w-[85%] overflow-y-auto bg-brand-dark p-8 text-white"
            >
              <button
                onClick={() => setOpen(false)}
                className="mb-8 text-3xl"
                aria-label="Close menu"
              >
                <HiX />
              </button>
              <img
                src="/images/cropped-rls.png"
                alt="The Royal Lush"
                className="mb-8 h-14 w-auto brightness-0 invert"
              />
              <nav className="flex flex-col gap-5">
                {navLinks.map((link) => (
                  <div key={link.label}>
                    <Link to={link.to} onClick={() => setOpen(false)} className="text-lg font-medium">
                      {link.label}
                    </Link>
                    {link.children && (
                      <div className="mt-3 flex flex-col gap-3 border-l border-white/20 pl-4">
                        {link.children.map((c) => (
                          <Link
                            key={c.label}
                            to={c.to}
                            onClick={() => setOpen(false)}
                            className="text-sm text-white/70"
                          >
                            {c.label}
                          </Link>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </nav>
              <div className="mt-10 border-t border-white/20 pt-6 text-sm">
                <p className="text-white/60">Customer Support</p>
                <p className="font-medium">+91 91539 89089</p>
                <p className="mt-3 text-white/60">Email</p>
                <p className="font-medium">royallushresort@gmail.com</p>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </header>
  );
}
