import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { PiArrowLeft, PiArrowRight, PiStarFill } from "react-icons/pi";
import SectionHeading from "../SectionHeading";
import { container } from "./shared";

const reviews = [
  {
    name: "Lora Smithiy",
    role: "Zoom Tourist",
    img: "/images/mountain-testimonial-avatar-3.png",
    text: "An amazing journey filled with breathtaking sights and cultural experiences. Every detail was taken care of, making trip feel effortless.",
  },
  {
    name: "Stephen Robert",
    role: "Heritage Hunter",
    img: "/images/mountain-testimonial-avatar-2.png",
    text: "An amazing journey filled with breathtaking sights and cultural experiences. Every detail was taken care of, making trip feel effortless.",
  },
  {
    name: "Jhone Function",
    role: "Super Score",
    img: "/images/mountain-testimonial-avatar-1.png",
    text: "Every detail was taken care of, making trip feel effortless. An amazing journey filled with breathtaking sights and cultural experiences.",
  },
];

// Gold filigree frame corners: top-left, top-right, bottom-left, bottom-right.
const frame = [
  "left-0 top-0",
  "right-0 top-0 rotate-90",
  "left-0 bottom-0 -rotate-90",
  "right-0 bottom-0 rotate-180",
];

export default function BanquetTestimonials() {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = reviews.length;
  const go = (d) => setIndex((i) => (i + d + count) % count);

  useEffect(() => {
    if (reduceMotion || paused) return;
    const id = setInterval(() => setIndex((i) => (i + 1) % count), 3000);
    return () => clearInterval(id);
  }, [reduceMotion, paused, count]);

  const arrow =
    "flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-black/10 text-xl text-brand-heading transition-colors hover:bg-[#314a35] hover:text-white";

  return (
    <section className="overflow-hidden bg-white py-20 lg:py-[140px]">
      <div className={`${container} relative`}>
        {/* Gold ornamental frame around the heading and quote (md and up) */}
        <div aria-hidden className="pointer-events-none absolute inset-y-0 left-1/2 hidden w-[620px] -translate-x-1/2 md:block">
          {frame.map((pos) => (
            <img
              key={pos}
              src="/images/boutique-testimonial-shape.svg"
              alt=""
              loading="lazy"
              className={`absolute h-[220px] w-[220px] ${pos}`}
            />
          ))}
        </div>
        <SectionHeading pill eyebrow="What Our Client's Says" lines={["Client's Testimonial"]} className="relative [&>p]:bg-white" />

        <div
          className="relative mx-auto max-w-[870px]"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
          onFocus={() => setPaused(true)}
          onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && setPaused(false)}
        >
          <div
            className="mx-auto mt-[60px] flex justify-center gap-1 text-[32px] text-[#4c9a42]"
            role="img"
            aria-label="Rated 5 out of 5"
          >
            {Array.from({ length: 5 }).map((_, i) => (
              <PiStarFill key={i} aria-hidden />
            ))}
          </div>

          <div className="overflow-hidden" aria-roledescription="carousel" aria-label="Client testimonials">
            <div
              className={`flex ${reduceMotion ? "" : "transition-transform duration-1000 ease-in-out"}`}
              style={{ transform: `translateX(-${index * 100}%)` }}
              aria-live={paused ? "polite" : "off"}
            >
              {reviews.map((r, i) => (
                <figure
                  key={r.name}
                  role="group"
                  aria-roledescription="slide"
                  aria-label={`${i + 1} of ${count}`}
                  aria-hidden={i !== index}
                  className="w-full shrink-0 px-4 pt-10 text-center sm:px-[15px]"
                >
                  <blockquote className="font-heading text-2xl leading-[1.5] text-brand-heading md:text-[32px] md:leading-[48px]">
                    &ldquo;{r.text}&rdquo;
                  </blockquote>
                  <figcaption className="mt-10">
                    <img src={r.img} alt="" loading="lazy" className="mx-auto h-[60px] w-[60px] rounded-full object-cover" />
                    <p className="mt-3 font-heading text-[28px] leading-[48px] text-brand-heading md:text-[32px]">{r.name}</p>
                    <p className="text-lg leading-[29.88px] text-brand-text">{r.role}</p>
                  </figcaption>
                </figure>
              ))}
            </div>
          </div>

          <div className="mt-6 flex items-center justify-center gap-4 lg:absolute lg:-inset-x-[64px] lg:top-[250px] lg:mt-0 lg:justify-between">
            <button type="button" onClick={() => go(-1)} className={arrow} aria-label="Previous testimonial">
              <PiArrowLeft aria-hidden />
            </button>
            <button type="button" onClick={() => go(1)} className={arrow} aria-label="Next testimonial">
              <PiArrowRight aria-hidden />
            </button>
          </div>
        </div>

        <img
          src="/images/boutique-search-section-icon.svg"
          alt=""
          aria-hidden
          loading="lazy"
          className="relative mx-auto mt-10 h-6 w-[180px] md:mt-[61px]"
        />
      </div>
    </section>
  );
}
