import { useId, useRef, useState } from "react";
import { PiUserCircle, PiEnvelopeOpen, PiPhoneCall, PiNewspaper } from "react-icons/pi";
import { sendEnquiry } from "../../lib/enquiries";
import Button from "../ui/Button";

const empty = { name: "", email: "", phone: "", subject: "", message: "" };

const fields = [
  { key: "name", label: "Your Name", type: "text", placeholder: "Enter your name", icon: PiUserCircle, autoComplete: "name", required: true },
  { key: "email", label: "Email", type: "email", placeholder: "Enter your email", icon: PiEnvelopeOpen, autoComplete: "email", required: true },
  { key: "phone", label: "Phone", type: "tel", placeholder: "Phone Number", icon: PiPhoneCall, autoComplete: "tel" },
  { key: "subject", label: "Subject", type: "text", placeholder: "Subject", icon: PiNewspaper, autoComplete: "off" },
];

function validate(v) {
  const e = {};
  if (!v.name.trim()) e.name = "Please enter your name.";
  if (!v.email.trim()) e.email = "Please enter your email address.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "Please enter a valid email address.";
  if (v.phone.trim() && !/^[+\d][\d\s()-]{6,}$/.test(v.phone.trim())) e.phone = "Please enter a valid phone number.";
  if (!v.message.trim()) e.message = "Please enter your message.";
  return e;
}

const labelClass = "mb-2 block text-sm font-semibold uppercase tracking-[0.06em] text-brand-heading";
const inputClass =
  "w-full rounded-2xl border bg-brand-field text-base text-brand-text outline-none transition-colors placeholder:text-brand-text/50 hover:border-brand-heading focus-visible:border-brand-heading focus-visible:ring-2 focus-visible:ring-brand-heading/20";

export default function ContactForm() {
  const id = useId();
  const formRef = useRef(null);
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState("");

  const update = (key) => (e) => {
    const value = e.target.value;
    setValues((v) => ({ ...v, [key]: value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
    setSent(false);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    const first = Object.keys(found)[0];
    if (first) {
      setSent(false);
      formRef.current?.querySelector(`[name="${first}"]`)?.focus();
      return;
    }
    setSending(true);
    setFailure("");
    sendEnquiry({
      kind: "contact",
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim() || undefined,
      subject: values.subject.trim() || undefined,
      message: values.message.trim(),
    }).then((result) => {
      setSending(false);
      if (result.ok) {
        setSent(true);
        setValues(empty);
      } else {
        setFailure(result.message);
      }
    });
  };

  const describedBy = (key) => (errors[key] ? `${id}-${key}-error` : undefined);
  const errorText = (key) =>
    errors[key] && (
      <p id={`${id}-${key}-error`} className="mt-1.5 text-sm text-[#b42318]">
        {errors[key]}
      </p>
    );

  return (
    <div className="rounded-3xl border border-brand-border bg-white p-6 shadow-[0_18px_40px_rgba(4,28,0,0.08)] sm:p-10">
      <h2 className="font-heading text-[30px] leading-tight text-brand-heading">Send us a message</h2>
      <p className="mt-2 text-base text-brand-text">Fields marked with * are required.</p>

      {sent ? (
        <div role="status" className="mt-8 rounded-2xl bg-brand-cream p-8 text-center">
          <p className="font-heading text-2xl text-brand-heading">Thank you for your message.</p>
          <p className="mt-2 text-base text-brand-text">Our team will get back to you soon.</p>
          <button type="button" onClick={() => setSent(false)} className="mt-5 text-base font-medium text-brand-heading underline underline-offset-4">
            Send another message
          </button>
        </div>
      ) : (
        <form ref={formRef} noValidate onSubmit={handleSubmit} aria-label="Contact form" className="mt-8">
          <div className="grid gap-x-5 gap-y-6 md:grid-cols-2">
            {fields.map((f) => (
              <div key={f.key}>
                <label htmlFor={`${id}-${f.key}`} className={labelClass}>
                  {f.label}
                  {f.required && <span aria-hidden className="text-brand-copper-text"> *</span>}
                </label>
                <div className="relative">
                  <f.icon aria-hidden className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-xl text-brand-text/55" />
                  <input
                    id={`${id}-${f.key}`}
                    name={f.key}
                    type={f.type}
                    autoComplete={f.autoComplete}
                    inputMode={f.type === "tel" ? "tel" : undefined}
                    required={f.required}
                    aria-invalid={errors[f.key] ? true : undefined}
                    aria-describedby={describedBy(f.key)}
                    placeholder={f.placeholder}
                    value={values[f.key]}
                    onChange={update(f.key)}
                    className={`${inputClass} h-14 pl-12 pr-4 ${errors[f.key] ? "border-[#b42318]" : "border-brand-border"}`}
                  />
                </div>
                {errorText(f.key)}
              </div>
            ))}

            <div className="md:col-span-2">
              <label htmlFor={`${id}-message`} className={labelClass}>
                Message<span aria-hidden className="text-brand-copper-text"> *</span>
              </label>
              <textarea
                id={`${id}-message`}
                name="message"
                required
                rows={5}
                aria-invalid={errors.message ? true : undefined}
                aria-describedby={describedBy("message")}
                placeholder="Tell us what you need: dates, number of guests, or your event."
                value={values.message}
                onChange={update("message")}
                className={`${inputClass} min-h-[150px] resize-y p-4 ${errors.message ? "border-[#b42318]" : "border-brand-border"}`}
              />
              {errorText("message")}
            </div>
          </div>

          {failure && <p role="alert" className="mt-6 rounded-xl bg-[#fdecea] p-4 text-sm text-[#b42318]">{failure}</p>}
          <Button type="submit" disabled={sending} block>{sending ? "Sending…" : "Send message"}</Button>
        </form>
      )}
    </div>
  );
}
