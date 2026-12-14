const basePath = "/api/v1/rooms";
const roomSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

function imageUrl(image) {
  const url = new URL(image.url);
  if (url.protocol !== "https:" || url.username || url.password) {
    throw new Error("Invalid catalogue image URL");
  }
  return url.href;
}

function toCard(room) {
  if (
    typeof room.slug !== "string" || room.slug.length > 80 || !roomSlug.test(room.slug) ||
    typeof room.name !== "string" || typeof room.fromPrice?.formatted !== "string"
  ) {
    throw new Error("Invalid room catalogue response");
  }

  return {
    slug: room.slug,
    name: room.name,
    cover: imageUrl(room.coverImage),
    priceLabel: room.fromPrice.formatted,
    tagline: room.tagline,
    type: room.bedType,
    maxAdults: room.maxAdults,
    maxChildren: room.maxChildren,
    fromPrice: room.fromPrice,
  };
}

async function requestCatalogue(path, signal) {
  return fetch(path, {
    credentials: "omit",
    headers: { Accept: "application/json" },
    signal,
  });
}

export async function listRooms(signal) {
  const response = await requestCatalogue(basePath, signal);
  if (!response.ok) throw new Error("Could not load the room catalogue");
  const result = await response.json();
  return result.data.map(toCard);
}

export async function getRoom(slug, signal) {
  if (!slug || slug.length > 80 || !roomSlug.test(slug)) return null;
  const response = await requestCatalogue(`${basePath}/${encodeURIComponent(slug)}`, signal);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("Could not load the room");

  const room = await response.json();
  if (room.slug !== slug) throw new Error("Room catalogue returned a different room");

  const card = toCard(room);
  const gallery = (room.gallery ?? []).map(imageUrl);
  const adults = room.maxAdults;
  const children = room.maxChildren;
  const attributes = [
    { key: "guests", label: "Adults", value: adults },
    { key: "children", label: "Children", value: children },
  ];
  if (room.bedType) attributes.push({ key: "bed", label: "Bed Type", value: room.bedType });
  if (room.amenities?.length) attributes.push({ key: "amenities" });

  return {
    ...card,
    maxAdults: adults,
    maxChildren: children,
    attributes,
    desc: room.description,
    fromPrice: room.fromPrice,
    images: gallery.length ? gallery : [card.cover],
    amenities: room.amenities ?? [],
    included: room.included ?? [],
  };
}
