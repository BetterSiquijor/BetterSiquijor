import { GraduationCap, Hospital, Map, MapPin, Ship, Zap } from 'lucide-react';
import { Link } from 'react-router';
import { useLanguage } from '../../hooks/useLanguage';

const shortcuts = [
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
];

export default function QuickHubsSection() {
  const { label, copy } = useLanguage();
  return (
    <nav
      aria-label={copy('Quick links', 'Mga dali nga link')}
      className="border-b border-gray-200"
    >
      <div className="container mx-auto grid grid-cols-3 gap-y-1 px-2 py-3 sm:grid-cols-6 sm:px-4 sm:py-4">
        {shortcuts.map(({ to, title, Icon }) => (
          <Link
            key={to}
            to={to}
            className="flex flex-col items-center gap-1 lg:justify-center rounded-lg px-1 py-2 text-center text-xs font-semibold text-gray-900 hover:bg-primary-50 hover:text-primary-700 sm:text-sm lg:flex-row lg:gap-3 lg:py-3 lg:text-base"
          >
            <Icon
              aria-hidden="true"
              className="size-5 shrink-0 text-primary-600 sm:size-6"
            />
            {label(title)}
          </Link>
        ))}
      </div>
    </nav>
  );
}
