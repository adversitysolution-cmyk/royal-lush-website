import { useEffect, useState } from "react";

import { staffRequest } from "../api/staff";

const TABS = ["Rooms", "Rates & sale", "Pool", "Banquet", "Gallery"];
const rupees = (paise) => (paise == null ? "" : String(paise / 100));
const toPaise = (value) => Math.round(Number(value || 0) * 100);
const lines = (text) => text.split("\n").map((l) => l.trim()).filter(Boolean);
const joinLines = (list) => (list || []).join("\n");
const photoLines = (images) => (images || []).map((i) => `${i.url} | ${i.alt}`).join("\n");
const parsePhotos = (text) => lines(text).map((line) => {
  const [url, ...alt] = line.split("|");
  return { url: url.trim(), alt: alt.join("|").trim() };
});

/** Chooses a photo from this computer, uploads it, and passes back its web address. */
function PhotoUpload({ section, onUploaded }) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function pick(event) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    setMessage("");
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setMessage("Choose a JPG, PNG or WebP photo.");
      return;
    }
    if (file.size > 4 * 1024 * 1024) {
      setMessage("Choose a photo under 4 MB.");
      return;
    }
    setBusy(true);
    try {
      const data = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result).split(",")[1]);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      const { url } = await staffRequest("/admin/cms/uploads", { method: "POST", body: { section, contentType: file.type, data } });
      onUploaded(url);
      setMessage("Photo uploaded. Save to publish it.");
    } catch (error) {
      setMessage(error.detail || error.title || "The photo could not be uploaded.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="mt-2 flex flex-wrap items-center gap-3 text-sm">
      <label className="cursor-pointer rounded-lg border border-line px-3 py-2 hover:border-forest-800">
        {busy ? "Uploading…" : "Upload a photo"}
        <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" disabled={busy} onChange={pick} />
      </label>
      {message && <span role="status" className="text-muted">{message}</span>}
    </div>
  );
}

function Field({ label, children, hint }) {
  return (
    <label className="block text-sm">
      <span className="font-medium">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

const input = "mt-1 w-full rounded-lg border border-line p-2";

function SaveBar({ busy, message, onSave }) {
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <button type="button" disabled={busy} onClick={onSave} className="rounded-lg bg-forest-800 px-4 py-2 font-medium text-white disabled:opacity-50">
        {busy ? "Saving…" : "Save"}
      </button>
      {message && <p role="status" className="text-sm">{message}</p>}
    </div>
  );
}

/** Edits one record's fields and saves only what changed in the form. */
function useSave(run, onDone) {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function save(payload) {
    setBusy(true);
    setMessage("");
    try {
      await run(payload);
      setMessage("Saved.");
      onDone?.();
    } catch (error) {
      setMessage(error.detail || error.title || "Could not save. Check the values.");
    } finally {
      setBusy(false);
    }
  }
  return { busy, message, save };
}

function RoomEditor({ room, onSaved }) {
  const [form, setForm] = useState(() => ({
    name: room.name, tagline: room.tagline ?? "", description: room.description ?? "", bedType: room.bedType ?? "",
    maxAdults: room.maxAdults, maxChildren: room.maxChildren, fromPrice: rupees(room.fromPrice.amount),
    coverImageUrl: room.coverImage.url, coverImageAlt: room.coverImage.alt, isActive: room.isActive,
    amenities: joinLines(room.amenities), included: joinLines(room.included), photos: photoLines(room.images),
  }));
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.type === "checkbox" ? event.target.checked : event.target.value });
  const { busy, message, save } = useSave(async () => {
    await staffRequest(`/admin/cms/room-types/${room.slug}`, {
      method: "PATCH",
      body: {
        name: form.name, tagline: form.tagline, description: form.description, bedType: form.bedType,
        maxAdults: Number(form.maxAdults), maxChildren: Number(form.maxChildren), fromPricePaise: toPaise(form.fromPrice),
        coverImageUrl: form.coverImageUrl, coverImageAlt: form.coverImageAlt, isActive: form.isActive,
        amenities: lines(form.amenities), included: lines(form.included),
      },
    });
    await staffRequest(`/admin/cms/room-types/${room.slug}/images`, { method: "PUT", body: { images: parsePhotos(form.photos) } });
  }, onSaved);

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Name"><input className={input} value={form.name} onChange={set("name")} /></Field>
      <Field label="Bed type"><input className={input} value={form.bedType} onChange={set("bedType")} /></Field>
      <Field label="Tagline"><input className={input} value={form.tagline} onChange={set("tagline")} /></Field>
      <Field label="From price per night (₹)"><input className={input} inputMode="decimal" value={form.fromPrice} onChange={set("fromPrice")} /></Field>
      <Field label="Max adults"><input className={input} type="number" min="1" value={form.maxAdults} onChange={set("maxAdults")} /></Field>
      <Field label="Max children"><input className={input} type="number" min="0" value={form.maxChildren} onChange={set("maxChildren")} /></Field>
      <div className="sm:col-span-2"><Field label="Description"><textarea className={input} rows={3} value={form.description} onChange={set("description")} /></Field></div>
      <div className="sm:col-span-2"><Field label="Included (one per line)"><textarea className={input} rows={4} value={form.included} onChange={set("included")} /></Field></div>
      <div className="sm:col-span-2"><Field label="Amenities (one per line)"><textarea className={input} rows={3} value={form.amenities} onChange={set("amenities")} /></Field></div>
      <Field label="Cover photo address (https)"><input className={input} value={form.coverImageUrl} onChange={set("coverImageUrl")} /></Field>
      <PhotoUpload section="rooms" onUploaded={(url) => setForm((f) => ({ ...f, coverImageUrl: url }))} />
      <Field label="Cover photo description"><input className={input} value={form.coverImageAlt} onChange={set("coverImageAlt")} /></Field>
      <div className="sm:col-span-2"><Field label="Gallery photos" hint="One per line: address | description. Addresses must start with https://.">
        <textarea className={input} rows={4} value={form.photos} onChange={set("photos")} />
      </Field></div>
      <label className="flex items-center gap-2 text-sm sm:col-span-2">
        <input type="checkbox" checked={form.isActive} onChange={set("isActive")} /> Show on the website
      </label>
      <div className="sm:col-span-2"><SaveBar busy={busy} message={message} onSave={() => save()} /></div>
    </div>
  );
}

function RatesEditor({ room, onSaved }) {
  const [sale, setSale] = useState({ isOpen: room.sale.isOpen, minNights: room.sale.minNights ?? 1, maxNights: room.sale.maxNights ?? 15, maxGuests: room.maxAdults + room.maxChildren });
  const [range, setRange] = useState({ from: "", to: "", price: "" });
  const saleState = useSave(() => staffRequest(`/admin/cms/room-types/${room.slug}/sale`, {
    method: "PUT", body: { isOpen: sale.isOpen, minNights: Number(sale.minNights), maxNights: Number(sale.maxNights), maxGuests: Number(sale.maxGuests) },
  }), onSaved);
  const rateState = useSave(async () => {
    const rates = [];
    for (let d = new Date(`${range.from}T00:00:00Z`); d <= new Date(`${range.to}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) {
      rates.push({ date: d.toISOString().slice(0, 10), pricePaise: toPaise(range.price) });
    }
    if (!rates.length || rates.length > 366) throw Object.assign(new Error(), { detail: "Choose a date range of up to 366 days." });
    await staffRequest(`/admin/cms/room-types/${room.slug}/rates`, { method: "PUT", body: { rates } });
  }, onSaved);

  return (
    <div className="space-y-6">
      <section>
        <h4 className="font-medium text-forest-900">Sale</h4>
        <div className="mt-2 grid gap-3 sm:grid-cols-4">
          <label className="flex items-center gap-2 text-sm sm:col-span-4">
            <input type="checkbox" checked={sale.isOpen} onChange={(e) => setSale({ ...sale, isOpen: e.target.checked })} />
            Open for booking on the website
          </label>
          <Field label="Min nights"><input className={input} type="number" min="1" value={sale.minNights} onChange={(e) => setSale({ ...sale, minNights: e.target.value })} /></Field>
          <Field label="Max nights"><input className={input} type="number" min="1" value={sale.maxNights} onChange={(e) => setSale({ ...sale, maxNights: e.target.value })} /></Field>
          <Field label="Max guests"><input className={input} type="number" min="1" value={sale.maxGuests} onChange={(e) => setSale({ ...sale, maxGuests: e.target.value })} /></Field>
        </div>
        <SaveBar busy={saleState.busy} message={saleState.message} onSave={() => saleState.save()} />
      </section>
      <section>
        <h4 className="font-medium text-forest-900">Nightly rate for a date range</h4>
        <p className="text-sm text-muted">Sets the same price for every night in the range. Change individual days later from the Rates & Inventory screen.</p>
        <div className="mt-2 grid gap-3 sm:grid-cols-4">
          <Field label="From"><input className={input} type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></Field>
          <Field label="To"><input className={input} type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></Field>
          <Field label="Price per night (₹)"><input className={input} inputMode="decimal" value={range.price} onChange={(e) => setRange({ ...range, price: e.target.value })} /></Field>
        </div>
        <SaveBar busy={rateState.busy} message={rateState.message} onSave={() => rateState.save()} />
      </section>
    </div>
  );
}

function Editor({ title, children }) {
  return (
    <details className="rounded-xl border border-line p-4" open>
      <summary className="cursor-pointer font-medium text-forest-900">{title}</summary>
      <div className="mt-4">{children}</div>
    </details>
  );
}

function PoolEditor({ product, onSaved }) {
  const isParty = product.kind === "party";
  const [form, setForm] = useState({
    name: product.name, description: product.description, highlights: joinLines(product.highlights),
    imageUrl: product.imageUrl ?? "", imageAlt: product.imageAlt ?? "",
    adult: rupees(product.adultPricePaise), child: rupees(product.childPricePaise), flat: rupees(product.flatPricePaise),
    isActive: product.isActive,
  });
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.type === "checkbox" ? event.target.checked : event.target.value });
  const { busy, message, save } = useSave(() => staffRequest(`/admin/cms/pool-products/${product.slug}`, {
    method: "PATCH",
    body: isParty
      ? { name: form.name, description: form.description, highlights: lines(form.highlights), imageUrl: form.imageUrl || undefined, imageAlt: form.imageAlt, flatPricePaise: toPaise(form.flat), isActive: form.isActive }
      : { name: form.name, description: form.description, highlights: lines(form.highlights), imageUrl: form.imageUrl || undefined, imageAlt: form.imageAlt, adultPricePaise: toPaise(form.adult), childPricePaise: toPaise(form.child), isActive: form.isActive },
  }), onSaved);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Name"><input className={input} value={form.name} onChange={set("name")} /></Field>
      {isParty
        ? <Field label="Flat price for the party (₹)"><input className={input} inputMode="decimal" value={form.flat} onChange={set("flat")} /></Field>
        : <>
          <Field label="Adult price (₹)"><input className={input} inputMode="decimal" value={form.adult} onChange={set("adult")} /></Field>
          <Field label="Child price (₹)"><input className={input} inputMode="decimal" value={form.child} onChange={set("child")} /></Field>
        </>}
      <div className="sm:col-span-2"><Field label="Description"><textarea className={input} rows={3} value={form.description} onChange={set("description")} /></Field></div>
      <div className="sm:col-span-2"><Field label="Highlights (one per line)"><textarea className={input} rows={3} value={form.highlights} onChange={set("highlights")} /></Field></div>
      <Field label="Photo address (https)"><input className={input} value={form.imageUrl} onChange={set("imageUrl")} /></Field>
      <PhotoUpload section="pool" onUploaded={(url) => setForm((f) => ({ ...f, imageUrl: url }))} />
      <Field label="Photo description"><input className={input} value={form.imageAlt} onChange={set("imageAlt")} /></Field>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={form.isActive} onChange={set("isActive")} /> Show on the website</label>
      <div className="sm:col-span-2"><SaveBar busy={busy} message={message} onSave={() => save()} /></div>
    </div>
  );
}

function VenueEditor({ venue, onSaved }) {
  const [form, setForm] = useState({ name: venue.name, capacity: String(venue.capacity), description: venue.description, imageUrl: venue.imageUrl ?? "", imageAlt: venue.imageAlt ?? "", isActive: venue.isActive });
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.type === "checkbox" ? event.target.checked : event.target.value });
  const { busy, message, save } = useSave(() => staffRequest(`/admin/cms/event-venues/${venue.slug}`, {
    method: "PATCH",
    body: { name: form.name, capacity: Number(form.capacity), description: form.description, imageUrl: form.imageUrl || undefined, imageAlt: form.imageAlt, isActive: form.isActive },
  }), onSaved);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Name"><input className={input} value={form.name} onChange={set("name")} /></Field>
      <Field label="Capacity (guests)"><input className={input} type="number" min="1" value={form.capacity} onChange={set("capacity")} /></Field>
      <div className="sm:col-span-2"><Field label="Description"><textarea className={input} rows={3} value={form.description} onChange={set("description")} /></Field></div>
      <Field label="Photo address (https)"><input className={input} value={form.imageUrl} onChange={set("imageUrl")} /></Field>
      <PhotoUpload section="banquet" onUploaded={(url) => setForm((f) => ({ ...f, imageUrl: url }))} />
      <Field label="Photo description"><input className={input} value={form.imageAlt} onChange={set("imageAlt")} /></Field>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={form.isActive} onChange={set("isActive")} /> Show on the website</label>
      <div className="sm:col-span-2"><SaveBar busy={busy} message={message} onSave={() => save()} /></div>
    </div>
  );
}

function PackageEditor({ pkg, onSaved }) {
  const [form, setForm] = useState({
    name: pkg.name, description: pkg.description, imageUrl: pkg.imageUrl ?? "", imageAlt: pkg.imageAlt ?? "",
    price: rupees(pkg.pricePerDayPaise), multi: rupees(pkg.multiDayPricePerDayPaise), minDays: String(pkg.minDays), maxDays: String(pkg.maxDays),
    deposit: String(pkg.depositPercent), inclusions: joinLines(pkg.inclusions), isActive: pkg.isActive,
  });
  const set = (key) => (event) => setForm({ ...form, [key]: event.target.type === "checkbox" ? event.target.checked : event.target.value });
  const { busy, message, save } = useSave(() => staffRequest(`/admin/cms/event-packages/${pkg.slug}`, {
    method: "PATCH",
    body: {
      name: form.name, description: form.description, imageUrl: form.imageUrl || undefined, imageAlt: form.imageAlt,
      pricePerDayPaise: toPaise(form.price), multiDayPricePerDayPaise: form.multi === "" ? undefined : toPaise(form.multi),
      minDays: Number(form.minDays), maxDays: Number(form.maxDays), depositPercent: Number(form.deposit),
      inclusions: lines(form.inclusions), isActive: form.isActive,
    },
  }), onSaved);
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label="Name"><input className={input} value={form.name} onChange={set("name")} /></Field>
      <Field label="Price per day (₹)"><input className={input} inputMode="decimal" value={form.price} onChange={set("price")} /></Field>
      <Field label="Price per day for multi-day events (₹)"><input className={input} inputMode="decimal" value={form.multi} onChange={set("multi")} /></Field>
      <Field label="Deposit (%)"><input className={input} type="number" min="0" max="100" value={form.deposit} onChange={set("deposit")} /></Field>
      <Field label="Minimum days"><input className={input} type="number" min="1" max="14" value={form.minDays} onChange={set("minDays")} /></Field>
      <Field label="Maximum days"><input className={input} type="number" min="1" max="14" value={form.maxDays} onChange={set("maxDays")} /></Field>
      <div className="sm:col-span-2"><Field label="Description"><textarea className={input} rows={3} value={form.description} onChange={set("description")} /></Field></div>
      <div className="sm:col-span-2"><Field label="Included (one per line)"><textarea className={input} rows={4} value={form.inclusions} onChange={set("inclusions")} /></Field></div>
      <Field label="Photo address (https)"><input className={input} value={form.imageUrl} onChange={set("imageUrl")} /></Field>
      <PhotoUpload section="banquet" onUploaded={(url) => setForm((f) => ({ ...f, imageUrl: url }))} />
      <Field label="Photo description"><input className={input} value={form.imageAlt} onChange={set("imageAlt")} /></Field>
      <label className="flex items-center gap-2 text-sm sm:col-span-2"><input type="checkbox" checked={form.isActive} onChange={set("isActive")} /> Show on the website</label>
      <div className="sm:col-span-2"><SaveBar busy={busy} message={message} onSave={() => save()} /></div>
    </div>
  );
}

function GalleryEditor({ section, images, onSaved }) {
  const [text, setText] = useState(photoLines(images));
  const { busy, message, save } = useSave(() => staffRequest(`/admin/cms/gallery/${section}`, {
    method: "PUT", body: { images: parsePhotos(text) },
  }), onSaved);
  return (
    <div>
      <Field label="Photos (one per line: address | description)" hint="Addresses must start with https://.">
        <textarea className={input} rows={5} value={text} onChange={(e) => setText(e.target.value)} />
      </Field>
      <PhotoUpload section="gallery" onUploaded={(url) => setText((t) => (t.trim() ? `${t.trim()}\n${url} | ` : `${url} | `))} />
      <SaveBar busy={busy} message={message} onSave={() => save()} />
    </div>
  );
}

export default function CmsPanel({ role, onSessionExpired }) {
  const [tab, setTab] = useState("Rooms");
  const [catalogue, setCatalogue] = useState(null);
  const [failed, setFailed] = useState(false);
  const [version, setVersion] = useState(0);
  const contentEditor = role === "owner" || role === "content_editor";

  useEffect(() => {
    let cancelled = false;
    staffRequest("/admin/cms")
      .then((data) => { if (!cancelled) setCatalogue(data); })
      .catch((error) => {
        if (cancelled) return;
        if (error.status === 401) onSessionExpired();
        else setFailed(true);
      });
    return () => { cancelled = true; };
  }, [version, onSessionExpired]);

  if (failed) return <p role="alert" className="mt-6">The content manager is temporarily unavailable.</p>;
  if (!catalogue) return <p role="status" className="mt-6">Loading content…</p>;
  const refresh = () => setVersion((v) => v + 1);

  return (
    <section className="mt-8 border-t border-line pt-6" aria-labelledby="cms-heading">
      <h2 id="cms-heading" className="font-heading text-2xl text-forest-900">Website content</h2>
      <p className="text-sm text-muted">Changes go live on the website within a minute.</p>
      <div role="tablist" className="mt-4 flex flex-wrap gap-2">
        {TABS.map((name) => (
          <button key={name} role="tab" aria-selected={tab === name} type="button" onClick={() => setTab(name)}
            className={`rounded-lg px-3 py-2 text-sm ${tab === name ? "bg-forest-800 text-white" : "border border-line"}`}>{name}</button>
        ))}
      </div>

      <div className="mt-5 space-y-4">
        {tab === "Rooms" && catalogue.roomTypes.map((room) => (
          <Editor key={`${room.slug}-${version}`} title={`${room.name} (${room.slug})`}>
            {contentEditor ? <RoomEditor room={room} onSaved={refresh} /> : <p className="text-sm text-muted">Only the owner or a content editor can change room content.</p>}
          </Editor>
        ))}
        {tab === "Rates & sale" && catalogue.roomTypes.map((room) => (
          <Editor key={`${room.slug}-rates-${version}`} title={`${room.name} — ${room.sale.isOpen ? "open" : "closed"} for booking`}>
            <RatesEditor room={room} onSaved={refresh} />
          </Editor>
        ))}
        {tab === "Pool" && catalogue.poolProducts.map((product) => (
          <Editor key={`${product.slug}-${version}`} title={`${product.name} (${product.kind === "party" ? "party" : "day pass"})`}>
            {contentEditor ? <PoolEditor product={product} onSaved={refresh} /> : <p className="text-sm text-muted">Only the owner or a content editor can change pool content.</p>}
          </Editor>
        ))}
        {tab === "Banquet" && (
          <>
            {catalogue.eventVenues.map((venue) => (
              <Editor key={`${venue.slug}-${version}`} title={`Venue: ${venue.name}`}>
                {contentEditor ? <VenueEditor venue={venue} onSaved={refresh} /> : <p className="text-sm text-muted">Only the owner or a content editor can change venues.</p>}
              </Editor>
            ))}
            {catalogue.eventPackages.map((pkg) => (
              <Editor key={`${pkg.slug}-${version}`} title={`Package: ${pkg.name}`}>
                {contentEditor ? <PackageEditor pkg={pkg} onSaved={refresh} /> : <p className="text-sm text-muted">Only the owner or a content editor can change packages.</p>}
              </Editor>
            ))}
          </>
        )}
        {tab === "Gallery" && ["home", "rooms", "pool", "banquet", "about"].map((section) => (
          <Editor key={`${section}-${version}`} title={`Gallery: ${section}`}>
            {contentEditor
              ? <GalleryEditor section={section} images={catalogue.gallery.filter((g) => g.section === section)} onSaved={refresh} />
              : <p className="text-sm text-muted">Only the owner or a content editor can change the gallery.</p>}
          </Editor>
        ))}
      </div>
    </section>
  );
}
