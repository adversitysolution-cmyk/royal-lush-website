import { Link } from "react-router-dom";
import Button from "../components/ui/Button";

/** Shown for any address that is not a page. It is kept out of search results. */
export default function NotFoundPage() {
  return (
    <section className="flex min-h-[60vh] flex-col items-center justify-center px-4 py-24 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-heading">Error 404</p>
      <h1 className="mt-3 font-heading text-[40px] leading-tight text-brand-heading sm:text-[52px]">This page could not be found</h1>
      <p className="mt-4 max-w-[520px] text-lg leading-8 text-brand-text">
        The address may have changed or been typed incorrectly. You can return home or browse our rooms, venues and pool.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-4">
        <Button as={Link} to="/">Back to home</Button>
        <Button as={Link} to="/accommodations" variant="secondary" arrow={false}>Accommodations</Button>
      </div>
    </section>
  );
}
