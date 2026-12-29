import type { ReactNode } from 'react';
import { useLanguage } from '../../hooks/useLanguage';
import { sources } from '../../../data/sources/community-sources.json';
import Report from '../Report';

export const inputStyle =
  'w-full min-w-0 px-3 py-2.5 mt-1 rounded-md bg-surface text-base border border-gray-300 text-gray-900 focus:ring-2 focus:ring-primary-500';
export const linkStyle =
  'text-primary-700 underline underline-offset-2 hover:text-primary-900';
export function Select({
  label,
  value,
  options,
  onChange,
  all,
}: {
  label: string;
  value: string;
  options: string[];
  onChange: (value: string) => void;
  all?: string;
}) {
  const { label: translate } = useLanguage();
  return (
    <label className="min-w-0 block font-medium text-sm text-gray-800">
      {label}
      <select
        className={inputStyle}
        value={value}
        onChange={e => onChange(e.target.value)}
      >
        {all && <option value="">{all}</option>}
        {options.map(text => (
          <option key={text} value={text}>
            {translate(text)}
          </option>
        ))}
      </select>
    </label>
  );
}
export function FilterBar({
  children,
  reset,
}: {
  children: ReactNode;
  reset: () => void;
}) {
  const { copy } = useLanguage();
  return (
    <div className="p-4 sm:p-5 bg-primary-50 border border-primary-100 rounded-xl mb-5 grid gap-3 sm:grid-cols-2 lg:flex lg:items-end [&>label]:flex-1">
      {children}
      <button
        className="text-sm underline text-primary-700 py-3 px-2 justify-self-start"
        type="button"
        onClick={reset}
      >
        {copy('Reset filters', 'Ibalik ang tanan')}
      </button>
    </div>
  );
}
export function Results({ count }: { count: number }) {
  const { copy } = useLanguage();
  return (
    <p role="status" className="text-sm text-gray-700 my-4">
      {count
        ? copy(
            count + ' matching ' + (count === 1 ? 'record' : 'records'),
            count + ' ka rekord ang nakit-an'
          )
        : copy(
            'No matching records in this collection. Try a different filter.',
            'Walay nagtugma nga rekord sa listahan. Usba ang pagsala.'
          )}
    </p>
  );
}
export function Evidence({ ids, record }: { ids: string[]; record?: string }) {
  const { copy } = useLanguage();
  const refs = ids.map(id => sources.find(s => s.id === id)!);
  return (
    <div className="border-t border-gray-200 mt-4 pt-3 text-sm text-gray-700">
      <details>
        <summary className="cursor-pointer text-primary-700 w-fit hover:underline">
          {copy('Sources and dates', 'Mga tinubdan ug petsa')} ({refs.length})
        </summary>
        <ul className="space-y-3 mt-3">
          {refs.map(s => (
            <li key={s.id} lang="en" className="break-words">
              <a href={s.url} className={linkStyle}>
                {s.publisher} · {s.title}
              </a>
              <p>
                {s.sourceDate || 'Undated'} · Reviewed {s.reviewedAt}
              </p>
              <p>{s.coverage}</p>
            </li>
          ))}
        </ul>
      </details>
      {record && <Report record={record} source={refs[0].url} />}
    </div>
  );
}
export function Phone({ phone }: { phone: string }) {
  return (
    <a href={'tel:' + phone.replace(/[^+\d]/g, '')} className={linkStyle}>
      {phone}
    </a>
  );
}
