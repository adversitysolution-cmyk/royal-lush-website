import { useEffect, useState } from "react";
import { useParams, Link, Navigate, useLocation } from "react-router-dom";
import { motion, useReducedMotion } from "framer-motion";
import { HiOutlineHeart, HiHeart } from "react-icons/hi";
import { PiShareNetwork, PiCheckCircleFill } from "react-icons/pi";
import { FaFacebookF, FaXTwitter, FaLinkedinIn } from "react-icons/fa6";
import RoomsPageTitle from "../components/rooms/RoomsPageTitle";
import RoomGallery from "../components/rooms/RoomGallery";
import RoomSidebar from "../components/rooms/RoomSidebar";
import EscapeCard from "../components/rooms/EscapeCard";
import { getRoomBySlug, extraEscapes, amenityIcons } from "../data/rooms";
import { liveRoomCatalogue, useRoomCatalogue } from "../lib/useRoomCatalogue";

const pill =
  "inline-flex h-[41px] items-center gap-2.5 rounded-full border border-brand-border bg-white px-[18px] text-lg text-brand-text transition-colors hover:border-brand-heading focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-heading";

function MetaActions({ room }) {
  const [liked, setLiked] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const url = typeof window !== "undefined" ? encodeURIComponent(window.location.href) : "";
  const text = encodeURIComponent(`${room.name} at The Royal Lush`);
  const shares = [
    { Icon: FaFacebookF, label: "Facebook", href: `https://www.facebook.com/sharer/sharer.php?u=${url}` },
    { Icon: FaXTwitter, label: "X", href: `https://twitter.com/intent/tweet?url=${url}&text=${text}` },
    { Icon: FaLinkedinIn, label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${url}` },
  ];
  return (
    <div className="mt-10 flex flex-wrap items-center gap-2">
      <button type="button" onClick={() => setLiked((v) => !v)} aria-pressed={liked} className={pill}>
        {liked ? <HiHeart aria-hidden className="text-brand-copper" /> : <HiOutlineHeart aria-hidden className="text-brand-dark" />}
        {liked ? "Added to Wishlist" : "Add to Wishlist"}
      </button>
      <button
        type="button"
        onClick={() => setShareOpen((v) => !v)}
        aria-expanded={shareOpen}
        aria-controls="room-share-links"
        className={pill}
      >
        <PiShareNetwork aria-hidden className="text-brand-dark" /> Share
      </button>
      {shareOpen && (
        <ul id="room-share-links" className="flex gap-2.5">
          {shares.map(({ Icon, label, href }) => (
            <li key={label}>
              <a
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Share on ${label} (opens in a new tab)`}
                className="flex h-10 w-10 items-center justify-center rounded-full border border-brand-border bg-white text-brand-heading transition-colors hover:bg-brand-heading hover:text-white"
              >
                <Icon aria-hidden />
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function RoomDetail() {
  const { slug } = useParams();
  return <RoomDetailContent key={slug} slug={slug} />;
}

function RelatedRooms({ room, fadeUp }) {
  const { data } = useRoomCatalogue();
  const similar = liveRoomCatalogue
    ? (data ?? []).filter((item) => item.slug !== room.slug).slice(0, 3)
    : room.similar.map((slug) => getRoomBySlug(slug) || extraEscapes[slug]).filter(Boolean);

  if (!similar.length) return null;
  return (
    <section aria-labelledby="similar-title" className="px-4 pb-20 sm:px-6 lg:px-[15px] lg:pb-[130px]">
      <div className="mx-auto max-w-[1290px]">
        <hr className="border-brand-border" />
        <h2
          id="similar-title"
          className="mt-16 font-heading text-[36px] leading-[1.2] text-brand-heading sm:text-5xl lg:mt-[105px] lg:text-[60px] lg:leading-[72px]"
        >
          Browse Similar Escape
        </h2>
        <ul className="mt-10 grid gap-[30px] sm:grid-cols-2 lg:mt-[60px] lg:grid-cols-3">
          {similar.map((item, i) => (
            <motion.li key={item.slug} {...fadeUp} transition={{ duration: 0.6, delay: i * 0.08 }}>
              <EscapeCard item={item} />
            </motion.li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function RoomDetailContent({ slug }) {
  const { hash } = useLocation();
  const { data, loading, failed, retry } = useRoomCatalogue(slug);
  const room = liveRoomCatalogue ? data : getRoomBySlug(slug);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (hash !== "#booking-form" || !room) return;
    const t = setTimeout(() => document.getElementById("booking-form")?.scrollIntoView({ block: "start", behavior: "instant" }), 50);
    return () => clearTimeout(t);
  }, [hash, room]);

  if (loading || failed || (liveRoomCatalogue && !room)) {
    return (
      <div className="mx-auto max-w-[1290px] px-4 py-20">
        {loading && <p role="status">Loading room details…</p>}
        {failed && (
          <>
            <p role="alert">Room details are temporarily unavailable.</p>
            <button type="button" onClick={retry} className="mt-3 underline">Try again</button>
          </>
        )}
        {!loading && !failed && <p>This room is currently unavailable in the catalogue.</p>}
        <Link to="/accommodations/rooms-suites" className="mt-3 block underline">Browse rooms</Link>
      </div>
    );
  }
  if (!room) return <Navigate to="/accommodations/rooms-suites" replace />;

  const half = Math.ceil(room.included.length / 2);
  const columns = [room.included.slice(0, half), room.included.slice(half)];
  const fadeUp = {
    initial: reduceMotion ? false : { opacity: 0, y: 30 },
    whileInView: { opacity: 1, y: 0 },
    viewport: { once: true, margin: "-40px" },
    transition: { duration: 0.6 },
  };

  return (
    <>
      <RoomsPageTitle
        title={room.name}
        crumbs={[
          { label: "Home", to: "/" },
          { label: "Accommodation Type", to: "/accommodations/rooms-suites" },
          { label: room.name },
        ]}
      />

      <div className="px-4 pb-16 pt-20 sm:px-6 lg:px-[15px] lg:pb-20 lg:pt-[130px]">
        <div className="mx-auto grid max-w-[1290px] gap-14 lg:grid-cols-[minmax(0,1fr)_410px] lg:gap-[50px] xl:gap-[65px]">
          <div className="min-w-0">
            <RoomGallery key={room.slug} images={room.images} name={room.name} />
            <MetaActions room={room} />

            <motion.div {...fadeUp} className="mt-[29px]">
              <h2 className="font-heading text-[26px] leading-[1.2] text-brand-heading sm:text-[32px]">{room.tagline}</h2>
              <p className="mt-2.5 text-base leading-[1.66] text-brand-text sm:text-lg">{room.desc}</p>

              <h2 className="mt-[38px] font-heading text-[26px] leading-[1.2] text-brand-heading sm:text-[32px]">
                What&apos;s Included in This Room Package?
              </h2>
              <div className="mt-[31px] grid gap-x-10 sm:grid-cols-2 xl:grid-cols-[332px_minmax(0,1fr)] xl:gap-x-[92px]">
                {columns.map((col, ci) => (
                  <ul key={ci} className="flex flex-col gap-[18px] max-sm:gap-3 max-sm:[&+ul]:mt-3">
                    {col.map((item, i) => (
                      <li key={`${item}-${i}`} className="flex items-start gap-[5px] text-base leading-[30px] text-brand-text sm:text-lg">
                        <PiCheckCircleFill aria-hidden className="mt-[6px] w-[23px] shrink-0 text-lg text-brand-dark" />
                        {item}
                      </li>
                    ))}
                  </ul>
                ))}
              </div>
              <hr className="mx-2.5 my-[37px] border-t-2 border-[#8f8f8f]/60" />
            </motion.div>

            <motion.div {...fadeUp} className="pt-2.5">
              <h2 className="font-heading text-[26px] leading-[1.2] text-brand-heading sm:text-[32px]">Room Amenities</h2>
              <ul className="mt-[35px] grid gap-x-5 gap-y-[25px] sm:grid-cols-2">
                {room.amenities.map((a) => (
                  <li key={a} className="flex items-center gap-[15px]">
                    {Object.hasOwn(amenityIcons, a) && (
                      <img src={amenityIcons[a]} alt="" width={40} height={40} loading="lazy" className="h-10 w-10 shrink-0" />
                    )}
                    <span className="font-heading text-xl leading-[1.2] text-brand-text sm:text-2xl">{a}</span>
                  </li>
                ))}
              </ul>
            </motion.div>

            {!liveRoomCatalogue && (
              <motion.div {...fadeUp} className="mt-5 rounded-2xl bg-brand-cream pb-[70px] pt-[65px] text-center">
                <p className="font-heading text-[80px] leading-[80px] text-brand-dark">0.0</p>
                <p className="mt-[15px] text-lg leading-[30px] text-brand-text">No Review</p>
              </motion.div>
            )}
          </div>

          <aside aria-label={`${room.name} booking and details`} className="min-w-0">
            <RoomSidebar room={room} catalogueOnly={liveRoomCatalogue} />
          </aside>
        </div>
      </div>

      <RelatedRooms room={room} fadeUp={fadeUp} />
    </>
  );
}
