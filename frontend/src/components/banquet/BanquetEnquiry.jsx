import EnquiryForm from "../ui/EnquiryForm";
import { usePublicData } from "../../lib/usePublicData";

/** Enquiry form for venue packages. The package choices come from the content manager. */
export default function BanquetEnquiry() {
  const { data } = usePublicData("/api/v1/banquet");
  const packages = (data?.packages ?? []).map((p) => p.name);
  return (
    <section id="banquet-enquiry" className="scroll-mt-32 bg-[#fcf7e1] px-4 py-16 sm:px-6 lg:px-[15px] lg:py-24">
      <div className="mx-auto max-w-[900px] rounded-3xl border border-brand-border bg-white p-6 shadow-[0_18px_40px_rgba(4,28,0,0.08)] sm:p-10">
        <p className="text-sm font-semibold uppercase tracking-[0.12em] text-brand-heading">Plan your celebration</p>
        <h2 className="mt-2 font-heading text-[32px] leading-tight text-brand-heading sm:text-[38px]">Enquire about a venue</h2>
        <p className="mt-3 text-base leading-7 text-brand-text">Share your dates and guest count. Our team will check availability and reply by email.</p>
        <div className="mt-8">
          <EnquiryForm
            kind="banquet"
            extraFields={[
              { name: "package", label: "Venue package", type: "select", options: packages, required: true },
              { name: "startDate", label: "Event start date", type: "date", required: true },
              { name: "endDate", label: "Event end date", type: "date", required: true, min: "startDate" },
              { name: "guests", label: "Number of guests", type: "number", max: 5000, required: true },
            ]}
            messageLabel="Tell us about your event"
            submitLabel="Send venue enquiry"
            successTitle="Thank you for your enquiry."
            successText="We will email you once we have checked availability for your dates."
          />
        </div>
      </div>
    </section>
  );
}
