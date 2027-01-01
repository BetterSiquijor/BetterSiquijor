import CommunityLinks from '../components/home/CommunityLinks';
import GovernmentHubSection from '../components/home/GovernmentHubSection';
import Hero from '../components/home/Hero';
import KnowSiquijorSection from '../components/home/KnowSiquijorSection';
import Today from '../components/home/Today';
import LatestUpdatesSection from '../components/home/LatestUpdatesSection';
import MyAreaCard from '../components/home/MyAreaCard';
import QuickHubsSection from '../components/home/QuickHubsSection';
import SEO from '../components/SEO';
import ProvinceDataSection from '../components/home/ProvinceDataSection';

export default function Home() {
  return (
    <>
      <SEO
        title="Home"
        description="Independent civic portal for Siquijor Province. Browse Siquijor government records, COA audits, DPWH projects, PhilGEPS procurement, BIR zonal values, elections and Congress bills, latest advisories, emergency hotlines, all 134 barangays, interactive maps, service guides, and open data."
        keywords="Siquijor, BetterSiquijor, Siquijor government, COA audits, DPWH projects, PhilGEPS procurement, BIR zonal values, elections, Congress bills, updates, public advisories, emergency hotlines, barangays, ports, schools, hospitals, public records, open data"
      />
      <main className="home">
        <Hero />
        <GovernmentHubSection />
        <Today />
        <QuickHubsSection />
        <div className="container mx-auto grid items-start gap-7 pb-12 lg:grid-cols-[minmax(0,1.85fr)_minmax(340px,1fr)] lg:gap-14">
          <LatestUpdatesSection />
          <aside className="grid gap-5 min-w-0">
            <MyAreaCard />
          </aside>
        </div>
        <CommunityLinks />
        <ProvinceDataSection />
        <KnowSiquijorSection />
      </main>
    </>
  );
}
