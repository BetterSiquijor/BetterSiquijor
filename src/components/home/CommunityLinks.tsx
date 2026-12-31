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
      CalendarDays,
      copy('Everyday services', 'Adlaw-adlaw nga serbisyo'),
      [
        tool('brownouts'),
        tool('public-markets'),
        tool('events'),
        [label('Points of Interest'), '/places'],
        [label('Island Essentials'), '/essentials'],
        [label('Service Checklists'), '/checklists'],
      ],
    ],
    [
      Ship,
      copy('Getting around', 'Pagbiyahe'),
      [
        tool('ferries'),
        tool('local-fares'),
        [label('Ports & airport'), '/gateways'],
        [
          label('Flights & transit'),
          '/services/tourism/airport-and-regional-transit',
        ],
        [label('Typhoon & Sea Readiness'), '/readiness'],
        [label('NOAH Hazard Maps'), '/hazards'],
        [label('Historical Typhoon Tracks'), '/typhoons'],
      ],
    ],
    [
      GraduationCap,
      copy('Education & training', 'Pagtuon ug pagbansay'),
      [
        [label('Find a school'), '/services/education/find-school'],
        [label('Colleges in Siquijor'), '/services/education/colleges'],
        tool('scholarships'),
        tool('tesda'),
        tool('student-opportunities'),
      ],
    ],
    [
      Landmark,
      copy('Local government', 'Lokal nga gobyerno'),
      [
        [copy('Open Data Catalog', 'Open Data Catalog'), '/data'],
        [label('Office contacts'), '/government/departments/office-directory'],
        tool('barangay-officials'),
        tool('compare'),
        tool('ordinances'),
        tool('infrastructure'),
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
          {copy('Life in Siquijor', 'Kinabuhi sa Siquijor')}
        </h2>
        <Link
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary-700 hover:underline"
          to="/services"
        >
          {label('All Services')}{' '}
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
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
                    className="inline-block py-2 text-[.95rem] text-primary-700 hover:underline"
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
