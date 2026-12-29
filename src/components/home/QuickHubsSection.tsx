import {
  Database,
  GraduationCap,
  Hospital,
  Map,
  MapPin,
  ShieldAlert,
  Ship,
  Zap,
} from 'lucide-react';
import { Link } from 'react-router';
import { useLanguage } from '../../hooks/useLanguage';

const shortcuts = [
  { title: 'Open Data', to: '/data', Icon: Database, highlight: true },
  { title: 'Ferries', to: '/services/tourism/ferries', Icon: Ship },
  { title: 'Brownouts', to: '/services/citizen-services/brownouts', Icon: Zap },
  { title: 'Barangays', to: '/barangays', Icon: MapPin },
  { title: 'Hospitals', to: '/services/health/hospitals', Icon: Hospital },
  {
    title: 'Schools',
    to: '/services/education/find-school',
    Icon: GraduationCap,
  },
  { title: 'Island Map', to: '/map', Icon: Map },
  { title: 'Hazards', to: '/hazards', Icon: ShieldAlert },
];

export default function QuickHubsSection() {
  const { label, copy } = useLanguage();
  return (
    <nav
      aria-label={copy('Quick links', 'Mga dali nga link')}
      className="border-b border-gray-200 bg-white"
    >
      <div className="container mx-auto grid grid-cols-4 gap-1 px-2 py-3 lg:grid-cols-8 sm:px-4 sm:py-4">
        {shortcuts.map(({ to, title, Icon, highlight }) => (
          <Link
            key={to}
            to={to}
            className={`flex flex-col items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-center text-xs font-semibold transition-colors sm:text-sm xl:flex-row xl:gap-2 xl:py-3 ${
              highlight
                ? 'bg-primary-50 text-primary-800 ring-1 ring-inset ring-primary-200 hover:bg-primary-100'
                : 'text-gray-900 hover:bg-primary-50 hover:text-primary-700'
            }`}
          >
            <Icon
              aria-hidden="true"
              className="size-5 shrink-0 text-primary-600"
            />
            <span className="leading-tight">{label(title)}</span>
          </Link>
        ))}
      </div>
    </nav>
  );
}
