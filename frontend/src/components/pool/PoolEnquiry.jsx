import EnquiryForm from "../ui/EnquiryForm";
import { usePublicData } from "../../lib/usePublicData";

/** Enquiry form for day passes and pool parties. The pass choices come from the content manager. */
export default function PoolEnquiry() {
  const { data } = usePublicData("/api/v1/pool");
  const passes = (data?.passes ?? []).map((p) => p.name);
  return (
    <section id="pool-enquiry" className="scroll-mt-32 bg-white px-4 py-16 sm:px-6 lg:px-[15px] lg:py-24">
      <div className="mx-auto max-w-[900px] rounded-3xl border border-brand-border bg-white p-6 shadow-[0_18px_40px_rgba(4,28,0,0.08)] sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-heading">Plan your visit</p>
        <h2 className="mt-2 font-heading text-[32px] leading-tight text-brand-heading sm:text-[38px]">Enquire about the pool</h2>
        <p className="mt-3 text-base leading-7 text-brand-text">Tell us the day and number of guests, and our team will confirm the pass or pool party for you.</p>
        <div className="mt-8">
          <EnquiryForm
            kind="pool"
            extraFields={[
              { name: "product", label: "What are you interested in?", type: "select", options: passes, required: true },
              { name: "visitDate", label: "Visit date", type: "date", required: true },
              { name: "guests", label: "Number of guests", type: "number", max: 500, required: true },
            ]}
            messageLabel="Anything else we should know?"
            submitLabel="Send pool enquiry"
            successTitle="Thank you for your enquiry."
            successText="We will email you to confirm your visit."
          />
        </div>
      </div>
    </section>
  );
}
