import { motion, useReducedMotion } from "framer-motion";

export default function PoolBanner() {
  const reduceMotion = useReducedMotion();
  return (
    <section
      className="relative flex min-h-[340px] items-center justify-center overflow-hidden bg-brand-dark bg-cover bg-center px-4 py-16 sm:min-h-[420px] sm:px-[15px] lg:h-[500px]"
      style={{ backgroundImage: "url('/images/main-thumb-02.png')" }}
    >
      <div className="absolute inset-0 bg-black/40" aria-hidden />
      <motion.h1
        initial={reduceMotion ? false : { opacity: 0, y: 40 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1, ease: "easeOut" }}
        className="relative mx-auto max-w-[1058px] text-center font-heading text-[44px] leading-[1.2] text-white sm:text-[72px] lg:text-[120px] lg:leading-[145px]"
      >
        RELAX &amp; REFRESH BY THE POOL
      </motion.h1>
    </section>
  );
}
