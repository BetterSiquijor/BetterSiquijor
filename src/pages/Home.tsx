import Hero from '../components/sections/Hero';
import QuickHubsSection from '../components/home/QuickHubsSection';
import ServicesSection from '../components/home/ServicesSection';
import GovernmentActivitySection from '../components/home/GovernmentActivitySection';
import SEO from '../components/SEO';
import ProvinceDataSection from '../components/home/ProvinceDataSection';

const Home: React.FC = () => {
  return (
    <>
      <SEO
        title="Home"
        description="Independent community portal for Siquijor Province. Find emergency hotlines, all 134 barangays, interactive maps for schools, hospitals, ports, Siquijor Airport (IQR), and waterways, plus service guides and public records."
        keywords="Siquijor, government services, emergency hotlines, barangays, ports, Siquijor Airport, schools, hospitals, public records"
      />
      <main className="flex-grow">
        <Hero />
        <QuickHubsSection />
        <ServicesSection />
        <GovernmentActivitySection />
        <ProvinceDataSection />
      </main>
    </>
  );
};

export default Home;
