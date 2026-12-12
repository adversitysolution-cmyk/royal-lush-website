import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { HiPlay, HiX } from "react-icons/hi";
import { HiOutlineKey, HiOutlineGlobeAlt, HiOutlinePaperAirplane } from "react-icons/hi2";

const slides = [
  "/images/The-Royal-Lush-at-Sunset-1.png",
  "/images/Twilight-Luxury-Resort-Pool-Retreat.png",
  "/images/Twilight-Royal-Lush-Wedding-Resort.png",
];

export default function Hero() {
  const [playVideo, setPlayVideo] = useState(false);
  const [active, setActive] = useState(0);
  const [form, setForm] = useState({ checkIn: "", checkOut: "", adults: 1, children: 0 });

  useEffect(() => {
    const id = setInterval(() => setActive((a) => (a + 1) % slides.length), 5000);
    return () => clearInterval(id);
  }, []);

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const handleSubmit = (e) => {
    e.preventDefault();
    alert(
      `Checking availability:\nCheck-in: ${form.checkIn || "—"}\nCheck-out: ${form.checkOut || "—"}\nAdults: ${form.adults}\nChildren: ${form.children}`
    );
  };

  return (
    <section id="home" className="relative flex min-h-[1000px] flex-col overflow-hidden bg-brand-dark pt-24">
      <div className="absolute inset-0">
        {slides.map((src, i) => (
          <motion.img
            key={src}
            src={src}
            alt=""
            className="absolute inset-0 h-full w-full object-cover"
            initial={false}
            animate={{ opacity: active === i ? 1 : 0 }}
            transition={{ duration: 1.2 }}
          />
        ))}
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(90deg, rgba(0,0,0,0.65) 0%, rgba(0,0,0,0.5) 20%, rgba(0,0,0,0.35) 35%, rgba(0,0,0,0.15) 55%, rgba(0,0,0,0.05) 75%)",
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-brand-dark via-transparent to-transparent" />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-7xl flex-1 flex-col justify-end px-6 pb-16 lg:px-10">
        <div className="grid gap-10 lg:grid-cols-[1.3fr_420px] lg:items-end">
          {/* Left column: headline + discover card */}
          <div>
            <motion.h1
              initial={{ opacity: 0, y: 40 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8 }}
              className="font-heading text-5xl leading-[1.05] text-white sm:text-6xl lg:text-7xl"
            >
              YOUR PERFECT
              <br />
              STAY BEGINS HERE
            </motion.h1>

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="mt-10 flex max-w-xl items-center gap-4 rounded-[32px] bg-brand-green/90 p-4 backdrop-blur-xl sm:p-5"
            >
              <button
                onClick={() => setPlayVideo(true)}
                className="relative flex h-20 w-28 flex-shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-white/10"
              >
                <img
                  src="/images/main-thumb-03-2.png"
                  alt="Discover The Royal Lush"
                  className="h-full w-full object-cover opacity-80"
                />
                <span className="absolute flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand-green shadow-lg transition-transform hover:scale-110">
                  <HiPlay />
                </span>
              </button>
              <div>
                <h3 className="font-heading text-lg text-white">Discover The Royal Lush</h3>
                <p className="mt-1 text-xs leading-relaxed text-white/70">
                  Take a closer look at our rooms, resort amenities and welcoming
                  atmosphere. Discover the perfect setting for your next getaway.
                </p>
              </div>
            </motion.div>
          </div>

          {/* Right column: icon row + tagline + reservation card */}
          <div>
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="mb-5 flex items-center justify-end gap-3"
            >
              {[HiOutlineKey, HiOutlineGlobeAlt, HiOutlinePaperAirplane].map((Icon, i) => (
                <span
                  key={i}
                  className="flex h-12 w-12 items-center justify-center rounded-full border border-white/30 text-xl text-white"
                >
                  <Icon />
                </span>
              ))}
            </motion.div>
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4 }}
              className="mb-6 text-right font-heading text-2xl text-white"
            >
              A World of Elegance, A Touch of Royalty
            </motion.p>

            <motion.form
              id="book"
              onSubmit={handleSubmit}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.8, delay: 0.3 }}
              className="scroll-mt-28 rounded-3xl bg-white p-7 shadow-2xl"
            >
              <h2 className="font-heading text-2xl text-brand-dark">Reserve Your Stay</h2>
              <div className="mt-6 grid grid-cols-2 gap-4">
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-text">
                    Check-in *
                  </span>
                  <input
                    type="date"
                    required
                    value={form.checkIn}
                    onChange={update("checkIn")}
                    className="rounded-lg border border-brand-dark/15 px-3 py-2.5 text-sm text-brand-dark outline-none focus:border-brand-green"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-text">
                    Check-out *
                  </span>
                  <input
                    type="date"
                    required
                    value={form.checkOut}
                    onChange={update("checkOut")}
                    className="rounded-lg border border-brand-dark/15 px-3 py-2.5 text-sm text-brand-dark outline-none focus:border-brand-green"
                  />
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-text">
                    Adults
                  </span>
                  <select
                    value={form.adults}
                    onChange={update("adults")}
                    className="rounded-lg border border-brand-dark/15 px-3 py-2.5 text-sm text-brand-dark outline-none focus:border-brand-green"
                  >
                    {Array.from({ length: 50 }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex flex-col gap-1.5">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-brand-text">
                    Children <span className="normal-case">below 10</span>
                  </span>
                  <select
                    value={form.children}
                    onChange={update("children")}
                    className="rounded-lg border border-brand-dark/15 px-3 py-2.5 text-sm text-brand-dark outline-none focus:border-brand-green"
                  >
                    {Array.from({ length: 51 }, (_, i) => i).map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <button
                type="submit"
                className="mt-5 w-full rounded-lg bg-brand-dark px-6 py-3.5 text-sm font-semibold text-white transition-transform hover:scale-[1.02] hover:bg-brand-green"
              >
                CHECK AVAILABILITY
              </button>
            </motion.form>
          </div>
        </div>
      </div>

      <motion.div
        animate={{ y: [0, 10, 0] }}
        transition={{ repeat: Infinity, duration: 2 }}
        className="relative z-10 pb-6 text-center text-xs tracking-[0.3em] text-white/70"
      >
        SCROLL DOWN
      </motion.div>

      <AnimatePresence>
        {playVideo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 p-6"
            onClick={() => setPlayVideo(false)}
          >
            <button
              className="absolute right-6 top-6 text-4xl text-white"
              onClick={() => setPlayVideo(false)}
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
