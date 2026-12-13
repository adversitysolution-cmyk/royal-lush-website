export const liveRoomSearch = import.meta.env.VITE_LIVE_ROOM_SEARCH === "true";

export function roomSearchPath(stay) {
  return `/availability?${new URLSearchParams(stay)}`;
}

async function bookingRequest(path, options) {
  const response = await fetch(`/api/v1${path}`, {
    credentials: "omit",
    cache: "no-store",
    ...options,
  });
  if (!response.ok) {
    const message = response.status === 409
      ? "That room is no longer available at this price. Search again for an updated result."
      : response.status === 422
        ? "Check the dates and number of guests, then search again."
        : "Room information is temporarily unavailable.";
    throw new Error(message);
  }
  return response.json();
}

export function searchRooms(stay, signal) {
  return bookingRequest(`/availability?${stay}`, { signal });
}

export function quoteRoom(stay, roomType, signal) {
  return bookingRequest("/quotes", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    signal,
    body: JSON.stringify({
      domain: "room",
      checkIn: stay.checkIn,
      checkOut: stay.checkOut,
      rooms: [{ roomType, adults: Number(stay.adults), children: Number(stay.children ?? 0) }],
    }),
  });
}
