import CommunityLinks from '../components/home/CommunityLinks';
import Hero from '../components/sections/Hero';
import ChristmasHolidayBanner from '../components/seasonal/ChristmasHolidayBanner';
import LatestUpdatesSection from '../components/home/LatestUpdatesSection';
import MyAreaCard from '../components/home/MyAreaCard';
import QuickHubsSection from '../components/home/QuickHubsSection';
import ServicesSection from '../components/home/ServicesSection';
import GovernmentActivitySection from '../components/home/GovernmentActivitySection';
import BudgetPortalSection from '../components/home/BudgetPortalSection';
import SEO from '../components/SEO';
import ProvinceDataSection from '../components/home/ProvinceDataSection';

const Home: React.FC = () => {
  return (
    <>
      <SEO
        title="Home"
        description="Independent community portal for Siquijor Province. Find latest public advisories and updates, emergency hotlines, all 134 barangays, national budget projects (FY 2020–2027), interactive maps for schools, hospitals, ports, Siquijor Airport (IQR), and waterways, plus service guides and public records."
        keywords="Siquijor, updates, public advisories, news, government services, national budget, emergency hotlines, barangays, ports, Siquijor Airport, schools, hospitals, public records"
      />
      <main className="flex-grow">
        <Hero />
        <ChristmasHolidayBanner />
        <LatestUpdatesSection />
        <MyAreaCard />
        <CommunityLinks />
        <QuickHubsSection />
        <ServicesSection />
        <GovernmentActivitySection />
        <BudgetPortalSection />
        <ProvinceDataSection />
      </main>
    </>
  );
};

export default Home;
