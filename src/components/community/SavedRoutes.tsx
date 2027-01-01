import { Link } from 'react-router';
import { Bookmark, BookmarkCheck, X } from 'lucide-react';
import { useSavedRoutes } from '../../hooks/useSavedRoutes';
import { useLanguage } from '../../hooks/useLanguage';
import { knownRoute, routeUrl, type FerryRoute } from '../../lib/ferries';

export default function SavedRoutes(route: FerryRoute) {
  const { routes, toggle, failed } = useSavedRoutes();
  const { copy } = useLanguage();
  const saved = routes.some(r => routeUrl(r) === routeUrl(route));
  const Icon = saved ? BookmarkCheck : Bookmark;
  return (
    <section
      className="mb-6 space-y-2 text-sm"
      aria-labelledby="saved-route-heading"
    >
      <div className="flex flex-wrap items-center gap-3">
        <h2 id="saved-route-heading" className="font-bold">
          {copy('Saved routes', 'Mga gi-save nga ruta')}
        </h2>
        {knownRoute(route) && (
          <button
            type="button"
            aria-pressed={saved}
            onClick={() => toggle(route)}
            className="inline-flex items-center gap-2 rounded-lg bg-primary-600 px-3 py-2 font-semibold text-white hover:bg-primary-700"
          >
            <Icon className="size-4" aria-hidden="true" />
            {saved
              ? copy('Remove saved route', 'Tangtanga ang ruta')
              : copy('Save route', 'I-save ang ruta')}
          </button>
        )}
      </div>
      <p className="text-xs text-gray-600">
        {copy(
          'Choose both ports to save a route on this device. Saved routes open today’s timetable.',
          'Pilia ang duha ka pantalan aron ma-save ang ruta sa device. Ipakita ang iskedyul karon.'
        )}
      </p>
      {failed && (
        <p role="alert">
          {copy(
            'Could not save changes. Check browser storage.',
            'Wala ma-save ang kausaban. Susiha ang storage sa browser.'
          )}
        </p>
      )}
      <ul className="flex flex-wrap gap-2">
        {routes.map(r => (
          <li
            key={routeUrl(r)}
            className="inline-flex rounded-lg border border-primary-200 text-primary-700 font-medium"
          >
            <Link className="py-2.5 pl-3 hover:underline" to={routeUrl(r)}>
              {r.from} → {r.to}
            </Link>
            <button
              className="px-3"
              type="button"
              aria-label={
                copy('Remove', 'Tangtanga') + ' ' + r.from + ' → ' + r.to
              }
              onClick={() => toggle(r)}
            >
              <X className="size-4" aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
