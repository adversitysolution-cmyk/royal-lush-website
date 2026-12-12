import { HiOutlineSun } from "react-icons/hi2";

const items = [
  "ROOMS WITH SOUL",
  "WHERE COMFORT BEGINS",
  "LUXURY JUST BOOKED",
  "NIGHT CAMP FIRE",
  "UNLIMITED PHOTOGRAPHY",
  "COFFEE HOT ADVENTURE",
  "ALL TIME SUPPORT AVAILABLE",
];

export default function MarqueeStrip() {
  const line = [...items, ...items];
  return (
    <div className="overflow-hidden bg-white py-8">
      <div className="flex w-max animate-marquee items-center gap-[53px] whitespace-nowrap">
        {line.map((item, i) => (
          <span key={i} className="flex items-center gap-[53px]">
            <span className="flex items-center gap-3 font-heading text-2xl text-[#362618]">
              <HiOutlineSun className="text-xl" />
              {item}
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}
