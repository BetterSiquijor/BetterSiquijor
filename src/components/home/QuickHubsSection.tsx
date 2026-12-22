import { useLanguage } from '../../hooks/useLanguage';
import {
  Compass,
  Droplets,
  MapPin,
  Phone,
  type LucideIcon,
} from 'lucide-react';
import { Card, CardContent } from '@bettergov/kapwa/card';
import { Link } from 'react-router';
import Section from '../ui/Section';
import { Heading } from '../ui/Heading';
import { Text } from '../ui/Text';

interface HubItem {
  title: string;
  to: string;
  description: string;
  Icon: LucideIcon;
}

const hubs: HubItem[] = [
  {
    title: 'Emergency Hotlines',
    to: '/hotlines',
    description:
      'Call 911 or tap provincial and municipal numbers for DRRMO, fire, police, Coast Guard, RHUs, and utilities.',
    Icon: Phone,
  },
  {
    title: 'Barangay Lookup Hub',
    to: '/barangays',
    description:
      'Search all 134 barangays for 2024 census population, nearby schools, municipal hall contacts, and local hotlines.',
    Icon: MapPin,
  },
  {
    title: 'Ports & Airport Map',
    to: '/gateways',
    description:
      'Locate Siquijor, Larena, and Lazi seaports plus Siquijor Airport (IQR) with ferry and flight contacts.',
    Icon: Compass,
  },
  {
    title: 'Waterways & Waterfalls',
    to: '/waterways',
    description:
      'Explore 1,058 mapped rivers, streams, lagoons, and waterfalls across Siquijor’s six municipalities.',
    Icon: Droplets,
  },
];

const directoryLinks = [
  { label: 'Unified island map (GPS) →', to: '/map' },
  { label: 'Typhoon & sea readiness →', to: '/readiness' },
  { label: 'Service checklists →', to: '/checklists' },
  { label: 'Island essentials & utilities →', to: '/essentials' },
  { label: 'Help verify data & FOI →', to: '/verify' },
  { label: 'Find a school (93) →', to: '/services/education/find-school' },
  { label: 'Explore colleges (4) →', to: '/services/education/colleges' },
  { label: 'Hospitals & RHUs →', to: '/services/health/hospitals' },
  {
    label: 'Police, Fire & Coast Guard →',
    to: '/services/public-safety/police-stations',
  },
  {
    label: 'Airport & transit guide →',
    to: '/services/tourism/airport-and-regional-transit',
  },
];

export default function QuickHubsSection() {
  const { copy, label, bisaya } = useLanguage();
  const summaries = [
    'Tawag sa 911 o pangita og lokal nga numero sa emerhensiya, panglawas ug mga serbisyo.',
    'Pangita og barangay, eskwelahan, populasyon sa 2024 ug kontak sa munisipyo.',
    'Pangita og pantalan ug tugpahanan sa Siquijor ug mga kontak sa pagbiyahe.',
    'Susiha sa mapa ang mga suba, sapa, lanaw ug busay sa Siquijor.',
  ];
  const shortcuts = [
    'Hiniusa nga mapa (GPS) →',
    'Pagpangandam sa bagyo →',
    'Mga checklist sa serbisyo →',
    'Mga batakang panginahanglan →',
    'Tabang sa pag-verify sa datos →',
    'Pangita og eskwelahan →',
    'Mga kolehiyo →',
    'Mga ospital ug RHU →',
    'Pulis, bombero ug Coast Guard →',
    'Giya sa pagbiyahe →',
  ];
  return (
    <Section>
      <Heading level={2}>
        {copy('Maps & Local Directories', 'Mga mapa ug direktoryo')}
      </Heading>
      <Text className="text-gray-600 mb-6">
        {copy(
          'Jump straight to Siquijor’s emergency numbers, barangay profiles, and interactive island maps.',
          'Pangita og numero sa emerhensiya, detalye sa barangay ug mga mapa sa isla.'
        )}
      </Text>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {hubs.map(({ title, to, description, Icon }, i) => (
          <Card
            key={to}
            hoverable
            className="border-t-4 border-primary-500 h-full"
          >
            <Link
              to={to}
              aria-label={label(title)}
              className="h-full text-primary-600 hover:text-primary-700 font-medium transition-colors flex"
            >
              <CardContent className="flex flex-col h-full p-6">
                <div className="flex gap-2">
                  <div className="bg-primary-100 text-primary-600 p-3 rounded-md mb-4 self-start shrink-0">
                    <Icon className="h-6 w-6" aria-hidden="true" />
                  </div>
                  <h3 className="text-lg font-semibold mb-4 text-gray-900 self-center">
                    {label(title)}
                  </h3>
                </div>
                <Text className="text-gray-800">
                  {bisaya ? summaries[i] : description}
                </Text>
              </CardContent>
            </Link>
          </Card>
        ))}
      </div>

      <div className="flex flex-wrap gap-x-5 gap-y-2 mt-6 text-primary-600 font-medium text-sm sm:text-base">
        {directoryLinks.map((item, i) => (
          <Link key={item.to} to={item.to} className="hover:underline">
            {bisaya ? shortcuts[i] : item.label}
          </Link>
        ))}
      </div>
    </Section>
  );
}
