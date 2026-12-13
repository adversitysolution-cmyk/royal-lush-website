import { useState } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import { A11y, Autoplay, Keyboard } from "swiper/modules";
import { PiMapPin, PiCaretLeft, PiCaretRight } from "react-icons/pi";
import "swiper/css";
import Eyebrow from "./Eyebrow";
import { usePublicData, formatRupees } from "../../lib/usePublicData";

/** Pool passes and party packages from the admin content manager. */
function poolCards(passes) {
  return passes.map((pass) => (pass.kind === "party"
    ? {
      title: pass.name,
      img: pass.image?.url,
      description: pass.description,
      price: (
        <>
          <span className="sr-only">Prices start at: </span>
          <span className="text-2xl text-brand-heading">{formatRupees(pass.flatPrice)}</span> <span className="text-base">Per Party</span>
        </>
      ),
    }
    : {
      title: pass.name,
      img: pass.image?.url,
      description: pass.description,
      price: <>{formatRupees(pass.adultPrice)} / adult / day · {formatRupees(pass.childPrice)} / child / day</>,
    }));
}

function PoolSlide({ p }) {
  return (
    <article className="relative h-[420px] sm:h-[460px] wide:h-[500px]">
      <div
        className="relative h-full overflow-hidden transition-[height,margin] duration-700 wide:mt-[50px] wide:h-[400px] wide:in-[.swiper-slide-active]:mt-0 wide:in-[.swiper-slide-active]:h-[500px]"
      >
        <img src={p.img} alt="" loading="lazy" className="h-full w-full object-cover" />
      </div>
      <div
        className="invisible absolute inset-x-3 bottom-3 origin-bottom scale-y-[0.6] bg-white p-5 opacity-0 transition-[opacity,scale,visibility] duration-500 sm:inset-x-8 sm:bottom-[33px] sm:p-8 in-[.swiper-slide-active]:visible in-[.swiper-slide-active]:scale-y-100 in-[.swiper-slide-active]:opacity-100"
      >
        <div className="flex flex-col gap-2 border-b border-brand-border pb-5 sm:flex-row sm:justify-between sm:gap-5">
          <div className="min-w-0 flex-1">
            <h3 className="font-heading text-[26px] leading-[42px] text-brand-heading sm:text-[28px]">
              <Link
                to="/contact"
                className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-left-bottom bg-no-repeat transition-[background-size] duration-300 hover:bg-[length:100%_1px]"
              >
                {p.title}
              </Link>
            </h3>
            <p className="mt-0.5 flex gap-2 text-base leading-[29.88px] text-brand-text sm:text-lg">
              <PiMapPin className="mt-[5px] shrink-0 text-xl" aria-hidden />
              Industrial Area Patratu Jharkhand - 829119
            </p>
          </div>
          <p className="shrink-0 font-heading text-lg leading-[29.88px] text-brand-text sm:max-w-[55%] sm:text-right">{p.price}</p>
        </div>
        {p.description && (
          <p className="pt-4 text-base leading-[26.56px] text-brand-text">{p.description}</p>
        )}
      </div>
    </article>
  );
}

export default function PoolSlider() {
  const { data, loading, failed, retry } = usePublicData("/api/v1/pool");
  const pools = data ? poolCards(data.passes) : [];
  // Swiper's centred loop needs more slides than are visible, so the list repeats.
  const slides = [...pools, ...pools, ...pools];
  const reduceMotion = useReducedMotion();
  const [swiper, setSwiper] = useState(null);
  const [current, setCurrent] = useState(0);

  return (
    <section className="overflow-hidden bg-[#362618] px-4 py-24 sm:px-[15px] lg:py-[140px]">
      <div className="flex flex-col items-center text-center">
        <Eyebrow light>Discover Our Pools</Eyebrow>
        <h2 className="mt-1.5 font-heading text-[36px] uppercase leading-[1.2] text-white sm:text-5xl lg:text-[60px] lg:leading-[78px]">
          Swimming Pool &amp; Relaxation
        </h2>
      </div>

      {loading && <p role="status" className="mt-10 text-center text-white">Loading pool details…</p>}
      {failed && (
        <div className="mt-10 text-center text-white">
          <p role="alert">Pool details are temporarily unavailable.</p>
          <button type="button" className="mt-2 underline" onClick={retry}>Try again</button>
        </div>
      )}
      {!loading && !failed && pools.length === 0 && <p className="mt-10 text-center text-white">Pool details will appear here soon.</p>}
      {pools.length > 0 && <>
      <div
        className="mt-14 lg:mt-[60px] wide:mx-[calc(50%-1110px)] wide:w-[2220px]"
        onFocus={() => swiper?.autoplay?.stop()}
        onBlur={(e) => !reduceMotion && !e.currentTarget.contains(e.relatedTarget) && swiper?.autoplay?.start()}
      >
        <Swiper
          modules={[A11y, Autoplay, Keyboard]}
          onSwiper={setSwiper}
          onSlideChange={(s) => setCurrent(s.realIndex % Math.max(pools.length, 1))}
          loop
          centeredSlides
          speed={1000}
          slidesPerView={1}
          spaceBetween={16}
          keyboard={{ enabled: true, onlyInViewport: true }}
          autoplay={reduceMotion ? false : { delay: 3000, disableOnInteraction: false, pauseOnMouseEnter: true }}
          breakpoints={{
            640: { slidesPerView: 1.3, spaceBetween: 24 },
            1024: { slidesPerView: 1.4, spaceBetween: 32 },
            1320: { slidesPerView: 3, spaceBetween: 0 },
          }}
          a11y={{ slideLabelMessage: "{{index}} / {{slidesLength}}" }}
        >
          {slides.map((p, i) => (
            <SwiperSlide key={`${p.title}-${i}`} className="wide:px-5">
              <PoolSlide p={p} />
            </SwiperSlide>
          ))}
        </Swiper>
      </div>

      </>}
      {pools.length > 0 && <div className="mt-10 flex items-center justify-center gap-6 wide:mt-[57px]">
        <button
          type="button"
          onClick={() => swiper?.slidePrev()}
          aria-label="Previous pool"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:bg-white hover:text-brand-dark"
        >
          <PiCaretLeft aria-hidden />
        </button>
        <div className="flex items-center">
          {pools.map((p, i) => (
            <button
              key={p.title}
              type="button"
              onClick={() => swiper?.slideToLoop(i)}
              aria-label={`Show ${p.title}`}
              aria-current={current === i}
              className="relative flex h-8 w-8 items-center justify-center"
            >
              <span
                className={`h-2 w-2 rounded-full transition-colors ${current === i ? "bg-white" : "bg-white/30"}`}
                aria-hidden
              />
              {current === i && <span className="absolute h-6 w-6 rounded-full border border-white" aria-hidden />}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={() => swiper?.slideNext()}
          aria-label="Next pool"
          className="flex h-10 w-10 items-center justify-center rounded-full border border-white/25 text-white transition-colors hover:bg-white hover:text-brand-dark"
        >
          <PiCaretRight aria-hidden />
        </button>
      </div>}
    </section>
  );
}
