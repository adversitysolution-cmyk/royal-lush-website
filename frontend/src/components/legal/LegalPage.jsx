import RoomsPageTitle from "../rooms/RoomsPageTitle";

/** Shared layout for policy pages: a contents list beside the text, one section per heading. */
export default function LegalPage({ title, updated, intro, sections }) {
  return (
    <>
      <RoomsPageTitle title={title} crumbs={[{ label: "Home", to: "/" }, { label: title }]} />
      <section className="px-4 py-16 sm:px-6 lg:px-[15px] lg:py-24">
        <div className="mx-auto grid max-w-[1290px] gap-12 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-20">
          <nav aria-label="On this page" className="lg:sticky lg:top-32 lg:self-start">
            <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-heading">On this page</p>
            <ol className="mt-4 flex flex-col gap-2.5 text-base">
              {sections.map((s) => (
                <li key={s.id}>
                  <a href={`#${s.id}`} className="text-brand-text transition-colors hover:text-brand-heading">
                    {s.title.replace(/^\d+\.\s*/, "")}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <article className="max-w-[760px]">
            <p className="text-sm text-brand-text/70">Last updated: {updated}</p>
            {intro && <p className="mt-4 text-lg leading-8 text-brand-text">{intro}</p>}
            <div className="mt-10 space-y-12">
              {sections.map((s) => (
                <section key={s.id} id={s.id} className="scroll-mt-32">
                  <h2 className="font-heading text-[28px] leading-tight text-brand-heading">{s.title}</h2>
                  <div className="mt-4 space-y-4 text-base leading-8 text-brand-text">
                    {s.body.map((block, i) =>
                      typeof block === "string" ? (
                        <p key={i}>{block}</p>
                      ) : (
                        <ul key={i} className="ml-5 list-disc space-y-2 marker:text-brand-copper-text">
                          {block.list.map((item) => <li key={item}>{item}</li>)}
                        </ul>
                      )
                    )}
                  </div>
                </section>
              ))}
            </div>
          </article>
        </div>
      </section>
    </>
  );
}
