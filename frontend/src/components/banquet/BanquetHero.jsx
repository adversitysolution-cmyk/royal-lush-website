import { motion, useReducedMotion } from "framer-motion";
import { PiArrowUpRight } from "react-icons/pi";
import { container, greenButton } from "./shared";
import { RollText, SwapIcon } from "../ui/ButtonParts";

/**
 * Forest-green hero with the arched venue photo overlapping into the cream band
 * below it, as on theroyallush.com/banquet-wedding.
 */
export default function BanquetHero() {
  const reduceMotion = useReducedMotion();
  const rise = (delay = 0) =>
    reduceMotion
      ? {}
      : {
          initial: { opacity: 0, y: 40 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 0.9, delay, ease: [0.22, 1, 0.36, 1] },
        };

  return (
    <>
      <section className="relative overflow-hidden bg-[#314a35] pb-[calc((100vw-32px)*0.3+80px)] pt-20 sm:pb-[calc(min(100vw-48px,1290px)*0.3+100px)] lg:pb-[calc(min(100vw-48px,1290px)*0.3+120px)] lg:pt-[200px] xl:pt-[270px]">
        {/* Decorative sparkles + tilted photo cards (wide screens only) */}
        <div aria-hidden className="pointer-events-none absolute inset-0 hidden xl:block">
          <img
            src="/images/boutique-hero-shape-2.svg"
            alt=""
            className="absolute left-[calc(50%+387px)] top-[170px] h-[130px] w-[136px] xl:top-[240px]"
          />
          <img
            src="/images/boutique-hotel-hero-1.png"
            alt=""
            className="absolute left-[calc(50%-833px)] top-[300px] h-[274px] w-[236px] xl:top-[371px]"
          />
          <img
            src="/images/boutique-hotel-hero-2.png"
            alt=""
            className="absolute left-[calc(50%+342px)] top-[700px] h-[274px] w-[236px] xl:top-[774px]"
          />
          <img
            src="/images/boutique-hero-shape-3.svg"
            alt=""
            className="absolute left-[calc(50%-584px)] top-[920px] h-[131px] w-[131px] xl:top-[1001px]"
          />
        </div>

        <div className={`${container} relative text-center`}>
          <img
            src="/images/boutique-hero-shape-1.svg"
            alt=""
            aria-hidden
            className="mx-auto h-auto w-[300px] max-w-full sm:w-[509px]"
          />
          <motion.h1
            {...rise()}
            className="mx-auto mt-5 max-w-[1071px] font-heading text-[42px] leading-[1.1] text-white sm:text-[64px] lg:mt-[30px] lg:text-[84px] xl:text-[104px]"
          >
            Celebrate Your Special Moments In Timeless Elegance
          </motion.h1>
          <motion.p
            {...rise(0.15)}
            className="mx-auto mt-6 text-base leading-[1.66] text-white/70 sm:text-lg lg:mt-[30px]"
          >
            Make every celebration unforgettable at The Royal Lush, Patratu. From beautiful weddings and grand
            receptions to family gatherings and special occasions, discover a welcoming setting for moments that
            deserve to be cherished.
          </motion.p>
          <motion.div {...rise(0.3)} className="mt-10 lg:mt-[60px]">
            <a href="#banquet-packages" className={`${greenButton} h-14 leading-4 tracking-[0.96px]`}>
              <RollText>Explore Banquet &amp; Wedding</RollText>
              <SwapIcon icon={PiArrowUpRight} diagonal className="text-lg" />
            </a>
          </motion.div>
        </div>
      </section>

      {/* Arched venue photo overlapping the hero, on the cream band */}
      <section aria-label="Venue preview" className="flow-root bg-[#fcf7e1]">
        <div className={`${container} relative z-10`}>
          <img
            src="/images/boutique-hero-image-big.webp"
            alt="Sunlit poolside courtyard with arched windows at The Royal Lush"
            width="1290"
            height="678"
            className="-mt-[calc((100vw-32px)*0.3)] h-auto w-full sm:-mt-[calc(min(100vw-48px,1290px)*0.3)]"
          />
          <img
            src="/images/boutique-hotel-hero-3.png"
            alt=""
            aria-hidden
            width="210"
            height="210"
            className="relative mx-auto -mt-[50px] h-[120px] w-[120px] sm:-mt-[70px] sm:h-[170px] sm:w-[170px] lg:-mt-[85px] lg:h-[210px] lg:w-[210px]"
          />
        </div>
      </section>
    </>
  );
}
