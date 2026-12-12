import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  PiBuildingApartmentLight,
  PiCallBellLight,
  PiChatCenteredTextLight,
  PiCouchLight,
  PiDiamondLight,
  PiSealCheckFill,
} from "react-icons/pi";
import SectionHeading from "../SectionHeading";
import { container, greenButton } from "./shared";
import { RollText } from "../ui/ButtonParts";

const featureText = "Boutique hotels offer more than just a place to stay – they create a unique";

const tabs = [
  {
    id: "planning",
    label: "Easy Event Planning",
    images: ["/images/boutique-hotel-tab-1-1.jpg", "/images/boutique-hotel-tab-2-1.jpg"],
    alts: ["Overwater villas at sunset", "Tea and pastries served on a deck by the water"],
    content: (
      <>
        <h3 className="font-heading text-[32px] leading-[1.2] text-brand-heading lg:text-[40px]">
          Plan Your Special Event with Ease
        </h3>
        <p className="mt-6 text-lg leading-[29.88px] text-brand-text lg:mt-[38px]">
          Planning a wedding, reception or special celebration? The Royal Lush, Patratu, offers a welcoming setting for
          memorable occasions. Contact our team to discuss your event requirements, venue availability and
          arrangements.
        </p>
        <ul className="mt-[27px] flex flex-col gap-[13px]">
          {["Wedding & Reception Planning", "Banquet Venue Enquiries", "Event Arrangements Based on Your Needs"].map(
            (item) => (
              <li key={item} className="flex items-center gap-[5px] text-lg leading-[29.88px] text-brand-text">
                <PiSealCheckFill aria-hidden className="shrink-0 text-xl text-[#c29a5c]" />
                <span className="pl-[5px]">{item}</span>
              </li>
            )
          )}
        </ul>
        <Link to="/contact" className={`${greenButton} mt-12 h-[52px] leading-4`}>
          <RollText>Enquire about your event</RollText>
        </Link>
      </>
    ),
  },
  {
    id: "services",
    label: "Wedding & Banquet Services",
    images: ["/images/boutique-hotel-tab-3-1.jpg", "/images/boutique-hotel-tab-4-1.jpg"],
    alts: ["Hotel tower lit up at dusk", "Guest relaxing with a drink at the pool edge"],
    content: (
      <>
        <h3 className="font-heading text-[32px] leading-[1.2] text-brand-heading lg:text-[40px]">
          Create Unforgettable Wedding Celebrations
        </h3>
        <p className="mt-6 text-lg leading-[29.88px] text-brand-text lg:mt-[38px]">
          Make your special day memorable at The Royal Lush, Patratu. Whether you are planning a wedding, reception,
          engagement or family celebration, our venue offers a welcoming setting for gathering with your loved ones.
          Contact us to discuss your event requirements and available arrangements.
        </p>
        <div className="mt-[23px] grid gap-5 sm:grid-cols-2">
          {[
            { icon: PiBuildingApartmentLight, value: "40K+", label: "Wedding & Reception Celebrations" },
            { icon: PiChatCenteredTextLight, value: "4.2K+", label: "5 star Reviews from real Customers" },
          ].map((s) => (
            <div key={s.value} className="flex gap-6 border border-[#e6e6e6] bg-white px-5 pb-6 pt-[22px]">
              <s.icon aria-hidden className="mt-1 shrink-0 text-5xl text-[#3f7c37]" />
              <div>
                <p className="font-heading text-[40px] leading-[48px] text-brand-heading">{s.value}</p>
                <p className="mt-0.5 text-lg leading-[29.88px] text-brand-text">{s.label}</p>
              </div>
            </div>
          ))}
        </div>
      </>
    ),
  },
  {
    id: "support",
    label: "Event Support",
    images: ["/images/boutique-hotel-tab-5-1.jpg", "/images/boutique-hotel-tab-6-1.jpg"],
    alts: ["Bright guest room with a sea view", "Balcony table set for breakfast by the beach"],
    content: (
      <ul className="flex flex-col">
        {[
          { icon: PiDiamondLight, title: "Artistic Elegant Decor" },
          { icon: PiCallBellLight, title: "Warm Friendly Service" },
          { icon: PiCouchLight, title: "Artistic Elegant Decor" },
        ].map((f, i) => (
          <li key={i} className="border-b border-black/10 pb-[34px] pt-0 [&+li]:pt-[34px]">
            <h3 className="flex items-center gap-4 font-heading text-[28px] leading-[1.2] text-brand-heading lg:text-[32px]">
              <f.icon aria-hidden className="shrink-0 text-[40px] text-[#3f7c37]" />
              {f.title}
            </h3>
            <p className="mt-2 text-lg leading-[29.88px] text-brand-text">{featureText}</p>
          </li>
        ))}
      </ul>
    ),
  },
];

export default function CelebrateTabs() {
  const [active, setActive] = useState(0);
  const tabRefs = useRef([]);

  const onKeyDown = (e) => {
    const last = tabs.length - 1;
    let next = null;
    if (e.key === "ArrowRight") next = active === last ? 0 : active + 1;
    if (e.key === "ArrowLeft") next = active === 0 ? last : active - 1;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = last;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    tabRefs.current[next]?.focus();
  };

  return (
    <section className="bg-[#fcf7e1] py-20 lg:pb-[159px] lg:pt-[140px]">
      <div className={container}>
        <SectionHeading pill eyebrow="Plan Your Perfect Celebration" lines={["Celebrate Beautifully, Celebrate Together"]} />

        <div
          role="tablist"
          aria-label="Celebration planning"
          onKeyDown={onKeyDown}
          className="mt-10 flex flex-col gap-2.5 border border-black/10 bg-white p-2 md:flex-row lg:mt-[55px]"
        >
          {tabs.map((t, i) => {
            const selected = i === active;
            return (
              <button
                key={t.id}
                ref={(el) => (tabRefs.current[i] = el)}
                type="button"
                role="tab"
                id={`celebrate-tab-${t.id}`}
                aria-selected={selected}
                aria-controls={`celebrate-panel-${t.id}`}
                tabIndex={selected ? 0 : -1}
                onClick={() => setActive(i)}
                className={`min-h-[56px] grow basis-auto px-6 py-4 text-lg uppercase transition-colors lg:min-h-[69px] lg:px-[75px] lg:text-2xl ${
                  selected ? "bg-[#314a35] text-[#ceae7c]" : "text-[#362618] hover:bg-[#314a35]/5"
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>

        {tabs.map((t, i) => (
          <div
            key={t.id}
            role="tabpanel"
            id={`celebrate-panel-${t.id}`}
            aria-labelledby={`celebrate-tab-${t.id}`}
            hidden={i !== active}
            className="mt-10 lg:mt-[60px]"
          >
            <div className="grid gap-10 lg:grid-cols-[600px_minmax(0,600px)] lg:justify-between">
              <div className="grid grid-cols-2 gap-3">
                {t.images.map((src, k) => (
                  <img
                    key={src}
                    src={src}
                    alt={t.alts[k]}
                    loading="lazy"
                    className="aspect-[294/423] w-full object-cover"
                  />
                ))}
              </div>
              <div className="animate-[banquet-fade_0.5s_ease] motion-reduce:animate-none">{t.content}</div>
            </div>
          </div>
        ))}
      </div>
      <style>{`@keyframes banquet-fade{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}`}</style>
    </section>
  );
}
