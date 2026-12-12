import { Link } from "react-router-dom";
import { HiChevronRight } from "react-icons/hi2";
import { PiBed, PiCoffee, PiUmbrellaLight } from "react-icons/pi";
import { RevealText } from "./SectionHeading";

export default function HotelResort() {
  return (
    <section id="resort" className="relative overflow-hidden bg-white px-4 pb-24 pt-20 sm:px-[15px] min-[1320px]:pb-[130px] min-[1320px]:pt-[119px]">
      <div className="text-center">
        <p className="text-base font-medium uppercase leading-[27px] tracking-[0.96px] text-brand-copper-text">Hotel &amp; Resort</p>
        <RevealText
          lines={["Experience Comfort & Luxury", "with Memories Made at The Royal Lush"]}
          className="mt-4 font-heading text-[36px] leading-[1.2] text-brand-heading sm:text-5xl min-[1320px]:text-[60px] min-[1320px]:leading-[80px]"
        />
      </div>

      <div className="relative mx-auto mt-12 grid max-w-[1290px] gap-8 md:grid-cols-2 min-[1320px]:mt-5 min-[1320px]:block min-[1320px]:h-[1060px]">
        {/* Main photo with feature tags */}
        <div
          className="relative aspect-square overflow-hidden rounded-3xl bg-cover bg-center p-5 md:col-span-2 min-[1320px]:absolute min-[1320px]:left-[220px] min-[1320px]:top-0 min-[1320px]:h-[700px] min-[1320px]:w-[700px]"
          style={{ backgroundImage: "url('/images/WhatsApp-Image-2026-08-31-at-3.38.29-PM-1.jpeg')" }}
          role="img"
          aria-label="Three generations of a family relaxing together at The Royal Lush"
        >
          <ul className="flex flex-col items-start gap-2.5">
            <li className="flex items-center gap-2.5 rounded-[10px] bg-white px-4 py-2.5 text-lg text-brand-text">
              <PiBed className="text-[30px] text-[#c97a4f]" aria-hidden /> Comfortable Stays
            </li>
            <li className="flex items-center gap-2.5 rounded-[10px] bg-white px-4 py-2.5 text-lg text-brand-text">
              <PiCoffee className="text-[30px] text-[#c97a4f]" aria-hidden /> Warm Hospitality
            </li>
          </ul>
        </div>

        {/* Secondary photo */}
        <img
          src="/images/WhatsApp-Image-2026-08-31-at-3.38.28-PM-1-1.jpeg"
          alt="Guests sharing a meal in the restaurant"
          loading="lazy"
          className="h-full max-h-[483px] w-full rounded-3xl object-cover min-[1320px]:absolute min-[1320px]:left-[850px] min-[1320px]:top-[70px] min-[1320px]:h-[483px] min-[1320px]:w-[440px]"
        />

        {/* Overlapping card */}
        <div className="rounded-xl border-8 border-white bg-gradient-to-b from-[#fbf8f6] to-[#f9f4ef] px-8 pb-12 pt-10 text-center shadow-[0_30px_60px_rgba(4,28,0,0.06)] sm:pl-[58px] sm:pr-[50px] min-[1320px]:absolute min-[1320px]:left-0 min-[1320px]:top-[390px] min-[1320px]:w-[380px]">
          <PiUmbrellaLight className="mx-auto text-[80px] text-brand-dark" aria-hidden />
          <h3 className="mx-auto mt-6 max-w-[256px] font-heading text-[32px] leading-[42px] text-brand-heading">
            A Stay to Remember
          </h3>
          <p className="mx-auto mt-3 max-w-[256px] text-lg leading-[30px] text-[rgba(54,38,24,0.7)]">
            Relax in comfort and enjoy a welcoming atmosphere, thoughtfully designed to make every stay special.
          </p>
          <Link
            to="/accommodations/rooms-suites"
            className="-my-2 mt-7 inline-flex items-center gap-1.5 py-2 text-lg font-medium leading-none text-brand-heading hover:underline"
          >
            EXPLORE MORE <HiChevronRight className="text-xs" aria-hidden />
          </Link>
        </div>

        {/* Closing copy */}
        <div className="min-[1320px]:absolute min-[1320px]:left-[1000px] min-[1320px]:top-[713px] min-[1320px]:w-[290px]">
          <h3 className="font-heading text-[32px] leading-[38px] text-brand-heading">Moments Worth Cherishing</h3>
          <p className="mt-5 text-lg leading-[30px] text-brand-text">
            From relaxing getaways to memorable family gatherings, The Royal Lush offers a welcoming setting for comfort,
            connection, and unforgettable moments.
          </p>
          <Link
            to="/about"
            className="group mt-11 inline-flex h-14 items-center gap-4 rounded-full bg-brand-dark pl-2 pr-[30px] text-lg font-medium text-white transition-colors hover:bg-brand-heading"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-brand-dark transition-transform duration-200 group-hover:translate-x-0.5">
              <HiChevronRight aria-hidden />
            </span>
            DISCOVER MORE
          </Link>
        </div>
      </div>
    </section>
  );
}
