import { useState } from 'react';
import { Check, Copy, Flag } from 'lucide-react';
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
  const [note, setNote] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [copied, setCopied] = useState(false);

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
      'https://bettersiquijor.org' + pathname,
      record,
      source,
      '',
      copy('What changed?', 'Unsay nausab?'),
      note,
      '',
      copy(
        'New public source URL and document date',
        'Link sa bag-ong publikong tinubdan ug petsa sa dokumento'
      ),
      sourceUrl,
      '',
    ].join('\n')
  );

  const plainReport = [
    `BetterSiquijor Correction Report`,
    `Page: https://bettersiquijor.org${pathname}`,
    record ? `Record: ${record}` : null,
    source ? `Current source: ${source}` : null,
    `What changed: ${note.trim() || '[Describe what changed]'}`,
    `New dated public source: ${sourceUrl.trim() || '[Paste public source URL and date]'}`,
  ]
    .filter(Boolean)
    .join('\n');

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(plainReport);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failures.
    }
  }

  return (
    <details className="no-print text-sm font-normal text-gray-700 mt-3">
      <summary className="cursor-pointer text-primary-700 hover:underline w-fit">
        <Flag aria-hidden="true" className="inline mr-1 h-4 w-4" />
        {copy('Report outdated information', 'Itaho ang karaang impormasyon')}
        {record && <span className="sr-only"> — {record}</span>}
      </summary>
      <p className="my-2 max-w-xl">
        {copy(
          'Include a dated public source and leave out personal information. You can submit via GitHub or copy a formatted report without a GitHub account.',
          'Iapil ang tinubdan ug petsa ug ayaw iapil ang personal nga impormasyon. Mahimo nimong isumite sa GitHub o kopyahon ang taho bisan walay GitHub account.'
        )}
      </p>

      <div className="my-3 max-w-xl space-y-2 rounded-md border border-gray-200 bg-gray-50 p-3">
        <label className="block text-xs font-medium text-gray-800">
          {copy('What changed? (optional)', 'Unsay nausab? (opsyonal)')}
          <input
            type="text"
            value={note}
            maxLength={240}
            onChange={e => setNote(e.target.value)}
            placeholder={copy(
              'e.g. New phone number or updated 2026 schedule',
              'pananglitan: Bag-ong numero o iskedyul sa 2026'
            )}
            className="mt-1 w-full rounded border border-gray-300 bg-surface px-2.5 py-1.5 text-xs"
          />
        </label>
        <label className="block text-xs font-medium text-gray-800">
          {copy(
            'Dated public source link (optional)',
            'Link sa publikong tinubdan ug petsa (opsyonal)'
          )}
          <input
            type="text"
            value={sourceUrl}
            maxLength={240}
            onChange={e => setSourceUrl(e.target.value)}
            placeholder="https://..."
            className="mt-1 w-full rounded border border-gray-300 bg-surface px-2.5 py-1.5 text-xs"
          />
        </label>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <a
            className="text-xs font-semibold text-primary-700 underline"
            target="_blank"
            rel="noopener noreferrer"
            href={issue.href}
          >
            {copy('Prepare report on GitHub', 'Andama ang taho sa GitHub')} ↗
          </a>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="inline-flex items-center gap-1 rounded border border-primary-300 bg-surface px-2.5 py-1 text-xs font-semibold text-primary-800 hover:bg-primary-50"
          >
            {copied ? (
              <>
                <Check
                  className="w-3.5 h-3.5 text-success-700"
                  aria-hidden="true"
                />
                {copy('Copied report', 'Nakopya na')}
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                {copy('Copy without GitHub', 'Kopyaha (walay GitHub)')}
              </>
            )}
          </button>
          <a
            className="text-xs text-primary-700 underline"
            target="_blank"
            rel="noopener noreferrer"
            href="https://facebook.com/bettersiquijor"
          >
            {copy('Send via Facebook', 'Ipadala sa Facebook')} ↗
          </a>
          <a
            className="text-xs text-primary-700 underline"
            target="_blank"
            rel="noopener noreferrer"
            href="https://discord.gg/bYBgkgdCVB"
          >
            {copy('Send via Discord', 'Ipadala sa Discord')} ↗
          </a>
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-xs">
        <Link className="underline text-primary-700" to="/verify">
          {copy(
            'Data coverage & FOI helper',
            'Coverage sa datos ug FOI helper'
          )}
        </Link>
        <Link
          className="underline text-gray-700"
          to="/government/sources/corrections"
        >
          {copy('Correction guidelines', 'Giya sa pagtul-id')}
        </Link>
      </div>
    </details>
  );
}
