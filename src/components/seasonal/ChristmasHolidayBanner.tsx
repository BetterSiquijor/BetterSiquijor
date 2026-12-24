import { useState } from 'react';
import { Link } from 'react-router';
import { CalendarDays, X } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import { useSeasonalTheme } from '../../hooks/useSeasonalTheme';

const BANNER_DISMISS_KEY = 'bettersiquijor.paskoBannerDismissed.2026';

export default function ChristmasHolidayBanner() {
  const { copy } = useLanguage();
  const { isChristmas } = useSeasonalTheme();
  const [dismissed, setDismissed] = useState(() => {
    try {
      return window.sessionStorage.getItem(BANNER_DISMISS_KEY) === '1';
    } catch {
      return false;
    }
  });
  const year = new Date().getFullYear();
  if (!isChristmas || dismissed || year !== 2026) return null;

  function dismiss() {
    setDismissed(true);
    try {
      window.sessionStorage.setItem(BANNER_DISMISS_KEY, '1');
    } catch {
      // The banner can still be dismissed if storage is unavailable.
    }
  }

  return (
    <aside className="no-print bg-amber-50 text-amber-950">
      <div className="container mx-auto flex items-center gap-3 px-4 py-1.5 text-sm">
        <CalendarDays aria-hidden="true" className="size-4 shrink-0" />
        <Link
          className="flex-1 py-1 hover:underline"
          to="/services/citizen-services/public-holidays-2026"
        >
          <strong>{copy('Dec 24–31, 2026', 'Dis 24–31, 2026')}</strong>
          {' · '}
          {copy(
            'Check holiday dates and pay rules',
            'Susiha ang mga holiday ug lagda sa sweldo'
          )}
          &nbsp;→
        </Link>
        <button
          type="button"
          onClick={dismiss}
          aria-label={copy('Dismiss holiday guide', 'Isira ang giya sa Pasko')}
          className="rounded-md p-2 hover:bg-amber-100"
        >
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
