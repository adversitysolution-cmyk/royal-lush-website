import { useId, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { RevealText } from "../SectionHeading";
import Eyebrow from "./Eyebrow";

const points = [
  {
    title: "01. Relax & Unwind",
    desc: "Take a refreshing break from your daily routine and enjoy peaceful moments by the swimming pool in a relaxing resort atmosphere.",
  },
  {
    title: "02. Refreshing Pool Experience",
    desc: "Enjoy a refreshing swim and make the most of your leisure time in a comfortable and welcoming poolside setting.",
  },
  {
    title: "03. Fun with Family & Friends",
    desc: "Spend quality time with your loved ones and create memorable moments while enjoying your poolside visit.",
  },
  {
    title: "04. Your Leisure, Your Way",
    desc: "Whether you want to swim, unwind beside the water or simply enjoy a peaceful break, make your poolside time truly special.",
  },
];

const avatars = [
  "/images/city-tour-experience-avater-3.png",
  "/images/hotel-reservation-why-safar-avatar-2.png",
  "/images/city-tour-experience-avater-2.png",
];

export default function PoolExperience() {
  const [open, setOpen] = useState(0);
  const reduceMotion = useReducedMotion();
  const baseId = useId();

  return (
    <section className="px-4 pb-24 sm:px-[15px] lg:pb-[140px] lg:pt-[18px]">
      <div className="mx-auto grid max-w-[1290px] gap-12 lg:grid-cols-2 wide:grid-cols-[684px_minmax(0,1fr)] wide:gap-20">
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, x: -40 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.9, ease: "easeOut" }}
          className="relative min-h-[420px] overflow-hidden sm:min-h-[560px] lg:min-h-[630px]"
        >
          <img
            src="/images/WhatsApp-Image-2026-08-31-at-3.38.26-PM.jpeg"
            alt="The outdoor swimming pool at The Royal Lush, Patratu"
            loading="lazy"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div className="absolute bottom-4 left-4 bg-white p-6 sm:bottom-[23px] sm:left-6">
            <div className="flex items-center">
              {avatars.map((a) => (
                <img
                  key={a}
                  src={a}
                  alt=""
                  loading="lazy"
                  className="-mr-[3px] h-[51px] w-[51px] rounded-full border-2 border-white object-cover"
                />
              ))}
              <img
                src="/images/city-tour-experience-avater-1.png"
                alt="2M+"
                loading="lazy"
                className="h-14 w-14 rounded-full"
              />
            </div>
            <p className="mt-2.5 text-base leading-[26.56px] text-[rgba(54,38,24,0.8)]">Happy Customers Nationwide</p>
          </div>
        </motion.div>

        <div className="min-w-0">
          <Eyebrow>Your Poolside Experience</Eyebrow>
          <RevealText
            lines={["REFRESH YOURSELF", "BY THE POOL"]}
            className="mt-2 font-heading text-[36px] leading-[1.2] text-brand-heading sm:text-5xl wide:text-[60px] wide:leading-[78px]"
          />

          <div className="mt-8 lg:mt-10">
            {points.map((p, i) => {
              const isOpen = open === i;
              const last = i === points.length - 1;
              return (
                <div key={p.title}>
                  <h3 className="border-x border-t border-brand-border">
                    <button
                      type="button"
                      id={`${baseId}-t${i}`}
                      aria-expanded={isOpen}
                      aria-controls={`${baseId}-p${i}`}
                      onClick={() => setOpen(isOpen ? -1 : i)}
                      className={`w-full px-6 py-[22px] text-left font-heading text-xl leading-[28.8px] text-brand-heading transition-colors hover:text-brand-dark sm:px-8 sm:text-2xl ${
                        last && !isOpen ? "border-b border-brand-border" : ""
                      }`}
                    >
                      {p.title}
                    </button>
                  </h3>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        id={`${baseId}-p${i}`}
                        role="region"
                        aria-labelledby={`${baseId}-t${i}`}
                        initial={reduceMotion ? false : { height: 0 }}
                        animate={{ height: "auto" }}
                        exit={reduceMotion ? { height: 0, transition: { duration: 0 } } : { height: 0 }}
                        transition={{ duration: 0.35, ease: "easeInOut" }}
                        className={`overflow-hidden border-x border-brand-border ${last ? "border-b" : ""}`}
                      >
                        <p className="pb-6 pl-6 pr-6 text-lg leading-[29.88px] text-[rgba(54,38,24,0.7)] sm:pl-8 sm:pr-[23px]">
                          {p.desc}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
