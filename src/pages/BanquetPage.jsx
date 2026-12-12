import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { HiOutlineSparkles, HiOutlineCalendarDays, HiOutlineClipboardDocumentList } from "react-icons/hi2";
import PageHero from "../components/PageHero";

const services = [
  {
    icon: HiOutlineSparkles,
    title: "Wedding Packages",
    items: ["Wedding Celebration", "Reception & Engagement Events", "Custom Event Arrangements"],
  },
  {
    icon: HiOutlineCalendarDays,
    title: "Event Hosting",
    items: ["Banquet Hall Enquiries", "Wedding & Reception Celebrations", "Corporate & Family Gatherings"],
  },
  {
    icon: HiOutlineClipboardDocumentList,
    title: "Celebration Plan",
    items: ["Discuss Your Event Date", "Check Venue Availability", "Enquire About Pricing and Details"],
  },
];

const gallery = [
  "/images/boutique-hotel-tab-1-1.jpg",
  "/images/boutique-hotel-tab-2-1.jpg",
  "/images/boutique-hotel-tab-3-1.jpg",
  "/images/boutique-hotel-tab-4-1.jpg",
];

export default function BanquetPage() {
  const [range, setRange] = useState({ start: "", end: "" });

  return (
    <>
      <PageHero
        eyebrow="Weddings & Celebration Venues"
        title="Celebrate Your Special Moments in Timeless Elegance"
        crumb="Banquet & Wedding"
        bg="/images/pexels-thevisionaryvows-32994497-scaled.jpg"
      />

      <section className="bg-white py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mx-auto max-w-3xl text-center"
          >
            <p className="text-brand-text">
              Make every celebration unforgettable at The Royal Lush, Patratu. From beautiful
              weddings and grand receptions to family gatherings and special occasions,
              discover a welcoming setting for moments that deserve to be cherished.
            </p>
          </motion.div>

          <div className="mt-16 grid gap-10 lg:grid-cols-[1.3fr_1fr]">
            <motion.div
              initial={{ opacity: 0, x: -30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              className="overflow-hidden rounded-3xl"
            >
              <img
                src="/images/boutique-hotel-hero-1.png"
                alt="Wedding venue at The Royal Lush"
                className="h-full w-full object-cover"
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.7 }}
              className="rounded-3xl bg-brand-green p-8 text-white"
            >
              <h3 className="font-heading text-2xl">Wedding Venue Package (1-3 Days)</h3>
              <p className="mt-2 text-sm text-white/70">From</p>
              <p className="font-heading text-3xl text-brand-gold">
                ₹3,50,000 <span className="text-sm text-white/70">/ 1 Day Group Package</span>
              </p>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  alert(
                    `Checking banquet availability:\n${range.start || "—"} to ${range.end || "—"}`
                  );
                }}
                className="mt-8"
              >
                <h4 className="font-heading text-base">Check Banquet Availability</h4>
                <div className="mt-4 flex flex-col gap-4">
                  <label className="flex flex-col gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-white/70">
                      Event Start Date *
                    </span>
                    <input
                      type="date"
                      required
                      value={range.start}
                      onChange={(e) => setRange((r) => ({ ...r, start: e.target.value }))}
                      className="rounded-lg bg-white/10 px-4 py-3 text-sm outline-none ring-1 ring-white/20 [color-scheme:dark]"
                    />
                  </label>
                  <label className="flex flex-col gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wider text-white/70">
                      End Date (Exclusive) *
                    </span>
                    <input
                      type="date"
                      required
                      value={range.end}
                      onChange={(e) => setRange((r) => ({ ...r, end: e.target.value }))}
                      className="rounded-lg bg-white/10 px-4 py-3 text-sm outline-none ring-1 ring-white/20 [color-scheme:dark]"
                    />
                  </label>
                  <p className="text-xs text-white/60">
                    Select your event date range, then check venue availability. For a one-day
                    event, choose the following date as the exclusive end date.
                  </p>
                  <button
                    type="submit"
                    className="rounded-lg bg-white px-6 py-3.5 text-sm font-semibold text-brand-dark transition-transform hover:scale-105"
                  >
                    Book Venue
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        </div>
      </section>

      <section className="bg-brand-cream py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-brand-green">
              Our Services & Facilities
            </p>
            <h2 className="font-heading text-4xl text-brand-dark sm:text-5xl">
              Discover Elegant Venues &amp; Arrangements
            </h2>
          </motion.div>

          <div className="mt-14 grid gap-8 sm:grid-cols-3">
            {services.map((s, i) => (
              <motion.div
                key={s.title}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.15, duration: 0.6 }}
                className="rounded-2xl bg-white p-8"
              >
                <s.icon className="text-3xl text-brand-green" />
                <h3 className="mt-4 font-heading text-xl text-brand-dark">{s.title}</h3>
                <ul className="mt-4 flex flex-col gap-2">
                  {s.items.map((it) => (
                    <li key={it} className="text-sm text-brand-text">
                      • {it}
                    </li>
                  ))}
                </ul>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-white py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-brand-green">
              Easy Event Planning
            </p>
            <h2 className="font-heading text-4xl text-brand-dark sm:text-5xl">
              Celebrate Beautifully, Celebrate Together
            </h2>
          </motion.div>

          <div className="mt-14 grid grid-cols-2 gap-5 lg:grid-cols-4">
            {gallery.map((img, i) => (
              <motion.div
                key={img}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.5 }}
                className="aspect-[3/4] overflow-hidden rounded-2xl"
              >
                <img src={img} alt="" className="h-full w-full object-cover" />
              </motion.div>
            ))}
          </div>

          <div className="mt-14 text-center">
            <Link
              to="/contact"
              className="inline-block rounded-full bg-brand-dark px-10 py-4 text-sm font-semibold text-white transition-transform hover:scale-105"
            >
              ENQUIRE ABOUT YOUR EVENT
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
