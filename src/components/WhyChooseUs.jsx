import { Link } from "react-router-dom";
import { PiArmchairLight, PiCallBellLight, PiMountainsLight, PiCampfireLight } from "react-icons/pi";
import { HiArrowUpRight } from "react-icons/hi2";
import SectionHeading from "./SectionHeading";
import { SwapIcon } from "./ui/ButtonParts";

const features = [
  {
    no: "01",
    icon: PiArmchairLight,
    title: "Comfortable Stays",
    desc: "Enjoy spacious, well-furnished rooms with modern amenities, designed for a relaxing and comfortable stay.",
  },
  {
    no: "02",
    icon: PiCallBellLight,
    title: "Delicious Dining",
    desc: "Savour delicious meals in a welcoming atmosphere, perfect for sharing memorable moments with family and friends.",
    dark: true,
  },
  {
    no: "03",
    icon: PiMountainsLight,
    title: "Beautiful Surroundings",
    desc: "Enjoy peaceful surroundings and refreshing greenery at The Royal Lush, the perfect setting to unwind and make beautiful memories.",
  },
  {
    no: "04",
    icon: PiCampfireLight,
    title: "Memorable Family Stays",
    desc: "Create special memories with your loved ones at The Royal Lush, where comfort, warm hospitality and togetherness make every stay special.",
  },
];

const avatars = [
  "/images/hotel-reservation-why-safar-avatar-4.png",
  "/images/hotel-reservation-why-safar-avatar-3.png",
  "/images/hotel-reservation-why-safar-avatar-2.png",
  "/images/hotel-reservation-why-safar-avatar-1.png",
];

function FeatureCard({ f, className = "" }) {
  const dark = f.dark;
  return (
    <article
      data-reveal
      className={`card-hover group relative rounded-3xl p-8 sm:p-[45px] ${dark ? "bg-brand-green text-white" : "bg-white"} ${className}`}
    >
      <div className="flex items-start justify-between">
        <f.icon className={`text-[72px] ${dark ? "text-white" : "text-brand-dark"}`} aria-hidden />
        <span
          aria-hidden
          className={`-mr-2 font-heading text-[112px] leading-[100px] ${dark ? "text-white/10" : "text-[rgba(54,38,24,0.05)]"}`}
        >
          {f.no}
        </span>
      </div>
      <h3 className={`mt-11 font-heading text-[32px] leading-[42px] ${dark ? "text-white" : "text-brand-heading"}`}>
        {f.title}
      </h3>
      <p className={`mt-3 text-lg leading-[30px] ${dark ? "text-white" : "text-brand-text"}`}>{f.desc}</p>
      <Link
        to="/about"
        className={`link-arrow -my-2 mt-5 inline-flex items-center gap-1.5 py-2 text-lg font-medium leading-none ${
          dark ? "text-white hover:text-[#f3c9a6] focus-visible:text-[#f3c9a6]" : "text-[#362618] hover:text-brand-copper-text focus-visible:text-brand-copper-text"
        }`}
      >
        READ MORE
        <SwapIcon icon={HiArrowUpRight} diagonal className="text-base" />
        <span className="sr-only">about {f.title}</span>
      </Link>
    </article>
  );
}

export default function WhyChooseUs() {
  return (
    <section
      id="why-us"
      className="relative overflow-hidden bg-gradient-to-b from-brand-cream to-[#f9f4ef] px-4 pb-24 pt-20 sm:px-[15px] lg:pb-[200px] lg:pt-[130px]"
    >
      <img
        src="/images/experience-shape.webp"
        alt=""
        aria-hidden
        data-parallax="20"
        className="pointer-events-none absolute -left-[254px] -top-2 hidden w-[341px] xl:block"
      />
      <img
        src="/images/experience-shape.webp"
        alt=""
        aria-hidden
        data-parallax="20"
        className="pointer-events-none absolute -bottom-16 -left-[382px] hidden w-[340px] xl:block"
      />

      <div className="relative mx-auto grid max-w-[1290px] gap-[30px] md:grid-cols-2 lg:grid-cols-3">
        {/* Row 1 */}
        <SectionHeading
          align="left"
          shape={false}
          eyebrow="Why The Royal Lush Special?"
          lines={["Experience Luxury, Comfort", "& Warm Hospitality at The", "Royal Lush"]}
          className="md:col-span-2 lg:pr-16"
        />
        <FeatureCard f={features[0]} />

        {/* Row 2 */}
        <div data-reveal className="flex flex-col justify-center">
          <div className="flex">
            {avatars.map((a, i) => (
              <img
                key={a}
                src={a}
                alt=""
                loading="lazy"
                className={`h-14 w-[51px] object-contain ${i ? "-ml-[3px]" : ""}`}
              />
            ))}
          </div>
          <h3 className="mt-9 font-heading text-2xl leading-[31px] text-brand-heading">More Than Just a Stay.</h3>
          <p className="max-w-[380px] text-lg leading-[30px] text-brand-text">
            A Place for Family, Friends and Unforgettable Moments.
          </p>
        </div>
        <FeatureCard f={features[1]} />
        <img
          data-reveal="scale"
          src="/images/DINING-1.png"
          alt="A chef plating a dish at the resort restaurant"
          loading="lazy"
          className="mx-auto aspect-square w-full max-w-[411px] self-center rounded-full object-cover"
        />

        {/* Row 3 */}
        <FeatureCard f={features[2]} />
        <img
          data-reveal="scale"
          src="/images/surrrrr.png"
          alt="Families enjoying the lawns at The Royal Lush"
          loading="lazy"
          className="mx-auto aspect-square w-full max-w-[411px] self-center rounded-full object-cover"
        />
        <FeatureCard f={features[3]} />
      </div>
    </section>
  );
}
