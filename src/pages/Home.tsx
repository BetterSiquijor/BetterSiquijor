import CommunityLinks from '../components/home/CommunityLinks';
import Hero from '../components/home/Hero';
import KnowSiquijorSection from '../components/home/KnowSiquijorSection';
import LiveIslandBar from '../components/home/LiveIslandBar';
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
        description="Independent community portal for Siquijor Province. Know Siquijor’s history, six municipalities, island facts, and zero-waste visitor reminders, plus latest advisories, emergency hotlines, all 134 barangays, national budget projects, interactive maps, service guides, and open data."
        keywords="Siquijor, Know Siquijor, About Siquijor, Isla de Fuego, updates, public advisories, news, government services, national budget, emergency hotlines, barangays, ports, Siquijor Airport, schools, hospitals, public records"
      />
      <main className="home">
        <Hero />
        <QuickHubsSection />
        <div className="container mx-auto grid items-start gap-7 pb-12 lg:grid-cols-[minmax(0,1.85fr)_minmax(340px,1fr)] lg:gap-14">
          <LatestUpdatesSection />
          <aside className="grid gap-5 min-w-0">
            <MyAreaCard />
            <LiveIslandBar />
          </aside>
        </div>
        <CommunityLinks />
        <KnowSiquijorSection />
        <ProvinceDataSection />
      </main>
    </>
  );
}
