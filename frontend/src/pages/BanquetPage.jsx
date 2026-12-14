import BanquetHero from "../components/banquet/BanquetHero";
import VenuePackages from "../components/banquet/VenuePackages";
import AvailabilityServices from "../components/banquet/AvailabilityServices";
import CelebrateTabs from "../components/banquet/CelebrateTabs";
import CelebrationCTA from "../components/banquet/CelebrationCTA";
import BanquetTestimonials from "../components/banquet/BanquetTestimonials";
import BanquetEnquiry from "../components/banquet/BanquetEnquiry";

/** Banquet & Wedding page, rebuilt section by section from theroyallush.com/banquet-wedding. */
export default function BanquetPage() {
  return (
    <>
      <BanquetHero />
      <VenuePackages />
      <AvailabilityServices />
      <CelebrateTabs />
      <CelebrationCTA />
      <BanquetEnquiry />
      <BanquetTestimonials />
    </>
  );
}
