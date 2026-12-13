import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import RoomsPageTitle from "../components/rooms/RoomsPageTitle";
import { quoteRoom, searchRooms } from "../lib/roomBooking";

function AvailabilityResults({ search }) {
  const [result, setResult] = useState({ loading: true });
  const [quote, setQuote] = useState(null);
  const quoteRequest = useRef(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    searchRooms(search, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setResult({ data });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setResult({ error: error.message });
      });
    return () => controller.abort();
  }, [search, attempt]);

  useEffect(() => () => quoteRequest.current?.abort(), []);

  async function requestQuote(roomType) {
    quoteRequest.current?.abort();
    const controller = new AbortController();
    quoteRequest.current = controller;
    setQuote({ roomType, loading: true });
    try {
      const stay = Object.fromEntries(new URLSearchParams(search));
      const data = await quoteRoom(stay, roomType, controller.signal);
      if (!controller.signal.aborted) setQuote({ roomType, data });
    } catch (error) {
      if (!controller.signal.aborted) setQuote({ roomType, error: error.message });
    }
  }

  function refresh() {
    quoteRequest.current?.abort();
    setQuote(null);
    setResult({ loading: true });
    setAttempt((previous) => previous + 1);
  }

  if (result.loading) return <p role="status">Checking room availability…</p>;
  if (result.error) return <p role="alert">{result.error}</p>;

  const { checkIn, checkOut, nights, results } = result.data;
  return (
    <>
      <p>{checkIn} to {checkOut} · {nights} {nights === 1 ? "night" : "nights"}</p>
      {!results.length && <p className="mt-6">No rooms are available for these dates and guest numbers.</p>}
      <ul className="mt-6 grid gap-5 sm:grid-cols-2">
        {results.map(({ roomType, total }) => (
          <li key={roomType.slug} className="rounded-2xl border border-brand-border bg-white p-6">
            <h2 className="font-heading text-2xl text-brand-dark">{roomType.name}</h2>
            <p className="mt-2">{total.formatted} for this stay</p>
            <button type="button" onClick={() => requestQuote(roomType.slug)} className="mt-4 rounded-lg bg-brand-dark px-4 py-2 text-white">
              Get quote
            </button>
            {quote?.roomType === roomType.slug && (
              <div className="mt-4">
                {quote.loading && <p role="status">Preparing your quote…</p>}
                {quote.error && <p role="alert">{quote.error}</p>}
                {quote.data && (
                  <p role="status">
                    Quote total {quote.data.total.formatted}. Valid until{" "}
                    {new Date(quote.data.expiresAt).toLocaleTimeString("en-IN", {
                      timeZone: "Asia/Kolkata", hour: "numeric", minute: "2-digit", timeZoneName: "short",
                    })}. Contact the resort to book.
                  </p>
                )}
              </div>
            )}
          </li>
        ))}
      </ul>
      <button type="button" className="mt-6 underline" onClick={refresh}>Refresh availability</button>
    </>
  );
}

export default function RoomAvailability() {
  const { search } = useLocation();
  return (
    <>
      <RoomsPageTitle title="Room Availability" crumbs={[{ label: "Home", to: "/" }, { label: "Room Availability" }]} />
      <section className="mx-auto max-w-[1100px] px-5 py-14 text-brand-text">
        <AvailabilityResults key={search} search={search.slice(1)} />
        <Link to="/#book" className="mt-6 block underline">Change dates or guests</Link>
      </section>
    </>
  );
}
