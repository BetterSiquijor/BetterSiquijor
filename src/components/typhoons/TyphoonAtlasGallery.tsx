import { useEffect, useRef, useState } from 'react';
import { Download, Expand, Image as ImageIcon, X } from 'lucide-react';
import { useLanguage } from '../../hooks/useLanguage';
import {
  formatBytesCompact,
  typhoonSummary,
  type AtlasPosterMeta,
} from '../../lib/typhoonTracks';

/**
 * Publication-grade cartographic atlas gallery showcasing the three
 * high-resolution Siquijor & Visayas historical typhoon maps with an
 * accessible full-screen lightbox viewer and direct download links.
 */
export default function TyphoonAtlasGallery() {
  const { copy } = useLanguage();
  const [activePoster, setActivePoster] = useState<AtlasPosterMeta | null>(
    null
  );
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (activePoster && !dialog.open) {
      dialog.showModal();
    } else if (!activePoster && dialog.open) {
      dialog.close();
    }
  }, [activePoster]);

  return (
    <section aria-labelledby="typhoon-atlas-heading" className="space-y-4">
      <div>
        <h2
          id="typhoon-atlas-heading"
          className="section-heading text-gray-900 flex items-center gap-2"
        >
          <ImageIcon
            className="w-6 h-6 text-primary-600 shrink-0"
            aria-hidden="true"
          />
          {copy(
            'High-resolution cartographic atlas maps',
            'Mga detalyadong mapa ug atlas sa kasaysayan sa bagyo'
          )}
        </h2>
        <p className="text-sm text-gray-700 mt-1 max-w-3xl">
          {copy(
            'Three publication-grade cartographic maps generated directly from the same NOAA IBTrACS v04r01 and GADM v4.1 dataset. Click any poster to inspect full-screen or save for offline briefing and classroom use.',
            'Tulo ka detalyadong mapa nga gihimo gikan sa parehong datos sa NOAA IBTrACS v04r01 ug GADM v4.1. Pindota ang bisan unsang mapa aron tan-awon og dako o i-download alang sa offline nga gamit.'
          )}
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {typhoonSummary.curated.atlasPosters.map(poster => (
          <article
            key={poster.id}
            className="rounded-xl border border-gray-200 bg-surface overflow-hidden flex flex-col justify-between"
          >
            <div>
              <button
                type="button"
                onClick={() => setActivePoster(poster)}
                className="group relative block w-full overflow-hidden bg-[#06111e] text-left focus-visible:outline-offset-0"
              >
                <img
                  src={poster.src}
                  alt={copy(poster.titleEn, poster.titleCeb)}
                  width={poster.width}
                  height={poster.height}
                  loading="lazy"
                  className="w-full h-52 object-cover object-top transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <span className="absolute bottom-2.5 right-2.5 inline-flex items-center gap-1 rounded-md bg-[#06111e]/90 border border-slate-600 px-2.5 py-1 text-xs font-semibold text-white">
                  <Expand className="w-3.5 h-3.5" aria-hidden="true" />
                  {copy('Expand map', 'Palapda')}
                </span>
              </button>
              <div className="p-4">
                <h3 className="font-bold text-base text-gray-900 leading-snug">
                  {copy(poster.titleEn, poster.titleCeb)}
                </h3>
                <p className="text-xs text-gray-700 mt-1.5 leading-relaxed">
                  {copy(poster.captionEn, poster.captionCeb)}
                </p>
              </div>
            </div>
            <div className="px-4 pb-4 pt-2 border-t border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-mono text-gray-600">
                {poster.width}×{poster.height} WebP
                {poster.sizeBytes
                  ? ` · ${formatBytesCompact(poster.sizeBytes)}`
                  : ''}
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setActivePoster(poster)}
                  className="font-semibold text-primary-700 hover:underline"
                >
                  {copy('View full size', 'Tan-awa og dako')}
                </button>
                <a
                  href={poster.src}
                  download
                  className="inline-flex items-center gap-1 font-semibold text-primary-700 hover:underline"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  {copy('Save', 'I-save')}
                </a>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Full-Screen Accessible Lightbox Dialog */}
      <dialog
        ref={dialogRef}
        onClose={() => setActivePoster(null)}
        onClick={e => {
          if (e.target === dialogRef.current) setActivePoster(null);
        }}
        className="backdrop:bg-black/80 bg-transparent p-2 sm:p-4 max-w-[96vw] max-h-[95vh] m-auto"
      >
        {activePoster && (
          <div className="rounded-xl border border-slate-700 bg-[#06111e] text-slate-100 overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-slate-700 bg-[#0a1a2d]">
              <div className="min-w-0">
                <h3 className="text-sm sm:text-base font-bold text-white truncate">
                  {copy(activePoster.titleEn, activePoster.titleCeb)}
                </h3>
                <p className="text-xs text-slate-300 mt-0.5 line-clamp-1">
                  {copy(activePoster.captionEn, activePoster.captionCeb)}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={activePoster.src}
                  download
                  className="inline-flex items-center gap-1.5 rounded-md bg-primary-600 hover:bg-primary-700 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  {copy('Download image', 'I-download')}
                </a>
                <button
                  type="button"
                  onClick={() => setActivePoster(null)}
                  className="inline-flex items-center gap-1 rounded-md border border-slate-600 bg-slate-800 hover:bg-slate-700 px-2.5 py-1.5 text-xs font-semibold text-white"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                  {copy('Close', 'Isira')}
                </button>
              </div>
            </div>
            <div className="overflow-auto p-2 sm:p-3 flex items-center justify-center">
              <img
                src={activePoster.src}
                alt={copy(activePoster.titleEn, activePoster.titleCeb)}
                width={activePoster.width}
                height={activePoster.height}
                className="max-w-full h-auto rounded"
              />
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
