import { container, greenButton } from "./shared";
import { RollText } from "../ui/ButtonParts";

/** Forest-green call-to-action band framed by scattered venue photos. */
export default function CelebrationCTA() {
  return (
    <section className="relative overflow-hidden bg-[#314a35] py-20 lg:h-[643px] lg:py-0">
      <div aria-hidden className="pointer-events-none absolute inset-0 hidden xl:block">
        <img
          src="/images/boutique-hotel-cta-4.jpg"
          alt=""
          loading="lazy"
          className="absolute left-[calc(50%-648px)] top-[41px] h-[150px] w-[150px] object-cover"
        />
        <img
          src="/images/boutique-hotel-cta-3.jpg"
          alt=""
          loading="lazy"
          className="absolute left-[calc(50%-620px)] top-[353px] h-[190px] w-[280px] object-cover"
        />
        <img
          src="/images/boutique-hotel-cta-1.jpg"
          alt=""
          loading="lazy"
          className="absolute left-[calc(50%+346px)] top-[77px] h-[320px] w-[280px] object-cover"
        />
        <img
          src="/images/boutique-hotel-cta-2.jpg"
          alt=""
          loading="lazy"
          className="absolute left-[calc(50%+355px)] top-[466px] h-[120px] w-[120px] object-cover"
        />
      </div>

      <div className={`${container} relative text-center lg:pt-[150px]`}>
        <img
          src="/images/boutique-hero-shape-1.svg"
          alt=""
          aria-hidden
          loading="lazy"
          className="mx-auto h-auto w-[300px] max-w-full sm:w-[509px]"
        />
        <h2 className="mt-5 font-heading text-[40px] leading-[1.3] text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.35)] sm:text-6xl lg:mt-5 lg:text-[80px] lg:leading-[104px]">
          Unforgettable Celebration
        </h2>
        <p className="mt-3 font-heading text-2xl leading-[1.2] text-white lg:mt-2.5 lg:text-[32px]">
          Beautiful Moments, Perfectly Celebrated
        </p>
        <div
          aria-hidden
          className="mx-auto mt-8 h-px max-w-[446px] bg-[linear-gradient(to_right,rgba(255,255,255,0)_0%,rgba(255,255,255,0.1)_25%,rgba(255,255,255,0.2)_50%,rgba(255,255,255,0.1)_75%,rgba(255,255,255,0)_100%)] lg:mt-[42px]"
        />
        <div className="mt-10 flex flex-col items-center justify-center gap-6 sm:flex-row sm:gap-[41px]">
          <p className="max-w-[226px] text-lg leading-[18px] text-white/70 sm:text-left">Custom Event Packages Available</p>
          <a href="tel:+919153989089" className={`${greenButton} h-[52px] leading-4 tracking-[0.96px]`}>
            <RollText>Enquire now</RollText>
          </a>
        </div>
      </div>
    </section>
  );
}
