import { useId, useMemo, useRef, useState } from "react";
import { HiOutlineSearch } from "react-icons/hi";
import RoomsPageTitle from "../components/rooms/RoomsPageTitle";
import { AccordionGroup } from "../components/ui/Accordion";
import { faqCategories } from "../data/faq";

export default function FaqPage() {
  const [active, setActive] = useState(faqCategories[0].id);
  const [query, setQuery] = useState("");
  const tabRefs = useRef({});
  const baseId = useId();

  const searching = query.trim().length > 0;
  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    return faqCategories.flatMap((c) =>
      c.items.filter((i) => (i.q + " " + i.a).toLowerCase().includes(q)).map((i) => ({ ...i, category: c.label }))
    );
  }, [query]);

  // Arrow keys move between tabs, as the tab pattern expects.
  const onTabKey = (e, index) => {
    const last = faqCategories.length - 1;
    let next = null;
    if (e.key === "ArrowRight") next = index === last ? 0 : index + 1;
    if (e.key === "ArrowLeft") next = index === 0 ? last : index - 1;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = last;
    if (next === null) return;
    e.preventDefault();
    const id = faqCategories[next].id;
    setActive(id);
    tabRefs.current[id]?.focus();
  };

  const current = faqCategories.find((c) => c.id === active);

  return (
    <>
      <RoomsPageTitle title="Frequently Asked Questions" crumbs={[{ label: "Home", to: "/" }, { label: "FAQ" }]} />

      <section className="px-4 py-16 sm:px-6 lg:px-[15px] lg:py-24">
        <div className="mx-auto max-w-[960px]">
          <label htmlFor={`${baseId}-search`} className="block">
            <span className="sr-only">Search questions</span>
            <span className="relative block">
              <HiOutlineSearch aria-hidden className="pointer-events-none absolute left-5 top-1/2 -translate-y-1/2 text-xl text-brand-text/60" />
              <input
                id={`${baseId}-search`}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search questions, for example: refund, pool, check-in"
                className="h-14 w-full rounded-full border border-brand-border bg-brand-field pl-14 pr-6 text-base text-brand-text outline-none transition-colors placeholder:text-brand-text/50 hover:border-brand-heading focus-visible:border-brand-heading focus-visible:ring-2 focus-visible:ring-brand-heading/20"
              />
            </span>
          </label>

          {!searching && (
            <div role="tablist" aria-label="Question categories" className="mt-8 flex flex-wrap gap-2">
              {faqCategories.map((c, i) => {
                const selected = c.id === active;
                return (
                  <button
                    key={c.id}
                    ref={(el) => (tabRefs.current[c.id] = el)}
                    id={`${baseId}-tab-${c.id}`}
                    role="tab"
                    type="button"
                    aria-selected={selected}
                    aria-controls={`${baseId}-panel`}
                    tabIndex={selected ? 0 : -1}
                    onClick={() => setActive(c.id)}
                    onKeyDown={(e) => onTabKey(e, i)}
                    className={`rounded-full px-5 py-2.5 text-base font-medium transition-colors ${
                      selected ? "bg-brand-dark text-white" : "border border-brand-border bg-white text-brand-heading hover:border-brand-heading"
                    }`}
                  >
                    {c.label}
                  </button>
                );
              })}
            </div>
          )}

          {searching ? (
            <div className="mt-10" aria-live="polite">
              <p className="text-base text-brand-text">
                {results.length} {results.length === 1 ? "question matches" : "questions match"} “{query.trim()}”
              </p>
              <div className="mt-4">
                <AccordionGroup
                  key={query.trim()}
                  defaultOpen={null}
                  items={results.map((item) => ({
                    question: (
                      <span>
                        <span className="mr-3 align-middle text-xs font-semibold uppercase tracking-[0.08em] text-brand-copper-text">{item.category}</span>
                        {item.q}
                      </span>
                    ),
                    answer: item.a,
                  }))}
                />
              </div>
              {results.length === 0 && (
                <p className="mt-6 text-base text-brand-text">
                  No matching questions. Try another word, or <a href="/contact" className="underline">contact us</a>.
                </p>
              )}
            </div>
          ) : (
            <div
              role="tabpanel"
              id={`${baseId}-panel`}
              aria-labelledby={`${baseId}-tab-${active}`}
              className="mt-10"
            >
              <AccordionGroup
                key={current.id}
                defaultOpen={0}
                items={current.items.map((item) => ({ question: item.q, answer: item.a }))}
              />
            </div>
          )}

          <p className="mt-12 rounded-2xl bg-brand-cream p-6 text-base text-brand-text">
            Didn’t find your answer? <a href="/contact" className="font-medium text-brand-heading underline underline-offset-4">Contact our team</a>. We are happy to help.
          </p>
        </div>
      </section>
    </>
  );
}
