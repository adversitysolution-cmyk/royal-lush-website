import Hero from "../components/Hero";
import AboutExperience from "../components/AboutExperience";
import RoomsSection from "../components/RoomsSection";
import BanquetSection from "../components/BanquetSection";
import PoolSection from "../components/PoolSection";
import AmenitiesGrid from "../components/AmenitiesGrid";
import MarqueeStrip from "../components/MarqueeStrip";
import WhyChooseUs from "../components/WhyChooseUs";
import HotelResort from "../components/HotelResort";
import Testimonials from "../components/Testimonials";
import CTASection from "../components/CTASection";

export default function Home() {
  return (
    <>
      <Hero />
      <AboutExperience />
      <RoomsSection />
      <BanquetSection />
      <PoolSection />
      <AmenitiesGrid />
      <MarqueeStrip />
      <WhyChooseUs />
      <HotelResort />
      <Testimonials />
      <CTASection />
    </>
  );
}
