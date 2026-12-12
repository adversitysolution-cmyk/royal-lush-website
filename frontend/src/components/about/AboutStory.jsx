import { useRef } from "react";
import { Link } from "react-router-dom";
import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { HiArrowUpRight } from "react-icons/hi2";
import { RollText, SwapIcon } from "../ui/ButtonParts";

function MarqueeItem() {
  return (
    <span className="mr-8 flex shrink-0 items-center gap-8 md:mr-[65px] md:gap-[65px]">
      <img src="/images/about-marquee-star.svg" alt="" className="h-auto w-12 md:w-[95px]" />
      <span className="whitespace-nowrap font-heading text-[64px] uppercase leading-[1.66] text-brand-green md:text-[136px]">
        <span className="text-transparent [-webkit-text-stroke:1.5px_rgba(61,55,41,0.15)]">Let’s Meet With </span>
        The Royal Lush
      </span>
    </span>
  );
}

/** One half-circle shape that slides in from the side as the row scrolls into view. */
function SlideShape({ src, from, progress, reduceMotion }) {
  const x = useTransform(progress, [0, 1], [from, 0]);
  return (
    <motion.img
      src={src}
      alt=""
      width={200}
      height={654}
      loading="lazy"
      style={reduceMotion ? undefined : { x }}
      className="hidden h-auto w-full self-start md:block"
    />
  );
}

export default function AboutStory() {
  const rowRef = useRef(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: rowRef, offset: ["start end", "start start"] });

  return (
    <section className="overflow-hidden bg-white px-4 pb-24 pt-16 sm:px-[15px] lg:pb-[140px] lg:pt-[100px]">
      {/* Scrolling title strip (decorative) */}
      <div className="mx-auto max-w-[1410px] overflow-hidden" aria-hidden>
        <div className="flex w-max motion-safe:animate-[marquee_37s_linear_infinite]">
          <MarqueeItem />
          <MarqueeItem />
          <MarqueeItem />
          <MarqueeItem />
        </div>
      </div>

      {/* Half-circle shapes around the resort photo */}
      <div
        ref={rowRef}
        className="mx-auto mt-4 grid max-w-[1410px] md:mt-[25px] md:grid-cols-[185fr_185fr_668fr_185fr_185fr]"
      >
        <SlideShape src="/images/about-halfcircle-shape-2.svg" from={-150} progress={scrollYProgress} reduceMotion={reduceMotion} />
        <SlideShape src="/images/about-halfcircle-shape-1.svg" from={-150} progress={scrollYProgress} reduceMotion={reduceMotion} />
        <img
          src="/images/circle-image.png"
          alt="The Royal Lush resort on its terraced hilltop at sunset"
          loading="lazy"
          className="mx-auto aspect-square w-full max-w-[668px] rounded-full object-cover"
        />
        <SlideShape src="/images/about-halfcircle-shape-3.svg" from={110} progress={scrollYProgress} reduceMotion={reduceMotion} />
        <SlideShape src="/images/about-halfcircle-shape-4.svg" from={130} progress={scrollYProgress} reduceMotion={reduceMotion} />
      </div>

      {/* Story copy */}
      <div className="relative mx-auto mt-12 max-w-[1410px] text-center md:mt-20">
        <img src="/images/vertical-border.svg" alt="" aria-hidden className="mx-auto h-10 w-px" />
        <p className="mt-[11px] text-base font-medium uppercase leading-4 tracking-[0.96px] text-brand-dark">
          Discover The Royal Lush
        </p>
        <h2 className="mt-[13px] font-heading text-[30px] uppercase leading-[1.25] text-brand-heading sm:max-[1319px]:text-5xl md:max-[1319px]:text-[60px] wide:text-[72px] wide:leading-[93.6px]">
          <span className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 md:gap-x-[27px] wide:-translate-x-[39px]">
            <img
              src="/images/story-shape-2.svg"
              alt=""
              aria-hidden
              className="h-12 w-12 md:h-[96px] md:w-[96px]"
            />
            Experience Luxury
          </span>
          <span className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 md:gap-x-[30px] wide:mt-[9px] wide:-translate-x-[262px]">
            <img
              src="/images/story-3.png"
              alt=""
              aria-hidden
              className="h-12 w-24 object-contain md:h-20 md:w-40"
            />
            And Comfort
          </span>
          <span className="mt-2 block wide:mt-[9px] wide:-translate-x-[34px]">
            ( At The Royal Lush )
          </span>
        </h2>
        <p className="mx-auto mt-6 max-w-[519px] text-lg leading-[30px] text-brand-text wide:absolute wide:left-[calc(50%+181px)] wide:top-[200px] wide:mt-0 wide:text-left">
          Discover a perfect blend of comfort, elegant stays and warm hospitality at The Royal Lush, Patratu.
        </p>
        <Link
          to="/accommodations/rooms-suites"
          style={{ "--expand-fill": "#041c00", "--expand-size": "56px", "--expand-inset": "11px", "--expand-text": "#fff" }}
          className="btn-expand group mt-8 inline-flex h-20 items-center gap-[30px] rounded-full border border-[#362618] bg-white pl-3 pr-[31px] text-lg font-medium leading-[18px] text-[#3d3729] wide:mt-[15px]"
        >
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-brand-dark text-xl text-white">
            <SwapIcon icon={HiArrowUpRight} diagonal />
          </span>
          <RollText>EXPLORE MORE</RollText>
        </Link>
      </div>
    </section>
  );
}
