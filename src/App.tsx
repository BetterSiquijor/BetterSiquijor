import { lazy, Suspense } from 'react';
import { NuqsAdapter } from 'nuqs/adapters/react';
import { HelmetProvider } from 'react-helmet-async';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import OfflineBanner from './components/OfflineBanner';
import ErrorBoundary from './components/ErrorBoundary';
import communityPages from './data/community.json';
import Report from './components/Report';
import { useLanguage } from './hooks/useLanguage';
const Community = lazy(() => import('./pages/Community'));
import Home from './pages/Home';
import ScrollToTop from './components/ui/ScrollToTop';
import Services from './pages/Services';
const Document = lazy(() => import('./pages/Document'));
import Government from './pages/Government';
const Search = lazy(() => import('./pages/Search'));
const Data = lazy(() => import('./pages/Data'));
const Schools = lazy(() => import('./pages/Schools'));
const Colleges = lazy(() => import('./pages/Colleges'));
const Facilities = lazy(() => import('./pages/Facilities'));
const Hotlines = lazy(() => import('./pages/Hotlines'));
const Barangays = lazy(() => import('./pages/Barangays'));
const Waterways = lazy(() => import('./pages/Waterways'));
const IslandMap = lazy(() => import('./pages/IslandMap'));
const Checklists = lazy(() => import('./pages/Checklists'));
const Readiness = lazy(() => import('./pages/Readiness'));
const VerifyData = lazy(() => import('./pages/VerifyData'));
const Essentials = lazy(() => import('./pages/Essentials'));
const Updates = lazy(() => import('./pages/Updates'));

import { BrowserRouter as Router, Routes, Route } from 'react-router';

function App() {
  const { copy } = useLanguage();
  return (
    <HelmetProvider>
      <Router>
        <NuqsAdapter>
          <div className="min-h-screen flex flex-col">
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:p-4 focus:bg-white focus:text-primary-700"
            >
              {copy('Skip to content', 'Adto sa sulod')}
            </a>
            <Navbar />
            <OfflineBanner />
            <div className="bg-primary-50 text-primary-800 text-sm py-2 px-4 text-center">
              {copy(
                'Independent, volunteer-run portal for Siquijor Province. Not an official government website.',
                'Gidumala sa mga boluntaryo sa Siquijor. Dili kini opisyal nga website sa gobyerno.'
              )}
            </div>
            <div id="main-content" tabIndex={-1} className="flex-grow">
              <ScrollToTop />
              <ErrorBoundary>
                <Suspense
                  fallback={
                    <p className="container mx-auto px-4 py-12" role="status">
                      {copy('Loading information…', 'Gikarga ang impormasyon…')}
                    </p>
                  }
                >
                  <Routes>
                    <Route path="/" element={<Home />} />
                    {(
                      Object.keys(communityPages) as Array<
                        keyof typeof communityPages
                      >
                    ).map(slug => (
                      <Route
                        key={slug}
                        path={'/' + communityPages[slug].category + '/' + slug}
                        element={<Community key={slug} slug={slug} />}
                      />
                    ))}
                    <Route path="/services/:category" element={<Services />} />
                    <Route path="/services" element={<Services />} />
                    <Route
                      path="/services/education/find-school"
                      element={<Schools />}
                    />
                    <Route
                      path="/services/education/colleges"
                      element={<Colleges />}
                    />
                    <Route
                      path="/services/health/hospitals"
                      element={<Facilities kind="hospitals" />}
                    />
                    <Route
                      path="/services/health/rural-health-units"
                      element={<Facilities kind="rhu" />}
                    />
                    <Route
                      path="/services/public-safety/police-stations"
                      element={<Facilities kind="police" />}
                    />
                    <Route
                      path="/services/public-safety/fire-stations"
                      element={<Facilities kind="fire" />}
                    />
                    <Route
                      path="/services/public-safety/coast-guard"
                      element={<Facilities kind="coast-guard" />}
                    />
                    <Route
                      path="/services/tourism/gateways"
                      element={<Facilities kind="ports" />}
                    />
                    <Route
                      path="/services/:category/:documentSlug"
                      element={<Document categoryType="service" />}
                    />
                    <Route
                      path="/government/:category"
                      element={<Government />}
                    />
                    <Route path="/government" element={<Government />} />
                    <Route
                      path="/government/:category/:documentSlug"
                      element={<Document categoryType="government" />}
                    />
                    <Route path="/search" element={<Search />} />
                    <Route path="/data" element={<Data />} />
                    <Route path="/hotlines" element={<Hotlines />} />
                    <Route path="/barangays" element={<Barangays />} />
                    <Route path="/waterways" element={<Waterways />} />
                    <Route path="/map" element={<IslandMap />} />
                    <Route path="/checklists" element={<Checklists />} />
                    <Route path="/readiness" element={<Readiness />} />
                    <Route path="/verify" element={<VerifyData />} />
                    <Route path="/essentials" element={<Essentials />} />
                    <Route path="/updates" element={<Updates />} />
                    <Route
                      path="/gateways"
                      element={<Facilities kind="ports" />}
                    />
                    <Route path="/:lang/:documentSlug" element={<Document />} />
                    <Route path="/:documentSlug" element={<Document />} />
                  </Routes>
                </Suspense>
              </ErrorBoundary>
            </div>
            <div className="container mx-auto px-4 pb-8">
              <Report />
            </div>
            <Footer />
          </div>
        </NuqsAdapter>
      </Router>
    </HelmetProvider>
  );
}

export default App;
