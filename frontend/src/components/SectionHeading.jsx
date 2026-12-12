import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";

function Word({ children, progress, range }) {
  const opacity = useTransform(progress, range, [0.22, 1]);
  return (
    <span className="relative inline-block">
      <motion.span style={{ opacity }}>{children}</motion.span>
    </span>
  );
}

/**
 * Heading that fills word by word as it scrolls into view, as on theroyallush.com.
 * `lines` is an array of strings; each starts on a new line at large sizes.
 */
export function RevealText({ lines, className = "" }) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 0.9", "start 0.35"] });
  const words = lines.flatMap((line, li) => line.split(" ").map((w, wi) => ({ w, li, wi })));
  const total = words.length;

  return (
    <h2 ref={ref} className={className}>
      {lines.map((line, li) => (
        <span key={li} className="block">
          {words
            .filter((x) => x.li === li)
            .map((x) => {
              const i = words.indexOf(x);
              const content = (
                <>
                  {x.w}
                  {x.wi < line.split(" ").length - 1 ? " " : ""}
                </>
              );
              return reduceMotion ? (
                <span key={i}>{content}</span>
              ) : (
                <Word key={i} progress={scrollYProgress} range={[i / total, (i + 1) / total]}>
                  {content}
                </Word>
              );
            })}{" "}
        </span>
      ))}
    </h2>
  );
}

export default function SectionHeading({
  eyebrow,
  lines,
  align = "center",
  light = false,
  shape = true,
  pill = false,
  className = "",
}) {
  const centered = align === "center";
  if (pill) {
    return (
      <div className={`${centered ? "text-center" : ""} ${className}`}>
        <p
          className={`inline-block border px-5 py-[11px] text-base font-medium uppercase leading-4 tracking-[0.96px] ${
            light ? "border-white/20 text-brand-secondary" : "border-black/10 text-brand-secondary"
          }`}
        >
          {eyebrow}
        </p>
        <RevealText
          lines={lines}
          className={`mt-1.5 font-heading text-[36px] leading-[1.2] sm:text-5xl lg:text-[60px] lg:leading-[78px] ${
            light ? "text-white" : "text-brand-heading"
          }`}
        />
      </div>
    );
  }
  return (
    <div className={`${centered ? "text-center" : ""} ${className}`}>
      {shape && (
        <img
          src="/images/about_shape.webp"
          alt=""
          aria-hidden
          className={`mb-6 h-[50px] w-[41px] ${centered ? "mx-auto" : ""} ${light ? "brightness-0 invert" : ""}`}
        />
      )}
      {eyebrow && (
        <p className={`text-base font-medium uppercase leading-4 tracking-[0.96px]${light ? "text-white" : "text-brand-dark"}`}>{eyebrow}</p>
      )}
      <RevealText
        lines={lines}
        className={`mt-2.5 font-heading text-[36px] leading-[1.2] sm:text-5xl lg:text-[60px] lg:leading-[78px] ${
          light ? "text-white" : "text-brand-heading"
        }`}
      />
    </div>
  );
}
