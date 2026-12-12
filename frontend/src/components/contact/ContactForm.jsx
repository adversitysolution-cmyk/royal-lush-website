import { useId, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { PiUserCircle, PiEnvelopeOpen, PiPhoneCall, PiNewspaper, PiArrowUpRight } from "react-icons/pi";
import { RollText, SwapIcon } from "../ui/ButtonParts";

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

const labelClass = "mb-1.5 block text-sm font-medium uppercase tracking-[0.5px] text-brand-heading";
const inputClass =
  "w-full rounded-xl border bg-white text-lg text-brand-dark outline-none transition-colors placeholder:text-brand-text/75 focus-visible:border-brand-heading focus-visible:ring-2 focus-visible:ring-brand-heading/20";

export default function ContactForm() {
  const id = useId();
  const reduceMotion = useReducedMotion();
  const formRef = useRef(null);
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState({});
  const [sent, setSent] = useState(false);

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
    // Client-side only: nothing is sent anywhere.
    setSent(true);
    setValues(empty);
  };

  const describedBy = (key) => (errors[key] ? `${id}-${key}-error` : undefined);
  const errorText = (key) =>
    errors[key] && (
      <p id={`${id}-${key}-error`} className="mt-1.5 text-sm text-[#b42318]">
        {errors[key]}
      </p>
    );

  return (
    <section className="px-4 py-20 sm:px-[15px] lg:py-[140px]">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 40 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-60px" }}
        transition={{ duration: 0.8, ease: "easeOut" }}
        className="mx-auto max-w-[1290px] rounded-3xl bg-[#f3f1ef] px-5 py-10 sm:p-10 lg:p-[84px]"
      >
        <form ref={formRef} noValidate onSubmit={handleSubmit} aria-label="Contact form">
          <div className="grid gap-[17px] md:grid-cols-2 lg:grid-cols-[268px_268px_minmax(0,1fr)]">
            {fields.map((f) => (
              <div key={f.key} className={f.key === "phone" ? "lg:col-start-1 lg:row-start-2" : ""}>
                <label htmlFor={`${id}-${f.key}`} className={labelClass}>
                  {f.label}
                  {f.required && (
                    <span aria-hidden className="text-brand-copper-text">
                      {" "}
                      *
                    </span>
                  )}
                </label>
                <div className="relative">
                  <f.icon aria-hidden className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-xl text-brand-text/60" />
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
                    className={`${inputClass} h-14 pl-[52px] pr-[18px] ${errors[f.key] ? "border-[#b42318]" : "border-transparent"}`}
                  />
                </div>
                {errorText(f.key)}
              </div>
            ))}

            <div className="flex flex-col md:col-span-2 lg:col-span-1 lg:col-start-3 lg:row-span-2 lg:row-start-1">
              <label htmlFor={`${id}-message`} className={labelClass}>
                Message
                <span aria-hidden className="text-brand-copper-text">
                  {" "}
                  *
                </span>
              </label>
              <textarea
                id={`${id}-message`}
                name="message"
                required
                rows={4}
                aria-invalid={errors.message ? true : undefined}
                aria-describedby={describedBy("message")}
                placeholder="Enter your message..."
                value={values.message}
                onChange={update("message")}
                className={`${inputClass} min-h-[129px] flex-1 resize-y p-5 ${errors.message ? "border-[#b42318]" : "border-transparent"}`}
              />
              {errorText("message")}
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center lg:mt-[45px]">
            <button
              type="submit"
              className="btn-cta group relative inline-flex h-14 items-center rounded-full border border-brand-border bg-brand-dark pl-[33px] pr-[70px] text-lg font-medium uppercase text-white"
            >
              <RollText>Send Your Message</RollText>
              <span
                aria-hidden
                className="absolute right-[7px] top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white text-xl text-brand-dark"
              >
                <SwapIcon icon={PiArrowUpRight} diagonal />
              </span>
            </button>
            <p role="status" className="mt-4 text-center text-base text-brand-heading empty:mt-0">
              {sent ? "Thank you! Your message has been received — our team will get back to you soon." : ""}
            </p>
          </div>
        </form>
      </motion.div>
    </section>
  );
}
