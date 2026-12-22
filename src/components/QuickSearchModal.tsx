import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router';
import { Search as SearchIcon, X, ArrowRight } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { runPortalSearch, type SearchEntryType } from '../lib/searchIndex';

const QUICK_SUGGESTIONS = [
  { q: 'hotlines', en: 'Emergency hotlines', ceb: 'Mga hotline' },
  { q: 'ferry', en: 'Ferry schedules', ceb: 'Iskedyul sa barko' },
  { q: 'brownout', en: 'Brownouts & PROSIELCO', ceb: 'Brownout ug PROSIELCO' },
  { q: 'bagyo', en: 'Typhoon readiness', ceb: 'Pagpangandam sa bagyo' },
  { q: 'checklist', en: 'Service checklists', ceb: 'Mga checklist' },
  { q: 'tesda', en: 'TESDA courses', ceb: 'Mga kurso sa TESDA' },
];

const BADGE_LABEL: Record<SearchEntryType, string> = {
  tools: 'Community tool',
  services: 'Service',
  government: 'Government',
  pages: 'Project information',
  facilities: 'Facility',
  offices: 'Office',
  schools: 'School',
  barangays: 'Barangay',
  hotlines: 'Emergency hotline',
};

export default function QuickSearchModal({ onClose }: { onClose: () => void }) {
  const { copy, label, bisaya } = useLanguage();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const results = useMemo(
    () => runPortalSearch({ query, bisaya }).slice(0, 10),
    [query, bisaya]
  );

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const clampedIndex =
    results.length > 0 ? Math.min(activeIndex, results.length - 1) : 0;

  function go(url: string) {
    onClose();
    navigate(url);
  }

  function handleQueryChange(next: string) {
    setQuery(next);
    setActiveIndex(0);
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    } else if (e.key === 'ArrowDown' && results.length > 0) {
      e.preventDefault();
      setActiveIndex(i => (i + 1) % results.length);
    } else if (e.key === 'ArrowUp' && results.length > 0) {
      e.preventDefault();
      setActiveIndex(i => (i - 1 + results.length) % results.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[clampedIndex]) {
        go(results[clampedIndex].url);
      } else if (query.trim()) {
        go(`/search?q=${encodeURIComponent(query.trim())}`);
      }
    }
  }

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-start justify-center bg-black/50 px-4 pt-16 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label={copy('Quick search', 'Dali nga pagpangita')}
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl bg-white shadow-2xl border border-gray-200 overflow-hidden"
        onClick={e => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="flex items-center gap-2 border-b border-gray-200 px-4 py-3">
          <SearchIcon
            className="w-5 h-5 text-gray-500 shrink-0"
            aria-hidden="true"
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={e => handleQueryChange(e.target.value)}
            maxLength={120}
            placeholder={copy(
              'Search hotlines, ferries, brownouts, barangays, TESDA, offices…',
              'Pangita og hotline, barko, brownout, barangay, TESDA, opisina…'
            )}
            className="w-full text-sm text-gray-900 placeholder:text-gray-500 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label={copy('Close search', 'Isira ang pagpangita')}
            className="p-1 text-gray-600 hover:text-gray-900 rounded"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="max-h-[60vh] overflow-y-auto p-3">
          {!query.trim() ? (
            <div className="p-2">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500 mb-2">
                {copy('Popular lookups', 'Kasagarang gipangita')}
              </p>
              <div className="flex flex-wrap gap-2">
                {QUICK_SUGGESTIONS.map(s => (
                  <button
                    key={s.q}
                    type="button"
                    onClick={() => handleQueryChange(s.q)}
                    className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-medium text-gray-800 hover:bg-primary-50 hover:border-primary-300 hover:text-primary-800"
                  >
                    {copy(s.en, s.ceb)}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length > 0 ? (
            <ul className="space-y-1">
              {results.map((hit, idx) => (
                <li key={hit.id}>
                  <button
                    type="button"
                    onClick={() => go(hit.url)}
                    onMouseEnter={() => setActiveIndex(idx)}
                    className={`w-full text-left rounded-lg px-3 py-2.5 transition-colors flex items-start justify-between gap-3 ${
                      idx === clampedIndex
                        ? 'bg-primary-50'
                        : 'hover:bg-gray-50'
                    }`}
                  >
                    <div className="min-w-0">
                      <span className="inline-block text-[11px] font-medium px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 mb-1">
                        {label(BADGE_LABEL[hit.type])}
                      </span>
                      <p className="text-sm font-semibold text-gray-900 truncate">
                        {hit.title}
                      </p>
                      <p className="text-xs text-gray-600 line-clamp-1 mt-0.5">
                        {hit.description}
                      </p>
                    </div>
                    <ArrowRight
                      className="w-4 h-4 text-primary-600 shrink-0 mt-1"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="p-6 text-center text-sm text-gray-600">
              {copy(
                'No matches found. Try a municipality name or Bisaya term.',
                'Walay nakita nga resulta. Sulayi ang ngalan sa lungsod o laing pulong.'
              )}
            </p>
          )}
        </div>

        <div className="border-t border-gray-200 bg-gray-50 px-4 py-2.5 flex items-center justify-between text-xs text-gray-600">
          <span>
            {copy(
              'Tip: Press ↑↓ to navigate, Enter to open, Esc to close',
              'Gamita ang ↑↓ sa pagpili, Enter sa pag-abli, Esc sa pagsira'
            )}
          </span>
          <button
            type="button"
            onClick={() =>
              go(
                query.trim()
                  ? `/search?q=${encodeURIComponent(query.trim())}`
                  : '/search'
              )
            }
            className="text-primary-700 font-semibold hover:underline"
          >
            {copy('Full search page', 'Tibuok panid sa pagpangita')} →
          </button>
        </div>
      </div>
    </div>
  );
}
