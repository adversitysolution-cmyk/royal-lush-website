import { motion } from "framer-motion";
import { Link } from "react-router-dom";

export default function PageHero({ eyebrow, title, crumb, bg = "/images/sidebar-01.png" }) {
  return (
    <section
      className="relative flex min-h-[55vh] items-center overflow-hidden bg-brand-dark pt-24"
      style={{
        backgroundImage: `url('${bg}')`,
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      <div className="absolute inset-0 bg-gradient-to-b from-black/70 via-black/50 to-brand-dark" />
      <div className="relative z-10 mx-auto w-full max-w-7xl px-6 py-16 text-center lg:px-10">
        <motion.p
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-3 text-xs font-semibold uppercase tracking-[0.3em] text-brand-gold"
        >
          {eyebrow}
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="font-heading text-4xl text-white sm:text-5xl lg:text-6xl"
        >
          {title}
        </motion.h1>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.3 }}
          className="mt-5 flex items-center justify-center gap-2 text-sm text-white/70"
        >
          <Link to="/" className="hover:text-brand-gold">
            Home
          </Link>
          <span>/</span>
          <span className="text-brand-gold">{crumb}</span>
        </motion.div>
      </div>
    </section>
  );
}
