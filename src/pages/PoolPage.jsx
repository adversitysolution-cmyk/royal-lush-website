import PoolBanner from "../components/pool/PoolBanner";
import PoolSlider from "../components/pool/PoolSlider";
import PoolFacilities from "../components/pool/PoolFacilities";
import PoolExperience from "../components/pool/PoolExperience";
import PoolCTA from "../components/pool/PoolCTA";

export default function PoolPage() {
  return (
    <>
      <PoolBanner />
      <PoolSlider />
      <PoolFacilities />
      <PoolExperience />
      <PoolCTA />
    </>
  );
}
