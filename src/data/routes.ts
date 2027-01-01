// Node's static build and React Router both read these paths. Keep this module browser-independent.
export const paths = {
  home: '/',
  updates: '/updates',
  services: '/services',
  government: '/government',
  search: '/search',
  data: '/data',
  hotlines: '/hotlines',
  barangays: '/barangays',
  waterways: '/waterways',
  places: '/places',
  hazards: '/hazards',
  typhoons: '/typhoons',
  gateways: '/gateways',
  map: '/map',
  checklists: '/checklists',
  readiness: '/readiness',
  verify: '/verify',
  essentials: '/essentials',
  audits: '/audits',
  projects: '/projects',
  procurement: '/procurement',
  zonalValues: '/zonal-values',
  elections: '/elections',
};

export const facilityRoutes = [
  {
    id: 'hospitals',
    label: 'Hospitals',
    to: '/services/health/hospitals',
    color: '#0066eb',
  },
  {
    id: 'rhu',
    label: 'Rural Health Units',
    to: '/services/health/rural-health-units',
    color: '#0f766e',
  },
  {
    id: 'police',
    label: 'Police stations',
    to: '/services/public-safety/police-stations',
    color: '#1d4ed8',
  },
  {
    id: 'fire',
    label: 'Fire stations (BFP)',
    to: '/services/public-safety/fire-stations',
    color: '#dc2626',
  },
  {
    id: 'coast-guard',
    label: 'Coast Guard',
    to: '/services/public-safety/coast-guard',
    color: '#0369a1',
  },
  {
    id: 'ports',
    label: 'Ports & Airport',
    to: '/services/tourism/gateways',
    color: '#b45309',
  },
] as const;

export type FacilityView = (typeof facilityRoutes)[number]['id'];
