import { motion } from "framer-motion";
import { Link } from "react-router-dom";

const packages = [1, 2, 3].map((n) => ({
  id: n,
  title: "Wedding Venue Package",
  sub: "(1-3 Days)",
  img: "/images/pexels-thevisionaryvows-32994497-scaled.jpg",
}));

export default function BanquetSection() {
  return (
    <section id="banquet" className="bg-white py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-brand-green">
            Banquet &amp; Wedding Venues
          </p>
          <h2 className="font-heading text-4xl text-brand-dark sm:text-5xl">
            Celebrate Your Special Moments
          </h2>
        </motion.div>

        <div className="mt-14 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
          {packages.map((pkg, i) => (
            <motion.div
              key={pkg.id}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.1 }}
            >
              <Link
                to="/banquet-wedding"
                className="group relative block h-96 overflow-hidden rounded-2xl"
              >
                <img
                  src={pkg.img}
                  alt={pkg.title}
                  className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6">
                  <h3 className="font-heading text-xl text-white">
                    {pkg.title} <span className="block text-sm font-normal text-white/80">{pkg.sub}</span>
                  </h3>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link
            to="/banquet-wedding"
            className="inline-block rounded-full border-2 border-brand-dark px-8 py-3.5 text-sm font-semibold text-brand-dark transition-colors hover:bg-brand-dark hover:text-white"
          >
            DISCOVER BANQUET &amp; WEDDING
          </Link>
        </div>
      </div>
    </section>
  );
}
