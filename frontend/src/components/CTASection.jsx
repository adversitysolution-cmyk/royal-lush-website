import { Link } from "react-router-dom";
import { HiChevronRight } from "react-icons/hi2";
import { RollText, SwapIcon } from "./ui/ButtonParts";

export default function CTASection() {
  return (
    <section
      id="reserve"
      className="relative overflow-hidden bg-brand-green bg-cover bg-center px-4 pb-16 pt-20 sm:px-[15px] lg:pb-[90px] lg:pt-[90px]"
      style={{ backgroundImage: "url('/images/hotel-reservation-cta-shade-1.svg')" }}
    >
      {/* Left decoration */}
      <div className="pointer-events-none absolute left-[86px] top-[210px] hidden xl:block" aria-hidden>
        <img src="/images/hotel-reservation-cta-2.jpg" alt="" className="h-[210px] w-[210px] rounded-full object-cover" />
        <img src="/images/footer-shape-4.webp" alt="" className="absolute -top-[15px] left-[44px] h-[222px] w-[222px]" />
        <img src="/images/hotel-reservation-cta-2.svg" alt="" className="absolute -top-[134px] left-[212px] h-[63px] w-[63px]" />
        <img src="/images/hotel-reservation-cta-1.svg" alt="" className="absolute -top-[86px] left-[257px] h-[25px] w-[25px]" />
      </div>

      {/* Right decoration */}
      <div className="pointer-events-none absolute right-[126px] top-[90px] hidden xl:block" aria-hidden>
        <img src="/images/hotel-reservation-cta-1.jpg" alt="" className="h-[210px] w-[210px] rounded-full object-cover" />
        <img src="/images/footer-shape-5.webp" alt="" className="absolute left-[59px] top-px h-[222px] w-[222px]" />
        <img src="/images/hotel-reservation-cta-shape-3.svg" alt="" className="absolute -left-[53px] top-[265px] h-[73px] w-[73px]" />
      </div>

      <div data-reveal className="relative mx-auto max-w-[685px] text-center">
        <p className="text-base font-medium uppercase leading-4 tracking-[0.96px] text-white/70">
          Book Your Stay at The Royal Lush
        </p>
        <h2 className="mt-3 font-heading text-[36px] leading-[1.2] text-white sm:text-5xl lg:text-[60px] lg:leading-[78px]">
          Reserve Your Perfect
          <br className="hidden sm:block" /> Stay Today
        </h2>
        <p className="mx-auto mt-6 max-w-[525px] text-lg leading-[30px] text-white/70">
          Experience comfort, warm hospitality and a relaxing atmosphere at The Royal Lush. Plan your stay with us and
          make every moment truly memorable.
        </p>
        <Link
          to="/accommodations/rooms-suites"
          className="btn-expand group mt-11 inline-flex h-14 items-center gap-4 rounded-full bg-brand-dark pl-2 pr-[30px] text-lg font-medium text-white"
        >
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand-dark">
              <SwapIcon icon={HiChevronRight} />
            </span>
            <RollText>BOOK YOUR STAY</RollText>
        </Link>
      </div>
    </section>
  );
}
