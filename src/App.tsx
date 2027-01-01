import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router';
import { NuqsAdapter } from 'nuqs/adapters/react';
import { HelmetProvider } from 'react-helmet-async';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import OfflineBanner from './components/OfflineBanner';
import ErrorBoundary from './components/ErrorBoundary';
import communityPages from './data/community.json';
import Report from './components/Report';
import { useLanguage } from './hooks/useLanguage';
import { facilityRoutes, paths } from './data/routes';
import Home from './pages/Home';
import ScrollToTop from './components/ui/ScrollToTop';

const Directory = lazy(() => import('./pages/Directory'));
const Community = lazy(() => import('./pages/Community'));
const Document = lazy(() => import('./pages/Document'));
const Search = lazy(() => import('./pages/Search'));
const Data = lazy(() => import('./pages/Data'));
const Schools = lazy(() => import('./pages/Schools'));
const Colleges = lazy(() => import('./pages/Colleges'));
const Facilities = lazy(() => import('./pages/Facilities'));
const Hotlines = lazy(() => import('./pages/Hotlines'));
const Barangays = lazy(() => import('./pages/Barangays'));
const Waterways = lazy(() => import('./pages/Waterways'));
const Places = lazy(() => import('./pages/Places'));
const Hazards = lazy(() => import('./pages/Hazards'));
const Typhoons = lazy(() => import('./pages/Typhoons'));
const IslandMap = lazy(() => import('./pages/IslandMap'));
const Checklists = lazy(() => import('./pages/Checklists'));
const Readiness = lazy(() => import('./pages/Readiness'));
const VerifyData = lazy(() => import('./pages/VerifyData'));
const Essentials = lazy(() => import('./pages/Essentials'));
const Updates = lazy(() => import('./pages/Updates'));
const Audits = lazy(() => import('./pages/Audits'));
const Projects = lazy(() => import('./pages/Projects'));
const Procurement = lazy(() => import('./pages/Procurement'));
const ZonalValues = lazy(() => import('./pages/ZonalValues'));
const Elections = lazy(() => import('./pages/Elections'));

function App() {
  const { copy } = useLanguage();
  return (
    <HelmetProvider>
      <Router>
        <NuqsAdapter>
          <div className="min-h-screen flex flex-col">
            <a
              href="#main-content"
              className="sr-only focus:not-sr-only focus:fixed focus:z-[1200] focus:p-4 focus:bg-surface focus:text-primary-700"
            >
              {copy('Skip to content', 'Adto sa sulod')}
            </a>
            <Navbar />
            <OfflineBanner />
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
                    <Route path={paths.home} element={<Home />} />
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
                    {facilityRoutes.map(({ id, to }) => (
                      <Route
                        key={id}
                        path={to}
                        element={<Facilities kind={id} />}
                      />
                    ))}
                    <Route path={paths.services}>
                      <Route index element={<Directory group="services" />} />
                      <Route
                        path=":category"
                        element={<Directory group="services" />}
                      />
                      <Route
                        path=":category/:documentSlug"
                        element={<Document categoryType="service" />}
                      />
                      <Route
                        path="education/find-school"
                        element={<Schools />}
                      />
                      <Route path="education/colleges" element={<Colleges />} />
                    </Route>
                    <Route path={paths.government}>
                      <Route index element={<Directory group="government" />} />
                      <Route
                        path=":category"
                        element={<Directory group="government" />}
                      />
                      <Route
                        path=":category/:documentSlug"
                        element={<Document categoryType="government" />}
                      />
                    </Route>
                    <Route path={paths.search} element={<Search />} />
                    <Route path={paths.data} element={<Data />} />
                    <Route path={paths.hotlines} element={<Hotlines />} />
                    <Route path={paths.barangays} element={<Barangays />} />
                    <Route path={paths.waterways} element={<Waterways />} />
                    <Route path={paths.places} element={<Places />} />
                    <Route path={paths.hazards} element={<Hazards />} />
                    <Route path={paths.typhoons} element={<Typhoons />} />
                    <Route path={paths.map} element={<IslandMap />} />
                    <Route path={paths.checklists} element={<Checklists />} />
                    <Route path={paths.readiness} element={<Readiness />} />
                    <Route path={paths.verify} element={<VerifyData />} />
                    <Route path={paths.essentials} element={<Essentials />} />
                    <Route path={paths.updates} element={<Updates />} />
                    <Route path={paths.audits} element={<Audits />} />
                    <Route path={paths.projects} element={<Projects />} />
                    <Route path={paths.procurement} element={<Procurement />} />
                    <Route path={paths.zonalValues} element={<ZonalValues />} />
                    <Route path={paths.elections} element={<Elections />} />
                    <Route
                      path={paths.gateways}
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
