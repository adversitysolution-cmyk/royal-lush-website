import { useId, useState } from "react";
import { HiChevronDown } from "react-icons/hi2";

/**
 * One question and answer. Pass `open` and `onToggle` to control it from a group,
 * or leave them out to let it open and close on its own.
 */
export function AccordionItem({ question, answer, defaultOpen = false, open: openProp, onToggle }) {
  const [openState, setOpenState] = useState(defaultOpen);
  const controlled = openProp !== undefined;
  const open = controlled ? openProp : openState;
  const toggle = () => (controlled ? onToggle?.() : setOpenState((o) => !o));
  const id = useId();
  return (
    <div className="border-b border-brand-border">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={`${id}-panel`}
          onClick={toggle}
          className="flex w-full items-center justify-between gap-6 py-5 text-left font-heading text-xl leading-snug text-brand-heading transition-colors hover:text-brand-copper-text sm:text-2xl"
        >
          {question}
          <HiChevronDown
            aria-hidden
            className={`shrink-0 text-xl transition-transform duration-300 motion-reduce:transition-none ${open ? "rotate-180" : ""}`}
          />
        </button>
      </h3>
      <div
        id={`${id}-panel`}
        role="region"
        className={`grid transition-[grid-template-rows] duration-300 ease-out motion-reduce:transition-none ${open ? "grid-rows-[1fr]" : "grid-rows-[0fr]"}`}
      >
        <div className="overflow-hidden">
          <p className="pb-6 pr-10 text-base leading-8 text-brand-text">{answer}</p>
        </div>
      </div>
    </div>
  );
}

/** A list of questions where opening one question closes the others. */
export function AccordionGroup({ items, defaultOpen = 0 }) {
  const [openIndex, setOpenIndex] = useState(defaultOpen);
  return (
    <div>
      {items.map((item, i) => (
        <AccordionItem
          key={i}
          question={item.question}
          answer={item.answer}
          open={openIndex === i}
          onToggle={() => setOpenIndex(openIndex === i ? null : i)}
        />
      ))}
    </div>
  );
}
