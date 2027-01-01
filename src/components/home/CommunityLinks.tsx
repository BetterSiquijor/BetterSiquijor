import { Link } from 'react-router';
import {
  ArrowRight,
  CalendarDays,
  GraduationCap,
  Landmark,
  Ship,
} from 'lucide-react';
import pages from '../../data/community.json';
import { useLanguage } from '../../hooks/useLanguage';
import Section from '../ui/Section';

export default function CommunityLinks() {
  const { copy, label } = useLanguage();
  function tool(slug: keyof typeof pages) {
    const page = pages[slug];
    return [
      copy(page.title, page.cebTitle),
      `/${page.category}/${slug}`,
    ] as const;
  }

  const groups = [
    [
      Landmark,
      copy('Government & public records', 'Gobyerno ug publikong rekord'),
      [
        [label('Government overview'), '/government'],
        [label('COA Audits & Financials'), '/audits'],
        [label('DPWH Projects'), '/projects'],
        [label('PhilGEPS Procurement'), '/procurement'],
        [label('BIR Zonal Values'), '/zonal-values'],
        [label('Elections & Congress'), '/elections'],
        [label('Office contacts'), '/government/departments/office-directory'],
        tool('barangay-officials'),
        tool('compare'),
        tool('ordinances'),
        tool('infrastructure'),
      ],
    ],
    [
      Ship,
      copy('Maps, travel & safety', 'Mapa, biyahe ug kaluwasan'),
      [
        [label('Island Map'), '/map'],
        tool('ferries'),
        tool('local-fares'),
        [label('Ports & airport'), '/gateways'],
        [
          label('Flights & transit'),
          '/services/tourism/airport-and-regional-transit',
        ],
        [label('Points of Interest'), '/places'],
        [label('Waterways & Waterfalls'), '/waterways'],
        [label('Typhoon & Sea Readiness'), '/readiness'],
        [label('NOAH Hazard Maps'), '/hazards'],
        [label('Historical Typhoon Tracks'), '/typhoons'],
      ],
    ],
    [
      CalendarDays,
      copy('Everyday services & health', 'Serbisyo ug panglawas'),
      [
        [label('Emergency hotlines'), '/hotlines'],
        tool('brownouts'),
        tool('public-markets'),
        tool('events'),
        [label('Island Essentials'), '/essentials'],
        [label('Service Checklists'), '/checklists'],
        [label('Hospitals'), '/services/health/hospitals'],
        [label('Rural Health Units'), '/services/health/rural-health-units'],
        [label('Public Safety'), '/services/public-safety'],
        [label('Civil Documents'), '/services/civil-documents'],
      ],
    ],
    [
      GraduationCap,
      copy('Education, open data & about', 'Edukasyon, datos ug mahitungod'),
      [
        [label('Find a school'), '/services/education/find-school'],
        [label('Colleges in Siquijor'), '/services/education/colleges'],
        tool('scholarships'),
        tool('tesda'),
        tool('student-opportunities'),
        [copy('Open Data Catalog', 'Open Data Catalog'), '/data'],
        [label('Verify Siquijor Data'), '/verify'],
        [label('Sources & Methodology'), '/government/sources'],
        [label('Suggest a Correction'), '/government/sources/corrections'],
        [label('About BetterSiquijor'), '/about'],
        [label('Sitemap'), '/sitemap'],
      ],
    ],
  ] as const;
  return (
    <Section
      id="community"
      className="border-y border-primary-100 bg-primary-50/50 py-9"
    >
      <div className="mb-7 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold tracking-tight text-gray-900">
          {copy('Explore BetterSiquijor', 'Susiha ang BetterSiquijor')}
        </h2>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
          <Link
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700 hover:underline"
            to="/government"
          >
            {label('Government')}{' '}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
          <Link
            className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700 hover:underline"
            to="/services"
          >
            {label('All Services')}{' '}
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
      <div className="grid gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
        {groups.map(([Icon, title, links]) => (
          <div key={title}>
            <h3 className="mb-3 flex items-center gap-2 text-lg font-bold text-gray-900">
              <Icon
                className="size-5 shrink-0 text-primary-600"
                aria-hidden="true"
              />
              {title}
            </h3>
            <ul>
              {links.map(([name, href]) => (
                <li key={href}>
                  <Link
                    className="inline-block py-2 sm:py-1.5 text-[.95rem] text-primary-700 hover:underline"
                    to={href}
                  >
                    {name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </Section>
  );
}
