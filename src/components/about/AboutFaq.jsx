import { useId, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { HiChevronDown } from "react-icons/hi2";

const faqs = [
  {
    q: "Will I receive a booking confirmation?",
    a: "Yes! Once your booking is successfully completed, you will receive a confirmation via email or SMS to your registered contact details. The confirmation will include your booking reference number and all the important details of your reservation. If you do not receive it, please check your spam or junk folder or contact our customer support team for assistance.",
  },
  {
    q: "Can I cancel or change my booking?",
    a: "Yes, you can cancel or change your booking, subject to our booking policy. Please contact our customer support team or visit the Manage Booking section for assistance.",
  },
  {
    q: "What payment methods are accepted?",
    a: "We accept multiple payment methods, including credit cards, debit cards, UPI, net banking, and digital wallets, depending on availability. You can view the available options during checkout.",
  },
  {
    q: "What time is check-in and check-out?",
    a: "Our standard check-in and check-out times depend on the property and booking type. Please refer to your booking confirmation for the exact timings. If you require an early check-in or late check-out, please contact us in advance. These requests are subject to availability and may incur additional charges.",
  },
  {
    q: "Is my payment information secure?",
    a: "Yes, we prioritize the security of your payment information and use appropriate safeguards to help protect your transactions. For your safety, always make payments through our official website and never share your PIN or OTP with anyone.",
  },
];

function FaqItem({ item, index, isOpen, onToggle, baseId, reduceMotion }) {
  const btnId = `${baseId}-q${index}`;
  const panelId = `${baseId}-a${index}`;
  return (
    <div
      className={`overflow-hidden rounded-xl border transition-colors ${
        isOpen ? "border-brand-border bg-white" : "border-transparent bg-[#f3f1ef]"
      }`}
    >
      <h3>
        <button
          type="button"
          id={btnId}
          aria-expanded={isOpen}
          aria-controls={panelId}
          onClick={onToggle}
          className="flex w-full items-center justify-between gap-4 rounded-xl py-[19px] pl-4 pr-4 text-left font-heading transition-colors hover:bg-black/[0.03] text-xl leading-[1.25] text-brand-heading sm:pl-[25px] sm:pr-5 sm:text-[32px] sm:leading-[38.4px]"
        >
          <span className="flex gap-2.5 sm:gap-3">
            <span className="shrink-0">{String(index + 1).padStart(2, "0")}</span>
            <span>{item.q}</span>
          </span>
          <HiChevronDown
            aria-hidden
            className={`h-[35px] w-[35px] shrink-0 p-1 text-[#362618] transition-transform duration-300 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>
      </h3>
      <motion.div
        id={panelId}
        role="region"
        aria-labelledby={btnId}
        hidden={!isOpen}
        initial={false}
        animate={{ height: isOpen ? "auto" : 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.3 }}
        className="overflow-hidden"
      >
        <p className="px-4 pb-[25px] pt-[5px] text-lg leading-[30px] text-brand-text sm:pl-[90px] sm:pr-[60px]">
          {item.a}
        </p>
      </motion.div>
    </div>
  );
}

export default function AboutFaq() {
  const [open, setOpen] = useState(0);
  const baseId = useId();
  const reduceMotion = useReducedMotion();

  return (
    <section className="bg-white px-4 py-24 sm:px-[15px] lg:py-[140px]">
      <div className="mx-auto max-w-[1290px] text-center">
        <p className="text-base font-medium uppercase leading-6 tracking-[0.96px] text-brand-dark">General Questions</p>
        <h2 className="mt-2.5 font-heading text-[36px] leading-[1.2] text-brand-heading sm:text-5xl lg:text-[60px] lg:leading-[78px]">
          Frequently Asked Question
        </h2>
      </div>
      <div className="mx-auto mt-12 flex max-w-[850px] flex-col gap-6 lg:mt-[75px]">
        {faqs.map((f, i) => (
          <FaqItem
            key={f.q}
            item={f}
            index={i}
            isOpen={open === i}
            onToggle={() => setOpen(open === i ? null : i)}
            baseId={baseId}
            reduceMotion={reduceMotion}
          />
        ))}
      </div>
    </section>
  );
}
