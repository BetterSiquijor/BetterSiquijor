import { useState } from 'react';
import { Copy, Download, Share2 } from 'lucide-react';
import { useLanguage } from '../hooks/useLanguage';
import { makeUpdateCard } from '../lib/updateCard';
import { periodLabel, type UpdateItem } from '../lib/updates';

export default function ShareUpdate({ item }: { item: UpdateItem }) {
  const { copy, bisaya } = useLanguage();
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const url = 'https://bettersiquijor.org/updates#' + item.id;
  const title = bisaya ? item.cebTitle : item.title;
  const filename =
    'BetterSiquijor-' + item.id + (bisaya ? '-ceb' : '-en') + '.png';
  async function share(native: boolean) {
    setMessage('');
    try {
      if (native) {
        const data: ShareData = {
          url,
          title,
          text: [periodLabel(item, Date.now(), bisaya), title]
            .filter(Boolean)
            .join(' · '),
        };
        if (
          navigator.canShare?.({
            files: [new File([], filename, { type: 'image/png' })],
          })
        ) {
          setBusy(true);
          try {
            const image = await makeUpdateCard(item, bisaya, Date.now());
            const files = [new File([image], filename, { type: 'image/png' })];
            if (navigator.canShare({ ...data, files })) data.files = files;
          } catch {
            // The stable link and dated title still work without an image.
          }
        }
        await navigator.share(data);
      } else {
        await navigator.clipboard.writeText(url);
        setMessage(copy('Link copied', 'Nakopya na ang link'));
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError'))
        setMessage(url);
    } finally {
      setBusy(false);
    }
  }
  async function save() {
    setBusy(true);
    setMessage('');
    try {
      const image = await makeUpdateCard(item, bisaya, Date.now());
      const link = document.createElement('a');
      link.href = URL.createObjectURL(image);
      link.download = filename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
    } catch {
      setMessage(
        copy(
          'Could not create the image. Copy the link instead.',
          'Dili mahimo ang hulagway. Kopyaha ang link.'
        )
      );
    } finally {
      setBusy(false);
    }
  }
  const style = 'inline-flex items-center gap-1.5 py-2 hover:underline';
  return (
    <div className="no-print mt-3 flex flex-wrap gap-x-5 items-center text-sm font-semibold text-primary-700">
      {typeof navigator.share === 'function' && (
        <button
          type="button"
          className={style}
          disabled={busy}
          onClick={() => void share(true)}
        >
          <Share2 className="size-4" aria-hidden="true" />
          {copy('Share', 'Ipaambit')}
        </button>
      )}
      <button type="button" className={style} onClick={() => void share(false)}>
        <Copy className="size-4" aria-hidden="true" />
        {copy('Copy link', 'Kopyaha ang link')}
      </button>
      <button
        type="button"
        className={style}
        disabled={busy}
        onClick={() => void save()}
      >
        <Download className="size-4" aria-hidden="true" />
        {copy('Save image', 'I-save ang hulagway')}
      </button>
      <span
        className="text-xs text-gray-700 break-all select-all"
        role="status"
      >
        {message}
      </span>
    </div>
  );
}
