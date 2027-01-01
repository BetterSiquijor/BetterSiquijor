import { useClock } from '../../hooks/useClock';
import { useMemo } from 'react';
import { Link } from 'react-router';
import { ArrowRight, ArrowUpRight } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { runPortalSearch } from '../../lib/searchIndex';

export default function Suggestions({
  query,
  searchUrl,
}: {
  query: string;
  searchUrl: string;
}) {
  const { bisaya, copy } = useLanguage();
  const now = useClock();
  const hits = useMemo(
    () => runPortalSearch({ now, query, bisaya }).slice(0, 5),
    [query, bisaya, now]
  );
  return (
    <div className="absolute top-full inset-x-0 z-20 mt-2 max-h-[45dvh] overflow-y-auto rounded-xl border border-gray-200 bg-surface p-1.5 text-sm shadow-lg">
      {hits.length === 0 && (
        <p role="status" className="p-3 text-gray-600">
          {copy(
            'No matches. Try another name or a shorter search.',
            'Walay nakita. Sulayi ang laing ngalan o mas mubong pulong.'
          )}
        </p>
      )}
      {hits.map(hit => (
        <Link
          key={hit.id}
          to={hit.url}
          className="flex items-center justify-between gap-2 rounded-lg p-3 font-medium hover:bg-primary-50 focus:bg-primary-50 focus:outline-none"
        >
          <span className="line-clamp-2">{hit.title}</span>
          <ArrowUpRight
            className="size-4 shrink-0 text-primary-600"
            aria-hidden="true"
          />
        </Link>
      ))}
      <Link
        to={searchUrl}
        className="flex items-center justify-between gap-2 border-t border-gray-200 p-3 font-bold text-primary-700 hover:underline"
      >
        {copy('Full search', 'Tibuok panid sa pagpangita')}
        <ArrowRight className="size-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
