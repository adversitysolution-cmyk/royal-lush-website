import { PiSunHorizon, PiBed, PiBathtub, PiCampfire, PiCamera, PiCoffee, PiPhoneCall } from "react-icons/pi";

const items = [
  { icon: PiSunHorizon, text: "Rooms With Soul" },
  { icon: PiBed, text: "Where Comfort Begins" },
  { icon: PiBathtub, text: "Luxury Just Booked" },
  { icon: PiCampfire, text: "Night Camp Fire" },
  { icon: PiCamera, text: "Unlimited Photography" },
  { icon: PiCoffee, text: "Coffee Hot Adventure" },
  { icon: PiPhoneCall, text: "All Time Support Available" },
];

export default function MarqueeStrip() {
  const line = [...items, ...items];
  return (
    <div className="overflow-hidden bg-white py-8" aria-label="Highlights">
      <ul className="flex w-max animate-marquee items-center gap-[62px] whitespace-nowrap pr-[62px] hover:[animation-play-state:paused]">
        {line.map((item, i) => (
          <li
            key={i}
            aria-hidden={i >= items.length}
            className="flex items-center gap-3 font-heading text-2xl uppercase leading-10 text-[#362618]"
          >
            <item.icon className="text-[28px]" aria-hidden />
            {item.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
