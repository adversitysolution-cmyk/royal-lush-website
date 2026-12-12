import { motion } from "framer-motion";

export default function CTASection() {
  return (
    <section
      className="relative bg-fixed bg-cover bg-center py-32"
      style={{ backgroundImage: "url('/images/sidebar-02.png')" }}
    >
      <div className="absolute inset-0 bg-brand-dark/80" />
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.7 }}
        className="relative z-10 mx-auto max-w-2xl px-6 text-center"
      >
        <p className="mb-3 font-semibold uppercase tracking-[0.2em] text-brand-gold">
          Book Your Stay at The Royal Lush
        </p>
        <h2 className="font-heading text-4xl text-white sm:text-5xl">
          Reserve Your Perfect Stay Today
        </h2>
        <p className="mt-5 text-white/70">
          Experience comfort, warm hospitality and a relaxing atmosphere at The Royal Lush.
          Plan your stay with us and make every moment truly memorable.
        </p>
        <a
          href="#book"
          className="mt-8 inline-block rounded-full bg-white px-10 py-4 text-sm font-semibold tracking-wide text-brand-dark transition-transform hover:scale-105"
        >
          BOOK YOUR STAY
        </a>
      </motion.div>
    </section>
  );
}
