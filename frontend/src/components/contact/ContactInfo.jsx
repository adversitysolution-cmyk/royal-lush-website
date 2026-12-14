import { PiArrowUpRight, PiClock, PiEnvelopeSimple, PiMapPin, PiPhone } from "react-icons/pi";
import { CONTACT } from "../../data/contact";
import Button from "../ui/Button";

const PHONES = CONTACT.phones.map((p) => ({ label: p.display, href: `tel:${p.tel}` }));
const EMAIL = CONTACT.email;
const ADDRESS = CONTACT.address;
const MAPS = CONTACT.mapsUrl;

function Row({ icon: Icon, title, children }) {
  return (
    <div className="flex gap-5 py-6">
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-cream text-xl text-brand-heading">
        <Icon aria-hidden />
      </span>
      <div className="min-w-0">
        <h2 className="text-sm font-semibold uppercase tracking-[0.08em] text-brand-text/70">{title}</h2>
        <div className="mt-1.5 text-lg leading-7 text-brand-text">{children}</div>
      </div>
    </div>
  );
}

const linkClass = "break-words text-brand-heading underline-offset-4 transition-colors hover:underline";

export default function ContactInfo() {
  return (
    <aside aria-label="Contact details" className="lg:pt-4">
      <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-heading">Talk to us</p>
      <h2 className="mt-3 font-heading text-[34px] leading-[1.15] text-brand-heading sm:text-[40px]">
        We are here to help with stays, events and questions.
      </h2>

      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        <Button as="a" href={PHONES[0].href} arrow={false} block>Call now</Button>
        <Button as="a" href={`mailto:${EMAIL}`} variant="secondary" arrow={false} block>Email us</Button>
      </div>

      <div className="mt-10 divide-y divide-brand-border border-y border-brand-border">
        <Row icon={PiPhone} title="Phone">
          <ul className="flex flex-col gap-1">
            {PHONES.map((p) => (
              <li key={p.href}>
                <a href={p.href} className={linkClass}>{p.label}</a>
              </li>
            ))}
          </ul>
        </Row>
        <Row icon={PiEnvelopeSimple} title="Email">
          <a href={`mailto:${EMAIL}`} className={linkClass}>{EMAIL}</a>
        </Row>
        <Row icon={PiMapPin} title="Address">
          <address className="not-italic">{ADDRESS}</address>
          <a
            href={MAPS}
            target="_blank"
            rel="noreferrer"
            className="mt-2 inline-flex items-center gap-1.5 text-base font-medium text-brand-heading underline-offset-4 hover:underline"
          >
            Open in maps <PiArrowUpRight aria-hidden />
          </a>
        </Row>
        <Row icon={PiClock} title="Opening hours">
          <ul className="flex flex-col gap-1">
            {CONTACT.hours.map((h) => <li key={h}>{h}</li>)}
          </ul>
        </Row>
      </div>
    </aside>
  );
}
