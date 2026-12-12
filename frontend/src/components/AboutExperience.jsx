import { HiCheck } from "react-icons/hi2";
import Counter from "./Counter";
import SectionHeading from "./SectionHeading";
import RotatingBadge from "./RotatingBadge";

const points = [
  "Comfortable Stays with Modern Amenities",
  "A Perfect Destination for Family Getaways",
  "Memorable Moments with Warm Hospitality",
];

export default function AboutExperience() {
  return (
    <section id="about" className="relative overflow-hidden bg-white pb-24 pt-20 lg:pb-[120px] lg:pt-[82px]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 lg:px-[15px]">
        <SectionHeading
          eyebrow="The Royal Lush"
          lines={["Experience Luxury & Comfort", "with Moments Designed Around You"]}
        />

        <div className="mt-14 grid gap-10 md:grid-cols-2 lg:mt-20 lg:grid-cols-[313px_1fr_313px] lg:gap-0">
          <img
            data-reveal="scale"
            src="/images/WhatsApp-Image-2026-08-31-at-3.38.27-PM.jpeg"
            alt="Guests relaxing in the pool at The Royal Lush"
            loading="lazy"
            className="h-[391px] w-full rounded-2xl object-cover"
          />

          <div className="md:order-last md:col-span-2 lg:order-none lg:col-span-1 lg:px-[84px] lg:pr-0">
            <p data-reveal className="max-w-[461px] text-lg leading-[30px] text-brand-text">
              Discover the perfect blend of comfort, elegance, and warm hospitality at The Royal Lush. Whether you're
              planning a relaxing getaway, a family vacation, or a special celebration, we make every stay a memorable
              experience.
            </p>

            <ul data-reveal className="mt-8 flex max-w-[461px] flex-col gap-[17px] border-b border-brand-border pb-[50px]">
              {points.map((p, i) => (
                <li key={p} className="flex items-center gap-3.5 text-lg leading-[22px] text-brand-text">
                  <span
                    className={`flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full text-[13px] text-white ${
                      i === 1 ? "bg-brand-green" : "bg-brand-dark"
                    }`}
                  >
                    <HiCheck aria-hidden />
                  </span>
                  {p}
                </li>
              ))}
            </ul>

            <dl data-reveal className="mt-10 flex gap-12">
              <div className="flex flex-col-reverse">
                <dt className="mt-1.5 text-base uppercase text-brand-text">Luxury Rooms</dt>
                <dd className="font-heading text-6xl leading-[72px] text-brand-heading">
                  <Counter target={15} suffix="+" />
                </dd>
              </div>
              <div className="flex flex-col-reverse">
                <dt className="mt-1.5 text-base uppercase text-brand-text">Satisfied Visitors</dt>
                <dd className="font-heading text-6xl leading-[72px] text-brand-heading">
                  <Counter target={1.2} suffix="K+" duration={1.2} decimals={1} />
                </dd>
              </div>
            </dl>
          </div>

          <div className="relative" data-reveal="scale">
            <img
              src="/images/WhatsApp-Image-2026-08-31-at-3.38.27-PM-2.jpeg"
              alt="A family enjoying the garden swing at The Royal Lush"
              loading="lazy"
              className="h-[391px] w-full rounded-2xl object-cover"
            />
            <RotatingBadge className="absolute -left-[75px] top-[255px] hidden h-[150px] w-[150px] rounded-full shadow-[0_10px_30px_rgba(4,28,0,0.12)] lg:block" />
          </div>
        </div>
      </div>
    </section>
  );
}
