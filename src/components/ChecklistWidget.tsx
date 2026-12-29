import { useState } from 'react';
import { Link } from 'react-router';
import { CheckSquare, Printer, RotateCcw, Square } from 'lucide-react';
import type { ServiceChecklist } from '../data/checklists';
import { useLanguage } from '../hooks/useLanguage';

function storageKey(slug: string) {
  return `bettersiquijor.checklist.v1.${slug}`;
}

function readChecked(slug: string): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(storageKey(slug));
    if (!raw) return {};
    return JSON.parse(raw) as Record<string, boolean>;
  } catch {
    return {};
  }
}

export default function ChecklistWidget({
  checklist,
  compact = false,
}: {
  checklist: ServiceChecklist;
  compact?: boolean;
}) {
  const { copy } = useLanguage();
  const [checkedBySlug, setCheckedBySlug] = useState<
    Record<string, Record<string, boolean>>
  >(() =>
    typeof window !== 'undefined'
      ? { [checklist.slug]: readChecked(checklist.slug) }
      : {}
  );

  const checked =
    checkedBySlug[checklist.slug] ??
    (typeof window !== 'undefined' ? readChecked(checklist.slug) : {});

  function toggle(id: string) {
    setCheckedBySlug(prev => {
      const current = prev[checklist.slug] ?? readChecked(checklist.slug);
      const nextForSlug = { ...current, [id]: !current[id] };
      try {
        window.localStorage.setItem(
          storageKey(checklist.slug),
          JSON.stringify(nextForSlug)
        );
      } catch {
        // Ignore storage errors.
      }
      return { ...prev, [checklist.slug]: nextForSlug };
    });
  }

  function reset() {
    setCheckedBySlug(prev => ({ ...prev, [checklist.slug]: {} }));
    try {
      window.localStorage.removeItem(storageKey(checklist.slug));
    } catch {
      // Ignore storage errors.
    }
  }

  const total = checklist.items.length;
  const done = checklist.items.filter(i => checked[i.id]).length;
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;

  const badgeTone =
    checklist.locationKind === 'on-island'
      ? 'bg-success-100 text-success-800 border-success-300'
      : checklist.locationKind === 'off-island'
        ? 'bg-warning-100 text-warning-900 border-warning-400'
        : 'bg-primary-100 text-primary-900 border-primary-300';

  return (
    <article className="print-card rounded-lg border border-gray-300 border-t-4 border-t-primary-600 bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-2 mb-2">
        <span
          className={`inline-block rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badgeTone}`}
        >
          {copy(checklist.locationEn, checklist.locationCeb)}
        </span>
        <span className="text-xs font-semibold text-gray-700 tabular-nums">
          {done}/{total} {copy('ready', 'andam')} ({pct}%)
        </span>
      </div>

      <h3 className="text-lg font-bold text-gray-900">
        {compact
          ? copy(
              'Interactive "What to Bring" Checklist',
              'Checklist sa mga Dad-on'
            )
          : copy(checklist.titleEn, checklist.titleCeb)}
      </h3>
      {!compact && (
        <p className="text-sm text-gray-700 mt-1">
          {copy(checklist.summaryEn, checklist.summaryCeb)}
        </p>
      )}

      {/* Progress bar */}
      <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden my-3">
        <div
          className="h-full bg-success-600 transition-all"
          style={{ width: `${pct}%` }}
        />
      </div>

      <ul className="space-y-2.5 my-4">
        {checklist.items.map(item => {
          const isChecked = Boolean(checked[item.id]);
          return (
            <li key={item.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={isChecked}
                onClick={() => toggle(item.id)}
                className={`w-full text-left flex items-start gap-2.5 rounded-md border p-2.5 text-sm transition-colors ${
                  isChecked
                    ? 'border-success-300 bg-success-50 text-gray-700 line-through'
                    : 'border-gray-200 bg-surface text-gray-900 hover:bg-gray-50'
                }`}
              >
                {isChecked ? (
                  <CheckSquare
                    className="w-4 h-4 text-success-700 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                ) : (
                  <Square
                    className="w-4 h-4 text-gray-500 shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                )}
                <span>{copy(item.en, item.ceb)}</span>
              </button>
            </li>
          );
        })}
      </ul>

      {checklist.feeNoteEn && (
        <p className="text-xs text-gray-700 bg-gray-50 border border-gray-200 rounded p-2.5 mb-3">
          {copy(
            checklist.feeNoteEn,
            checklist.feeNoteCeb || checklist.feeNoteEn
          )}
        </p>
      )}

      <div className="no-print flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-100 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          {!compact && (
            <Link
              to={checklist.guidePath}
              className="text-primary-700 font-semibold underline"
            >
              {copy('Read full official guide', 'Basaha ang tibuok giya')} →
            </Link>
          )}
          {compact && (
            <Link
              to="/checklists"
              className="text-primary-700 font-semibold underline"
            >
              {copy('All service checklists', 'Tanang checklist sa serbisyo')} →
            </Link>
          )}
        </div>
        <div className="flex items-center gap-3">
          {done > 0 && (
            <button
              type="button"
              onClick={reset}
              className="inline-flex items-center gap-1 text-gray-700 hover:text-gray-900 underline"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              {copy('Reset', 'I-reset')}
            </button>
          )}
          {!compact && (
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1 text-primary-700 hover:underline"
            >
              <Printer className="w-3.5 h-3.5" aria-hidden="true" />
              {copy('Print', 'I-print')}
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
