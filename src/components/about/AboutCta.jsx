import { Link } from "react-router-dom";
import { HiChevronRight } from "react-icons/hi2";

/* x offsets (from the centre) of the faint vertical rules over the photo */
const rules = ["-402px", "-27px", "26px", "401px"];

export default function AboutCta() {
  return (
    <section className="bg-white px-4 sm:px-5">
      <div
        className="relative mx-auto max-w-[1400px] overflow-hidden rounded-3xl bg-brand-green bg-cover bg-center px-4 py-16 sm:px-8 lg:py-[104px]"
        style={{ backgroundImage: "url('/images/package-tour-cta-bg.jpg')" }}
      >
        {rules.map((x) => (
          <span
            key={x}
            aria-hidden
            className="absolute inset-y-0 hidden w-px bg-white/25 md:block"
            style={{ left: `calc(50% + ${x})` }}
          />
        ))}

        <div data-reveal className="relative mx-auto max-w-[850px] rounded-[20px] bg-[#efeae4] p-6 sm:p-12">
          <p className="inline-block rounded-md bg-white px-[15px] pb-[7px] pt-[9px] text-[13px] font-medium uppercase leading-4 tracking-[0.96px] text-brand-dark sm:text-base">
            Your Perfect Getaway Awaits
          </p>
          <h2 className="mt-[5px] font-heading text-[34px] leading-[1.25] text-brand-heading sm:text-5xl lg:text-[60px] lg:leading-[78px]">
            Ready for a Relaxing Stay?
          </h2>
          <div className="mt-6 flex gap-[46px] lg:mt-[35px]">
            <img
              src="/images/package-tour-plan-shape.svg"
              alt=""
              aria-hidden
              loading="lazy"
              className="hidden h-[138px] w-16 shrink-0 sm:block"
            />
            <div className="min-w-0 flex-1">
              <p className="max-w-[534px] text-lg leading-[30px] text-[rgba(54,38,24,0.75)]">
                Escape the everyday and experience comfort, warm hospitality and memorable moments at The Royal Lush,
                Patratu. Plan your visit and let us make your stay truly special.
              </p>
              <Link
                to="/accommodations/rooms-suites"
                className="group mt-[25px] flex h-[60px] max-w-[530px] items-center justify-between gap-4 rounded-xl bg-[rgba(54,38,24,0.06)] py-1.5 pl-5 pr-1.5 text-base font-medium uppercase tracking-[0.96px] text-[#362618] transition-colors hover:bg-[rgba(54,38,24,0.12)] sm:pl-[30px]"
              >
                Book Your Stay Now
                <span className="flex h-12 w-[49px] items-center justify-center rounded-lg bg-white text-lg text-brand-dark">
                  <HiChevronRight aria-hidden className="transition-transform duration-200 group-hover:translate-x-0.5" />
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
