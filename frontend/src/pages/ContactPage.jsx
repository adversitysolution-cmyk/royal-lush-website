import RoomsPageTitle from "../components/rooms/RoomsPageTitle";
import ContactInfo from "../components/contact/ContactInfo";
import ContactForm from "../components/contact/ContactForm";

export default function ContactPage() {
  return (
    <>
      <RoomsPageTitle
        title="Contact Us"
        crumbs={[{ label: "Home", to: "/" }, { label: "Contact" }]}
      />
      <section className="px-4 py-16 sm:px-6 lg:px-[15px] lg:py-24">
        <div className="mx-auto grid max-w-[1290px] gap-12 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] lg:gap-16">
          <ContactInfo />
          <ContactForm />
        </div>
      </section>
    </>
  );
}
