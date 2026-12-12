import { Flag } from 'lucide-react';
import { useLocation, Link } from 'react-router';
import { useLanguage } from '../hooks/useLanguage';

export default function Report({
  record,
  source,
  pagePath,
}: {
  pagePath?: string;
  record?: string;
  source?: string;
}) {
  const { copy } = useLanguage();
  const location = useLocation();
  const pathname = pagePath || location.pathname;
  // Only the public page and record go into the draft. Never forward a search query or fragment.
  const issue = new URL(
    'https://github.com/BetterSiquijor/BetterSiquijor/issues/new'
  );
  const title = record || pathname;
  issue.searchParams.set(
    'title',
    copy('Outdated information — ', 'Karaang impormasyon — ') + title
  );
  issue.searchParams.set(
    'body',
    [
      'https://bettersiquijor.vercel.app' + pathname,
      record,
      source,
      '',
      copy('What changed?', 'Unsay nausab?'),
      '',
      copy(
        'New public source URL and document date',
        'Link sa bag-ong publikong tinubdan ug petsa sa dokumento'
      ),
      '',
    ].join('\n')
  );
  return (
    <details className="no-print text-sm font-normal text-gray-700 mt-3">
      <summary className="cursor-pointer text-primary-700 hover:underline w-fit">
        <Flag aria-hidden="true" className="inline mr-1 h-4 w-4" />
        {copy('Report outdated information', 'Itaho ang karaang impormasyon')}
        {record && <span className="sr-only"> — {record}</span>}
      </summary>
      <p className="my-2 max-w-xl">
        {copy(
          'This opens a public GitHub draft for volunteer review. Include a dated public source. Leave out personal information. For service requests, contact the office directly.',
          'Mag-abli kini og draft sa GitHub para susihon sa mga boluntaryo. Publiko ang taho. Iapil ang tinubdan ug petsa. Ayaw iapil ang personal nga impormasyon. Para sa serbisyo, kontaka ang opisina.'
        )}
      </p>
      <a
        className="text-primary-700 underline"
        target="_blank"
        rel="noopener noreferrer"
        href={issue.href}
      >
        {copy('Prepare report on GitHub', 'Andama ang taho sa GitHub')} ↗
      </a>
      <Link className="ml-3 underline" to="/government/sources/corrections">
        {copy('Correction guidelines', 'Giya sa pagtul-id')}
      </Link>
    </details>
  );
}
