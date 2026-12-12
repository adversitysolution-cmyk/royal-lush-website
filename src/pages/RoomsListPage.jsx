import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import PageHero from "../components/PageHero";
import { rooms } from "../data/rooms";

export default function RoomsListPage() {
  return (
    <>
      <PageHero eyebrow="Accommodations" title="Rooms & Suites" crumb="Rooms & Suites" />

      <section className="bg-brand-cream py-24">
        <div className="mx-auto max-w-7xl px-6 lg:px-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="mx-auto max-w-2xl text-center"
          >
            <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-brand-green">
              Explore Our Rooms
            </p>
            <h2 className="font-heading text-4xl text-brand-dark sm:text-5xl">
              Comfortable Stays for Every Guest
            </h2>
          </motion.div>

          <div className="mt-14 grid gap-8 lg:grid-cols-3">
            {rooms.map((room, i) => (
              <motion.div
                key={room.slug}
                initial={{ opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.1, duration: 0.6 }}
                className="group overflow-hidden rounded-3xl bg-white shadow-lg transition-shadow hover:shadow-2xl"
              >
                <div className="relative h-64 overflow-hidden">
                  <img
                    src={room.cover}
                    alt={room.name}
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <div className="absolute left-4 top-4 flex gap-2">
                    <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-brand-dark">
                      {room.type}
                    </span>
                    <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-brand-dark">
                      {room.guests}
                    </span>
                  </div>
                </div>
                <div className="p-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-brand-green">
                    From ₹{room.price} / Night
                  </p>
                  <h3 className="mt-2 font-heading text-2xl text-brand-dark">{room.name}</h3>
                  <p className="mt-2 text-sm text-brand-text">{room.desc}</p>
                  <Link
                    to={`/accommodation/${room.slug}`}
                    className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-brand-green transition-colors hover:text-brand-dark"
                  >
                    EXPLORE NOW <span aria-hidden>→</span>
                  </Link>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
