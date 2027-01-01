import {
  ArrowRight,
  Building2,
  ClipboardCheck,
  ExternalLink,
  FileSearch,
  HardHat,
  Landmark,
  MapPin,
  Vote,
} from 'lucide-react';
import { Link } from 'react-router';
import catalog from '../../../data/derived/data-catalog.json';
import { useLanguage } from '../../hooks/useLanguage';

export default function GovernmentHubSection() {
  const { copy } = useLanguage();

  const cards = [
    {
      Icon: ClipboardCheck,
      to: '/audits',
      title: copy('COA Audits & LGU Finances', 'Audit sa COA ug Panalapi'),
      stat: copy('2002–2025 · 142 findings', '2002–2025 · 142 ka finding'),
      description: copy(
        '24 years of COA financial profiles, audit opinions, barangay aggregates, and BIR RDO 79 collections.',
        '24 ka tuig nga rekord sa panalapi sa COA, opinyon sa audit, barangay aggregates, ug BIR RDO 79.'
      ),
    },
    {
      Icon: HardHat,
      to: '/projects',
      title: copy('DPWH Projects & Flood Control', 'Mga Proyekto sa DPWH'),
      stat: copy('762 contracts · 745 mapped', '762 ka kontrata · 745 sa mapa'),
      description: copy(
        'Inspect Siquijor road, bridge, building, and 81 flood control projects with Project NOAH hazard overlays.',
        'Susiha ang mga dalan, tulay, building, ug 81 ka proyekto sa flood control uban ang mapa sa Project NOAH.'
      ),
    },
    {
      Icon: FileSearch,
      to: '/procurement',
      title: copy('PhilGEPS Public Procurement', 'PhilGEPS ug Subasta'),
      stat: copy('12,048 contract awards', '12,048 ka kontrata'),
      description: copy(
        'Search two decades of bid notices, contract awards, procuring offices, and suppliers delivering to Siquijor.',
        'Pangita sa 20 ka tuig nga bid notice, contract award, opisina, ug supplier alang sa Siquijor.'
      ),
    },
    {
      Icon: MapPin,
      to: '/zonal-values',
      title: copy('BIR Land Zonal Values', 'Zonal Value sa BIR'),
      stat: copy('4,584 active RDO 79 zones', '4,584 ka aktibong zona'),
      description: copy(
        'Look up BIR real property valuations per square meter by street, vicinity, classification, and barangay.',
        'Susiha ang BIR zonal value kada metro kwadrado pinaagi sa dalan, lugar, klasipikasyon, ug barangay.'
      ),
    },
    {
      Icon: Vote,
      to: '/elections',
      title: copy('Elections & Siquijor in Congress', 'Piniliay ug Kongreso'),
      stat: copy('2001–2025 · 100 bills', '2001–2025 · 100 ka balaudnon'),
      description: copy(
        'Browse 618 local winners across 9 election cycles, 1,223 vote records, and 100 Congress bills with PDFs.',
        'Tan-awa ang 618 ka midaog sa piniliay, 1,223 ka ihap sa boto, ug 100 ka balaudnon sa Kongreso.'
      ),
    },
    {
      Icon: Building2,
      to: '/government/departments',
      title: copy('Officials, Offices & Pay', 'Mga Opisyal, Opisina ug Sweldo'),
      stat: copy('71 officials · 25 offices', '71 ka opisyal · 25 ka opisina'),
      description: copy(
        'Find elected provincial and municipal officials, government office contacts, barangay rosters, and COA ROSA pay.',
        'Ilha ang mga opisyal sa probinsya ug lungsod, kontak sa opisina, barangay officials, ug sweldo sa COA ROSA.'
      ),
    },
  ];

  const quickLinks = [
    {
      to: '/government/municipalities/compare',
      label: copy('Compare municipalities', 'Itandi ang mga lungsod'),
    },
    {
      to: '/government/departments/barangay-officials',
      label: copy('Barangay officials', 'Mga opisyal sa barangay'),
    },
    {
      to: '/government/transparency/ordinances',
      label: copy('Municipal ordinances', 'Mga ordinansa'),
    },
    {
      to: '/data?dataset=finances',
      label: copy('Provincial finances', 'Panalapi sa probinsya'),
    },
    {
      to: '/data?dataset=salaries',
      label: copy('Salaries & allowances', 'Sweldo ug allowance'),
    },
    {
      to: '/verify',
      label: copy('Verify data & FOI requests', 'I-verify ang datos ug FOI'),
    },
    {
      to: '/government/sources',
      label: copy('Sources & methodology', 'Tinubdan ug pamaagi'),
    },
  ];

  return (
    <section
      id="government"
      aria-labelledby="government-hub-heading"
      className="border-b border-primary-100 bg-primary-50/45 py-7 sm:py-9"
    >
      <div className="container mx-auto">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <div>
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-700 mb-1">
              <Landmark className="size-3.5 shrink-0" aria-hidden="true" />
              {copy(
                'Siquijor Government & Public Accountability',
                'Gobyerno ug Publikong Tulubagon sa Siquijor'
              )}
            </p>
            <h2 id="government-hub-heading" className="scroll-mt-24">
              {copy(
                'Government & open public records',
                'Gobyerno ug publikong rekord'
              )}
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <Link className="home-action" to="/government">
              {copy('Government hub', 'Hub sa gobyerno')}{' '}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link className="home-action" to="/data">
              {copy(
                `Open Data (${catalog.metadata.datasetCount} datasets)`,
                `Open Data (${catalog.metadata.datasetCount} ka dataset)`
              )}{' '}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {cards.map(({ Icon, to, title, stat, description }) => (
            <Link
              key={to}
              to={to}
              className="group flex flex-col justify-between rounded-xl border border-gray-200 bg-surface p-4 sm:p-5 transition-colors hover:border-primary-400 hover:bg-primary-50/40"
            >
              <div>
                <div className="flex items-start justify-between gap-3">
                  <span className="inline-flex items-center gap-2 text-sm sm:text-base font-bold text-gray-900 group-hover:text-primary-700 group-hover:underline">
                    <Icon
                      className="size-4 shrink-0 text-primary-600"
                      aria-hidden="true"
                    />
                    {title}
                  </span>
                  <ArrowRight
                    className="size-4 shrink-0 text-primary-600 mt-0.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </div>
                <p className="mt-1.5 text-xs sm:text-sm leading-relaxed text-gray-700">
                  {description}
                </p>
              </div>
              <p className="mt-3 pt-2.5 border-t border-gray-100 text-xs font-semibold text-primary-700 tabular-nums">
                {stat}
              </p>
            </Link>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 pt-3 border-t border-primary-100 text-xs sm:text-sm">
          <span className="font-semibold text-gray-900">
            {copy('More government tools:', 'Dugang mga himan sa gobyerno:')}
          </span>
          {quickLinks.map(item => (
            <Link
              key={item.to}
              to={item.to}
              className="font-medium text-primary-700 hover:underline py-1"
            >
              {item.label}
            </Link>
          ))}
          <a
            href="https://budget.bettersiquijor.org"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-primary-700 hover:underline py-1"
          >
            {copy('National Budget Portal', 'Portal sa Nasodnong Badyet')}
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
          <a
            href="https://lazi.bettersiquijor.org"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium text-primary-700 hover:underline py-1"
          >
            BetterLazi
            <ExternalLink className="size-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </section>
  );
}
