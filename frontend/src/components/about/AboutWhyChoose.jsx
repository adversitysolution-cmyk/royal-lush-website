const pillars = [
  {
    icon: "/images/about-icon-comfort.svg",
    title: "Comfort & Relaxation",
    desc: "Enjoy comfortable accommodation, a relaxing atmosphere and thoughtfully designed spaces for a pleasant stay.",
  },
  {
    icon: "/images/about-icon-amenities.svg",
    title: "Modern Amenities",
    desc: "Make the most of your stay with convenient facilities designed to support your comfort and relaxation.",
  },
  {
    icon: "/images/about-icon-hospitality.svg",
    title: "Warm Hospitality",
    desc: "Our team is dedicated to providing friendly assistance and attentive service throughout your visit.",
  },
];

export default function AboutWhyChoose() {
  return (
    <section className="bg-white px-4 sm:px-[15px]">
      <div className="mx-auto grid max-w-[1410px] gap-12 rounded-3xl bg-[#f3f1ef] px-5 py-16 sm:px-10 lg:grid-cols-[473fr_602fr] lg:gap-12 lg:p-16 xl:gap-[95px] xl:p-[120px] wide:grid-cols-[473px_602px]">
        <div className="order-last flex flex-col gap-6 lg:order-none">
          {pillars.map((p) => (
            <article
              data-reveal
              key={p.title}
              className="card-hover flex gap-[25px] rounded-2xl border border-[rgba(54,38,24,0.15)] bg-[#f3f1ef] hover:border-[rgba(54,38,24,0.3)] hover:bg-white px-6 py-7 sm:px-[30px] sm:pb-9 sm:pt-[34px]"
            >
              <img src={p.icon} alt="" aria-hidden loading="lazy" className="h-12 w-12 shrink-0" />
              <div>
                <h3 className="font-heading text-[26px] leading-10 text-brand-heading sm:text-[32px]">{p.title}</h3>
                <p className="mt-2.5 max-w-[340px] text-lg leading-[30px] text-[rgba(54,38,24,0.7)]">{p.desc}</p>
              </div>
            </article>
          ))}
        </div>

        <div>
          <p className="text-base font-medium leading-4 tracking-[0.96px] text-brand-dark">Why Choose The Royal Lush</p>
          <h2 className="whitespace-nowrap font-heading text-[clamp(36px,5vw,70px)] uppercase leading-[1.3] text-brand-heading lg:leading-[1.3]">
            Why Choose Us
          </h2>
          <p className="mt-6 text-lg leading-[30px] text-[rgba(54,38,24,0.7)] lg:mt-[50px]">
            Experience the perfect blend of comfort, warm hospitality and modern amenities at The Royal Lush, Patratu.
            From <br className="hidden lg:block" />
            relaxing stays to memorable dining experiences, we strive to make every visit comfortable and
            enjoyable.
          </p>
          <img
            data-reveal="scale"
            src="/images/reception-image.png"
            alt="The reception lobby at The Royal Lush"
            loading="lazy"
            className="mt-11 aspect-[602/328] w-full rounded-[14px] object-cover"
          />
        </div>
      </div>
    </section>
  );
}
