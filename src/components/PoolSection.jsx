import { useState } from "react";
import { motion } from "framer-motion";
import { Link } from "react-router-dom";
import { HiOutlineHeart } from "react-icons/hi";
import { HiOutlineUserGroup, HiOutlineMapPin } from "react-icons/hi2";

const pools = [
  {
    title: "Daily Swimming",
    img: "/images/classic-rectangle-pools1-1.jpg",
    tag: "50 Persons",
    price: "₹500 / adult / day · ₹400 / child / day",
  },
  {
    title: "Pool Parties",
    img: "/images/69b1dce7fe62ffb19c99850d_1773264025308-1.jpg",
    tag: "Group package",
    price: "₹25,000",
  },
];

function PoolCard({ p }) {
  const [liked, setLiked] = useState(false);
  return (
    <div className="overflow-hidden rounded-2xl bg-white">
      <div className="flex items-start justify-between p-6 pb-4">
        <div>
          <h3 className="font-heading text-xl text-brand-dark">{p.title}</h3>
          <p className="mt-2 flex items-center gap-2 text-sm text-brand-text">
            <HiOutlineUserGroup className="text-brand-green" /> {p.tag}
          </p>
          <p className="mt-1 flex items-center gap-2 text-sm text-brand-text">
            <HiOutlineMapPin className="text-brand-green" /> Industrial Area, Patratu, Jharkhand - 829119
          </p>
        </div>
        <button
          onClick={() => setLiked((v) => !v)}
          aria-label="Add to wishlist"
          className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-brand-cream transition-colors ${liked ? "text-red-500" : "text-brand-dark"}`}
        >
          <HiOutlineHeart className={liked ? "fill-current" : ""} />
        </button>
      </div>

      <Link to="/swimming-pool" className="group relative block h-64 overflow-hidden">
        <img
          src={p.img}
          alt={p.title}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        <span className="absolute bottom-4 left-4 rounded-full bg-white px-4 py-2 text-sm font-semibold text-brand-dark">
          From {p.price}
        </span>
      </Link>
    </div>
  );
}

export default function PoolSection() {
  return (
    <section id="pools" className="bg-brand-dark py-28">
      <div className="mx-auto max-w-7xl px-6 lg:px-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-brand-gold">
            Discover Our Pools
          </p>
          <h2 className="font-heading text-4xl text-white sm:text-5xl">
            Swimming Pool &amp; Relaxation
          </h2>
        </motion.div>

        <div className="mt-14 grid gap-8 sm:grid-cols-2">
          {pools.map((p, i) => (
            <motion.div
              key={p.title}
              initial={{ opacity: 0, y: 40 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: i * 0.15 }}
            >
              <PoolCard p={p} />
            </motion.div>
          ))}
        </div>

        <div className="mt-12 text-center">
          <Link
            to="/swimming-pool"
            className="inline-block rounded-full border-2 border-white px-8 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white hover:text-brand-dark"
          >
            DISCOVER OUR POOLS
          </Link>
        </div>
      </div>
    </section>
  );
}
