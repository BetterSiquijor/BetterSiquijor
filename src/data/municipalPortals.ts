export interface MunicipalPortalLink {
  label: {
    en: string;
    ceb: string;
  };
  path: string;
}

export interface MunicipalPortal {
  slug: string;
  municipality: string;
  name: string;
  url: string;
  displayHost: string;
  repositoryUrl: string;
  maintainer: string;
  maintainerHandle: string;
  maintainerUrl: string;
  reviewedAt: string;
  summary: {
    en: string;
    ceb: string;
  };
  disclaimer: {
    en: string;
    ceb: string;
  };
  sections: MunicipalPortalLink[];
}

export const MUNICIPAL_PORTALS: MunicipalPortal[] = [
  {
    slug: 'lazi',
    municipality: 'Lazi',
    name: 'BetterLazi',
    url: 'https://lazi.bettersiquijor.org',
    displayHost: 'lazi.bettersiquijor.org',
    repositoryUrl: 'https://github.com/Yzquile/betterlazi',
    maintainer: 'Jonathan Alvarado',
    maintainerHandle: '@Yzquile',
    maintainerUrl: 'https://github.com/Yzquile',
    reviewedAt: '2027-01-01',
    summary: {
      en: 'Independent, open-source civic technology portal for the Municipality of Lazi with local service guides, office and facility directory, barangay maps, schools, and municipal statistics.',
      ceb: 'Independente ug open-source nga civic portal alang sa Lungsod sa Lazi nga adunay giya sa lokal nga serbisyo, direktoryo sa mga opisina ug pasilidad, mapa sa mga barangay, eskwelahan, ug estadistika sa lungsod.',
    },
    disclaimer: {
      en: 'Independent, unofficial community portal built on Better Local Gov — not affiliated with or endorsed by the Municipal Government of Lazi.',
      ceb: 'Independente ug dili opisyal nga portal sa komunidad nga gitukod gamit ang Better Local Gov — dili opisyal nga website sa Munisipyo sa Lazi.',
    },
    sections: [
      {
        label: { en: 'Directory', ceb: 'Direktoryo' },
        path: '/directory',
      },
      {
        label: { en: 'Barangays', ceb: 'Mga barangay' },
        path: '/barangays',
      },
      {
        label: { en: 'Services', ceb: 'Mga serbisyo' },
        path: '/services',
      },
      {
        label: { en: 'Statistics', ceb: 'Estadistika' },
        path: '/statistics',
      },
    ],
  },
];

export const MUNICIPAL_PORTAL_BY_SLUG: Record<string, MunicipalPortal> =
  Object.fromEntries(MUNICIPAL_PORTALS.map(portal => [portal.slug, portal]));

export const MUNICIPAL_PORTAL_BY_NAME: Record<string, MunicipalPortal> =
  Object.fromEntries(
    MUNICIPAL_PORTALS.map(portal => [portal.municipality, portal])
  );
