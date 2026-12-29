import { useState } from 'react';
import { Printer } from 'lucide-react';
import {
  SERVICE_CHECKLISTS,
  type ServiceLocationKind,
} from '../data/checklists';
import { useLanguage } from '../hooks/useLanguage';
import SEO from '../components/SEO';
import Section from '../components/ui/Section';
import Breadcrumbs from '../components/ui/Breadcrumbs';
import { Heading } from '../components/ui/Heading';
import ChecklistWidget from '../components/ChecklistWidget';

export default function Checklists() {
  const { copy } = useLanguage();
  const [locationFilter, setLocationFilter] = useState<
    '' | ServiceLocationKind
  >('');

  const visible = SERVICE_CHECKLISTS.filter(
    c => !locationFilter || c.locationKind === locationFilter
  );

  const filterButtons: {
    id: '' | ServiceLocationKind;
    en: string;
    ceb: string;
  }[] = [
    { id: '', en: 'All checklists', ceb: 'Tanang checklist' },
    {
      id: 'on-island',
      en: 'Completed on Siquijor',
      ceb: 'Mahuman sa Siquijor',
    },
    {
      id: 'hybrid',
      en: 'Online / Partial on Siquijor',
      ceb: 'Online / Bahin sa Siquijor',
    },
    {
      id: 'off-island',
      en: 'Requires Dumaguete / Cebu trip',
      ceb: 'Kinahanglan mobiyahe sa Dumaguete / Cebu',
    },
  ];

  return (
    <>
      <SEO
        title={copy(
          'Service Checklists — What to Bring',
          'Mga Checklist sa Serbisyo — Unsay Dad-on'
        )}
        description={copy(
          'Interactive, printable document checklists for PSA certificates, passports, Police/NBI clearances, business permits, Senior/PWD/Solo Parent IDs, and DSWD AICS in Siquijor.',
          'Ma-tsek ug ma-print nga listahan sa mga dokumento alang sa PSA, pasaporte, Police/NBI clearance, permiso sa negosyo, Senior/PWD/Solo Parent ID, ug DSWD AICS.'
        )}
      />
      <Section>
        <div className="no-print">
          <Breadcrumbs className="mb-5" />
        </div>
        <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
          <div>
            <Heading>
              {copy(
                'Service checklists (“What to bring”)',
                'Mga checklist sa serbisyo (“Unsay dad-on”)'
              )}
            </Heading>
            <p className="text-gray-700 mt-2 max-w-3xl">
              {copy(
                'Check off documents before visiting a municipal hall or boarding a ferry to Dumaguete. Your checkmarks stay saved privately on this device, and each card shows whether the transaction can be completed on Siquijor.',
                'I-tsek ang imong mga dokumento sa dili pa moadto sa munisipyo o mosakay og barko paingon sa Dumaguete. Gi-save ra sa imong device ang imong mga tsek, ug makita kon mahuman ba kini dinhi sa Siquijor.'
              )}
            </p>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="no-print inline-flex items-center gap-2 rounded-md border border-primary-600 bg-surface px-4 py-2.5 text-sm font-medium text-primary-700 hover:bg-primary-50"
          >
            <Printer className="w-4 h-4" aria-hidden="true" />
            {copy('Print checklists', 'I-print ang checklist')}
          </button>
        </div>

        <div
          className="no-print flex flex-wrap gap-2 mb-6"
          role="group"
          aria-label={copy('Filter by location', 'Sal-a sumala sa lokasyon')}
        >
          {filterButtons.map(b => (
            <button
              key={b.id || 'all'}
              type="button"
              aria-pressed={locationFilter === b.id}
              onClick={() => setLocationFilter(b.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition-colors ${
                locationFilter === b.id
                  ? 'bg-primary-600 text-white border-primary-600'
                  : 'bg-surface text-primary-700 border-gray-300 hover:bg-primary-50'
              }`}
            >
              {copy(b.en, b.ceb)}
            </button>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-2">
          {visible.map(checklist => (
            <ChecklistWidget key={checklist.slug} checklist={checklist} />
          ))}
        </div>
      </Section>
    </>
  );
}
