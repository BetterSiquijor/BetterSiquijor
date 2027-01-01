import { paths } from './routes';
import { directories, type Group } from './yamlLoader';

export interface NavLink {
  label: string;
  href: string;
  children?: NavLink[];
}

const categories = (group: Group) =>
  directories[group].map(item => ({
    label: item.category,
    href: `/${group}/${item.slug}`,
  }));

export const recordLinks = [
  { label: 'All datasets', href: paths.data },
  { label: 'Officials', href: '/data?dataset=officials' },
  { label: 'Office contacts', href: '/data?dataset=offices' },
  { label: 'Financial records', href: '/data?dataset=finances' },
  { label: 'Salaries and allowances', href: '/data?dataset=salaries' },
];

export const mainNavigation: NavLink[] = [
  { label: 'Home', href: paths.home },
  {
    label: 'Government',
    href: paths.government,
    children: [
      { label: 'Government overview', href: paths.government },
      ...categories('government'),
      { label: 'COA Audits & Financials', href: paths.audits },
      { label: 'DPWH Projects', href: paths.projects },
      { label: 'PhilGEPS Procurement', href: paths.procurement },
      { label: 'BIR Zonal Values', href: paths.zonalValues },
      { label: 'Elections & Congress', href: paths.elections },
      { label: 'Verify Siquijor Data', href: paths.verify },
    ],
  },
  { label: 'Services', href: paths.services, children: categories('services') },
  {
    label: 'Open Data',
    href: paths.data,
    children: [
      { label: 'All datasets', href: paths.data },
      { label: 'Barangays', href: paths.barangays },
      { label: 'COA Audits & Financials', href: paths.audits },
      { label: 'DPWH Projects', href: paths.projects },
      { label: 'PhilGEPS Procurement', href: paths.procurement },
      { label: 'BIR Zonal Values', href: paths.zonalValues },
      { label: 'Elections & Congress', href: paths.elections },
      ...recordLinks.slice(1),
    ],
  },
  { label: 'Updates', href: paths.updates },
  { label: 'Island Map', href: paths.map },
];

export const socialLinks = [
  { label: 'Facebook', href: 'https://facebook.com/bettersiquijor' },
  { label: 'Discord', href: 'https://discord.gg/bYBgkgdCVB' },
  {
    label: 'GitHub',
    href: 'https://github.com/BetterSiquijor/BetterSiquijor',
  },
] as const;

export const footerNavigation = [
  {
    title: 'Explore',
    links: [
      { label: 'Open Data', href: paths.data },
      { label: 'Updates & Advisories', href: paths.updates },
      { label: 'Barangays', href: paths.barangays },
      { label: 'Island Map', href: paths.map },
      { label: 'Points of Interest', href: paths.places },
      { label: 'NOAH Hazard Maps', href: paths.hazards },
      { label: 'Historical Typhoon Tracks', href: paths.typhoons },
      { label: 'COA Audits & Financials', href: paths.audits },
      { label: 'DPWH Projects', href: paths.projects },
      { label: 'PhilGEPS Procurement', href: paths.procurement },
      { label: 'BIR Zonal Values', href: paths.zonalValues },
      { label: 'Elections & Congress', href: paths.elections },
      { label: 'Waterways & Waterfalls', href: paths.waterways },
      { label: 'Ports & airport', href: paths.gateways },
      { label: 'Search', href: paths.search },
    ],
  },
  {
    title: 'Services',
    links: [
      { label: 'All Services', href: paths.services },
      { label: 'Emergency hotlines', href: paths.hotlines },
      { label: 'Service Checklists', href: paths.checklists },
      { label: 'Typhoon & Sea Readiness', href: paths.readiness },
      { label: 'Island Essentials', href: paths.essentials },
      {
        label: 'Office contacts',
        href: '/government/departments/office-directory',
      },
    ],
  },
  {
    title: 'About',
    links: [
      { label: 'About BetterSiquijor', href: '/about' },
      { label: 'Government', href: paths.government },
      { label: 'Sources & Methodology', href: '/government/sources' },
      { label: 'Verify Siquijor Data', href: paths.verify },
      {
        label: 'Suggest a Correction',
        href: '/government/sources/corrections',
      },
    ],
  },
];
