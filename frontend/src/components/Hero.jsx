import { useEffect, useState } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { HiPlay, HiX } from "react-icons/hi";
import { HiArrowUpRight } from "react-icons/hi2";
import { useNavigate } from "react-router-dom";
import { liveRoomSearch, roomSearchPath } from "../lib/roomBooking";
import { lockScroll } from "../lib/motion";
import { RollText, SwapIcon } from "./ui/ButtonParts";

const slides = [
  "/images/The-Royal-Lush-at-Sunset-1.png",
  "/images/Twilight-Luxury-Resort-Pool-Retreat.png",
  "/images/Twilight-Royal-Lush-Wedding-Resort.png",
];

const heroIcons = [
  { src: "/images/hotel-reservation-hero-key.png", w: 51 },
  { src: "/images/top-bar-world.png", w: 56 },
  { src: "/images/hotel-reservation-hero-plane.png", w: 51 },
];

const fieldClass =
  "h-14 w-full rounded-full border border-brand-border bg-brand-field px-[22px] text-base text-brand-text outline-none transition-colors focus-visible:border-brand-heading focus-visible:ring-2 focus-visible:ring-brand-heading/20";
const labelClass = "mb-2 block text-base font-medium uppercase text-brand-heading";

export default function Hero() {
  const navigate = useNavigate();
  const [playVideo, setPlayVideo] = useState(false);
  const [active, setActive] = useState(0);
  const [form, setForm] = useState({ checkIn: "", checkOut: "", adults: 1, children: 0 });
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (reduceMotion) return;
    const id = setInterval(() => setActive((a) => (a + 1) % slides.length), 5000);
    return () => clearInterval(id);
  }, [reduceMotion]);

  useEffect(() => {
    if (!playVideo) return;
    lockScroll(true);
    const onKey = (e) => e.key === "Escape" && setPlayVideo(false);
    window.addEventListener("keydown", onKey);
    return () => {
      lockScroll(false);
      window.removeEventListener("keydown", onKey);
    };
  }, [playVideo]);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const handleSubmit = (e) => {
    e.preventDefault();
    if (liveRoomSearch) {
      navigate(roomSearchPath(form));
      return;
    }
    alert(
      `Checking availability:\nCheck-in: ${form.checkIn || "—"}\nCheck-out: ${form.checkOut || "—"}\nAdults: ${form.adults}\nChildren: ${form.children}`
    );
  };

  return (
    <section id="home" className="relative overflow-hidden bg-brand-dark lg:min-h-[1043px]">
      {/* Sliding background */}
      <div className="absolute inset-x-0 -top-[10%] bottom-0" aria-hidden data-parallax-hero>
        <div
          className="flex h-full transition-transform duration-[1200ms] ease-[cubic-bezier(0.65,0,0.35,1)]"
          style={{ width: `${slides.length * 100}%`, transform: `translateX(-${(active * 100) / slides.length}%)` }}
        >
          {slides.map((src) => (
            <div
              key={src}
              className="h-full bg-cover bg-center"
              style={{ width: `${100 / slides.length}%`, backgroundImage: `url('${src}')` }}
            />
          ))}
        </div>
        <div className="absolute inset-0 bg-black/[0.23]" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/35 via-transparent to-transparent lg:hidden" />
      </div>

      <div className="relative z-10 mx-auto grid max-w-[1440px] grid-cols-1 gap-12 px-4 pb-14 pt-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_417px] lg:gap-8 lg:px-[35px] lg:pb-[90px] lg:pt-[246px] xl:pr-[25px]">
        {/* Left: headline + discover card */}
        <div className="@container flex min-w-0 flex-col gap-14 lg:gap-[70px]">
          <motion.h1
            initial={reduceMotion ? false : { opacity: 0, y: 40 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
            className="whitespace-nowrap font-heading text-[min(11.4cqw,112px)] leading-[1.05] text-white"
          >
            <span className="flex items-center gap-[0.18em]">
              YOUR PERFECT
              <img
                src="/images/hotel-reservation-hero-1.png"
                alt=""
                className="h-[0.73em] w-auto shrink-0"
              />
            </span>
            <span className="mt-[0.12em] block">STAY BEGINS HERE</span>
          </motion.h1>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.25 }}
            className="flex max-w-[682px] flex-col gap-5 rounded-[32px] bg-brand-green p-2.5 sm:flex-row sm:items-center"
          >
            <button
              type="button"
              onClick={() => setPlayVideo(true)}
              className="group relative shrink-0 overflow-hidden rounded-2xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              aria-label="Play video: Discover The Royal Lush"
            >
              <img
                src="/images/main-thumb-03-2.png"
                alt=""
                className="h-[121px] w-full object-cover sm:w-[245px]"
              />
              <span className="absolute right-5 top-1/2 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full bg-white text-[25px] text-brand-dark transition-transform duration-200 group-hover:scale-110">
                <HiPlay aria-hidden />
              </span>
            </button>
            <div className="px-3 pb-3 sm:px-0 sm:py-3 sm:pr-5">
              <h2 className="font-heading text-2xl text-white sm:text-[32px] sm:leading-[38px]">Discover The Royal Lush</h2>
              <p className="mt-2 text-base leading-[27px] text-white sm:text-lg">
                Take a closer look at our rooms, resort amenities and welcoming atmosphere. Discover the perfect setting
                for your next getaway.
              </p>
            </div>
          </motion.div>
        </div>

        {/* Right: icons + tagline + reservation card */}
        <div className="lg:pt-4">
          <div className="flex items-center justify-center gap-0" aria-hidden>
            {heroIcons.map((icon) => (
              <img key={icon.src} src={icon.src} alt="" className="-mx-0.5 h-14" style={{ width: icon.w }} />
            ))}
          </div>
          <p className="mt-2.5 text-center text-xl font-medium text-white">A World of Elegance, A Touch of Royalty</p>

          <motion.form
            id="book"
            onSubmit={handleSubmit}
            initial={reduceMotion ? false : { opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, delay: 0.35 }}
            className="mt-[52px] scroll-mt-32 rounded-3xl bg-white px-[30px] pb-8 pt-[37px]"
          >
            <h2 className="text-center font-heading text-[32px] leading-[42px] text-brand-heading">Reserve Your Stay</h2>
            <div className="mt-3.5 grid grid-cols-2 items-end gap-x-[11px] gap-y-6 lg:gap-y-11">
              <label className="block">
                <span className={labelClass}>Check-in *</span>
                <input type="date" required value={form.checkIn} onChange={update("checkIn")} className={fieldClass} />
              </label>
              <label className="block">
                <span className={labelClass}>Check-out *</span>
                <input
                  type="date"
                  required
                  min={form.checkIn || undefined}
                  value={form.checkOut}
                  onChange={update("checkOut")}
                  className={fieldClass}
                />
              </label>
              <label className="block">
                <span className={labelClass}>Adults</span>
                <select value={form.adults} onChange={update("adults")} className={`${fieldClass} appearance-none text-lg`}>
                  {Array.from({ length: 30 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className={labelClass}>Children below 10 years</span>
                <select value={form.children} onChange={update("children")} className={`${fieldClass} appearance-none text-lg`}>
                  {Array.from({ length: 21 }, (_, i) => i).map((n) => (
                    <option key={n} value={n}>
                      {n}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="mt-5 flex justify-center">
              <button
                type="submit"
                className="btn-cta group inline-flex h-14 items-center gap-3 rounded-full bg-brand-dark pl-8 pr-2 text-lg font-medium text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-heading"
              >
                <RollText>CHECK AVAILABILITY</RollText>
                <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand-dark">
                  <SwapIcon icon={HiArrowUpRight} diagonal />
                </span>
              </button>
            </div>
          </motion.form>
        </div>
      </div>

      <AnimatePresence>
        {playVideo && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Discover The Royal Lush video"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-6"
            onClick={() => setPlayVideo(false)}
          >
            <button
              type="button"
              className="absolute right-6 top-6 text-4xl text-white"
              onClick={() => setPlayVideo(false)}
              aria-label="Close video"
            >
              <HiX />
            </button>
            <div className="aspect-video w-full max-w-4xl overflow-hidden rounded-xl">
              <iframe
                className="h-full w-full"
                src="https://www.youtube.com/embed/Cb7A3nFz0kU?autoplay=1"
                title="Discover The Royal Lush"
                allow="autoplay; encrypted-media"
                allowFullScreen
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
