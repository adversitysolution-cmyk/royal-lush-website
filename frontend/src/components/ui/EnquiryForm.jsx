import { useId, useState } from "react";
import { sendEnquiry } from "../../lib/enquiries";
import DatePicker from "./DatePicker";
import Button from "./Button";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const inputClass =
  "w-full rounded-2xl border bg-brand-field text-base text-brand-text outline-none transition-colors placeholder:text-brand-text/50 hover:border-brand-heading focus-visible:border-brand-heading focus-visible:ring-2 focus-visible:ring-brand-heading/20";
const labelClass = "mb-2 block text-sm font-semibold uppercase tracking-[0.06em] text-brand-heading";

/**
 * One enquiry form for the whole site. `kind` says where it goes (contact, pool, banquet).
 * `extraFields` are the details specific to that page: { name, label, type: text|number|date|select, options?, required? }.
 */
export default function EnquiryForm({ kind, extraFields = [], messageRequired = false, messageLabel = "Message", submitLabel = "Send enquiry", successTitle, successText }) {
  const id = useId();
  const emptyDetails = Object.fromEntries(extraFields.map((f) => [f.name, ""]));
  const [values, setValues] = useState({ name: "", email: "", phone: "", message: "", website: "", ...emptyDetails });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle"); // idle | sending | sent | failed
  const [failure, setFailure] = useState("");

  const set = (key) => (value) => {
    const v = value?.target ? value.target.value : value;
    setValues((prev) => ({ ...prev, [key]: v }));
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }));
  };

  const validate = () => {
    const e = {};
    if (!values.name.trim()) e.name = "Please enter your name.";
    if (!values.email.trim()) e.email = "Please enter your email address.";
    else if (!EMAIL.test(values.email.trim())) e.email = "Please enter a valid email address.";
    if (values.phone.trim() && !/^[+\d][\d\s()-]{6,}$/.test(values.phone.trim())) e.phone = "Please enter a valid phone number.";
    if (messageRequired && !values.message.trim()) e.message = "Please write your message.";
    for (const f of extraFields) {
      if (f.required && !String(values[f.name]).trim()) e[f.name] = `Please choose ${f.label.toLowerCase()}.`;
    }
    return e;
  };

  const submit = async (event) => {
    event.preventDefault();
    const found = validate();
    setErrors(found);
    if (Object.keys(found).length) return;
    setStatus("sending");
    setFailure("");
    const details = Object.fromEntries(extraFields.map((f) => [f.name, f.type === "number" ? Number(values[f.name]) || null : values[f.name] || null]));
    const result = await sendEnquiry({
      kind,
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim() || undefined,
      message: values.message.trim() || undefined,
      details,
      website: values.website || undefined,
    });
    if (result.ok) {
      setStatus("sent");
      setValues({ name: "", email: "", phone: "", message: "", website: "", ...emptyDetails });
    } else {
      setStatus("failed");
      setFailure(result.message);
    }
  };

  if (status === "sent") {
    return (
      <div role="status" className="rounded-2xl bg-brand-cream p-8 text-center">
        <p className="font-heading text-2xl text-brand-heading">{successTitle ?? "Thank you for your enquiry."}</p>
        <p className="mt-2 text-base text-brand-text">{successText ?? "Our team will reply to you by email soon."}</p>
        <button type="button" onClick={() => setStatus("idle")} className="mt-5 text-base font-medium text-brand-heading underline underline-offset-4">
          Send another enquiry
        </button>
      </div>
    );
  }

  const error = (key) => errors[key] && <p className="mt-1.5 text-sm text-[#b42318]">{errors[key]}</p>;
  const invalid = (key) => (errors[key] ? "border-[#b42318]" : "border-brand-border");

  return (
    <form noValidate onSubmit={submit} aria-label={`${kind} enquiry form`} className="grid gap-5 md:grid-cols-2">
      <div>
        <label htmlFor={`${id}-name`} className={labelClass}>Your name<span aria-hidden className="text-brand-copper-text"> *</span></label>
        <input id={`${id}-name`} value={values.name} onChange={set("name")} autoComplete="name" aria-invalid={!!errors.name} className={`${inputClass} h-14 px-4 ${invalid("name")}`} />
        {error("name")}
      </div>
      <div>
        <label htmlFor={`${id}-email`} className={labelClass}>Email<span aria-hidden className="text-brand-copper-text"> *</span></label>
        <input id={`${id}-email`} type="email" value={values.email} onChange={set("email")} autoComplete="email" aria-invalid={!!errors.email} className={`${inputClass} h-14 px-4 ${invalid("email")}`} />
        {error("email")}
      </div>
      <div>
        <label htmlFor={`${id}-phone`} className={labelClass}>Phone</label>
        <input id={`${id}-phone`} type="tel" value={values.phone} onChange={set("phone")} autoComplete="tel" aria-invalid={!!errors.phone} className={`${inputClass} h-14 px-4 ${invalid("phone")}`} />
        {error("phone")}
      </div>

      {extraFields.map((f) => (
        <div key={f.name} className={f.type === "date" || f.type === "select" ? "" : ""}>
          {f.type === "date" ? (
            <>
              <DatePicker label={f.label} required={f.required} value={values[f.name]} min={f.min ? values[f.min] : undefined} onChange={set(f.name)} />
              {error(f.name)}
            </>
          ) : (
            <>
              <label htmlFor={`${id}-${f.name}`} className={labelClass}>
                {f.label}{f.required && <span aria-hidden className="text-brand-copper-text"> *</span>}
              </label>
              {f.type === "select" ? (
                <select id={`${id}-${f.name}`} value={values[f.name]} onChange={set(f.name)} aria-invalid={!!errors[f.name]} className={`${inputClass} h-14 px-4 ${invalid(f.name)}`}>
                  <option value="">Choose one</option>
                  {f.options.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              ) : (
                <input
                  id={`${id}-${f.name}`}
                  type={f.type ?? "text"}
                  min={f.type === "number" ? 1 : undefined}
                  max={f.max}
                  inputMode={f.type === "number" ? "numeric" : undefined}
                  value={values[f.name]}
                  onChange={set(f.name)}
                  aria-invalid={!!errors[f.name]}
                  className={`${inputClass} h-14 px-4 ${invalid(f.name)}`}
                />
              )}
              {error(f.name)}
            </>
          )}
        </div>
      ))}

      <div className="md:col-span-2">
        <label htmlFor={`${id}-message`} className={labelClass}>
          {messageLabel}{messageRequired && <span aria-hidden className="text-brand-copper-text"> *</span>}
        </label>
        <textarea id={`${id}-message`} rows={4} value={values.message} onChange={set("message")} aria-invalid={!!errors.message} placeholder="Tell us what you have in mind." className={`${inputClass} min-h-[120px] resize-y p-4 ${invalid("message")}`} />
        {error("message")}
      </div>

      {/* Hidden from people; robots fill it in. */}
      <div aria-hidden className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label>Leave this empty<input tabIndex={-1} autoComplete="off" value={values.website} onChange={set("website")} /></label>
      </div>

      <div className="md:col-span-2">
        {failure && <p role="alert" className="mb-4 rounded-xl bg-[#fdecea] p-4 text-sm text-[#b42318]">{failure}</p>}
        <Button type="submit" disabled={status === "sending"} block>{status === "sending" ? "Sending…" : submitLabel}</Button>
      </div>
    </form>
  );
}
