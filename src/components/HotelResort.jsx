import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { HiOutlineHome, HiOutlineHeart, HiArrowRight } from "react-icons/hi2";

export default function HotelResort() {
  return (
    <section className="relative overflow-hidden bg-white py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7 }}
          className="mx-auto max-w-3xl text-center"
        >
          <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-brand-green">
            Hotel &amp; Resort
          </p>
          <h2 className="font-heading text-4xl leading-tight text-brand-green sm:text-5xl">
            Experience Comfort &amp; Luxury with Memories Made at The Royal Lush
          </h2>
        </motion.div>

        <div className="relative mt-20 grid gap-10 lg:grid-cols-[0.9fr_1.1fr] lg:items-end">
          <div className="relative">
            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              className="relative overflow-hidden rounded-3xl"
            >
              <img
                src="/images/WhatsApp-Image-2026-08-31-at-3.38.27-PM-2.jpeg"
                alt="Family at The Royal Lush"
                className="h-96 w-full object-cover"
              />
              <div className="absolute left-5 top-5 flex flex-col gap-2">
                <span className="flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-xs font-semibold text-brand-dark shadow">
                  <HiOutlineHome className="text-brand-green" /> Comfortable Stays
                </span>
                <span className="flex items-center gap-2 rounded-full bg-white/90 px-4 py-2 text-xs font-semibold text-brand-dark shadow">
                  <HiOutlineHeart className="text-brand-green" /> Warm Hospitality
                </span>
              </div>
            </motion.div>

            <motion.img
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.2 }}
              src="/images/WhatsApp-Image-2026-08-31-at-3.38.28-PM-1-1.jpeg"
              alt="The Royal Lush signage"
              className="absolute -right-6 -top-10 hidden h-56 w-56 rounded-2xl border-8 border-white object-cover shadow-xl sm:block lg:-right-10"
            />

            <motion.div
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7, delay: 0.3 }}
              className="relative z-10 -mt-16 ml-6 max-w-xs rounded-2xl bg-brand-cream p-7 shadow-xl sm:ml-10"
            >
              <span className="text-3xl">🪵</span>
              <h3 className="mt-3 font-heading text-xl text-brand-dark">A Stay to Remember</h3>
              <p className="mt-2 text-sm text-brand-text">
                Relax in comfort and enjoy a welcoming atmosphere, thoughtfully designed to
                make every stay special.
              </p>
              <Link
                to="/accommodations/rooms-suites"
                className="mt-4 inline-flex items-center gap-1 text-xs font-semibold uppercase tracking-wider text-brand-green"
              >
                Explore More <span aria-hidden>→</span>
              </Link>
            </motion.div>
          </div>

          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7, delay: 0.2 }}
          >
            <h3 className="font-heading text-3xl text-brand-dark">Moments Worth Cherishing</h3>
            <p className="mt-4 text-brand-text">
              From relaxing getaways to memorable family gatherings, The Royal Lush offers a
              welcoming setting for comfort, connection, and unforgettable moments.
            </p>
            <Link
              to="/about"
              className="mt-6 inline-flex items-center gap-3 rounded-full bg-brand-dark px-7 py-3.5 text-sm font-semibold text-white transition-transform hover:scale-105"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20">
                <HiArrowRight />
              </span>
              DISCOVER MORE
            </Link>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
