import {
  formatEffectiveDate,
  formatIsoDate,
  formatTownScope,
  getCategoryLabel,
  periodLabel,
  type UpdateItem,
} from './updates';
import { manilaDay } from './manila';

export async function makeUpdateCard(
  item: UpdateItem,
  bisaya: boolean,
  now: number
) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas unavailable');
  const mark = new Image();
  mark.src = '/better-siquijor.svg';
  await Promise.all([document.fonts.ready, mark.decode().catch(() => null)]);
  const ink = '#08274b',
    blue = '#0052bc',
    slate = '#425c78';
  const font = (weight: number, size: number) =>
    weight + ' ' + size + 'px "DM Sans", sans-serif';
  const lines: { text: string; y: number; font: string; color: string }[] = [];
  let y = 192;
  // Measure with the installed fonts and extend the card for long translations.
  function block(
    text: string,
    size: number,
    weight: number,
    color: string,
    gap = 22
  ) {
    if (!ctx) return;
    ctx.font = font(weight, size);
    let line = '';
    const push = () => {
      lines.push({ text: line, y, font: ctx.font, color });
      y += Math.ceil(size * 1.27);
      line = '';
    };
    for (const word of text.split(/\s+/)) {
      if (line && ctx.measureText(line + ' ' + word).width > 940) push();
      line += (line ? ' ' : '') + word;
    }
    if (line) push();
    y += gap;
  }
  const status = periodLabel(item, now, bisaya);
  const effective = formatEffectiveDate(item.effectiveDate, bisaya);
  block(
    [getCategoryLabel(item.category, bisaya), status]
      .filter(Boolean)
      .join('   /   '),
    31,
    700,
    blue
  );
  block(bisaya ? item.cebTitle : item.title, 52, 750, ink);
  block(
    [formatTownScope(item.towns, bisaya), effective]
      .filter(Boolean)
      .join('   ·   '),
    32,
    650,
    blue
  );
  block(bisaya ? item.cebSummary : item.summary, 34, 450, ink, 32);
  block(
    (bisaya ? 'Tinubdan' : 'Source') + '   ·   ' + item.sourceName,
    27,
    650,
    slate,
    10
  );
  block(
    (bisaya ? 'Gipatik' : 'Published') +
      '   ·   ' +
      formatIsoDate(item.publishedAt, bisaya),
    27,
    500,
    slate
  );
  canvas.height = Math.max(1350, y + 125);
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, 1080, canvas.height);
  ctx.fillStyle = '#e8f2ff';
  ctx.fillRect(0, 0, 1080, 148);
  if (mark.naturalWidth) ctx.drawImage(mark, 56, 20, 108, 108);
  ctx.fillStyle = ink;
  ctx.font = font(750, 44);
  ctx.fillText('BetterSiquijor', mark.naturalWidth ? 180 : 70, 90);
  ctx.font = font(600, 26);
  ctx.textAlign = 'right';
  ctx.fillText(
    (bisaya ? 'Gihimo' : 'Saved') +
      ' · ' +
      formatIsoDate(manilaDay(now), bisaya),
    1010,
    85
  );
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  for (const line of lines) {
    ctx.font = line.font;
    ctx.fillStyle = line.color;
    ctx.fillText(line.text, 70, line.y, 940);
  }
  ctx.fillStyle = '#ffc400';
  ctx.fillRect(0, canvas.height - 121, 1080, 9);
  ctx.fillStyle = ink;
  ctx.fillRect(0, canvas.height - 112, 1080, 112);
  ctx.fillStyle = '#fff';
  ctx.font = font(650, 30);
  ctx.fillText('bettersiquijor.org/updates', 70, canvas.height - 73);
  ctx.font = font(500, 25);
  ctx.textAlign = 'right';
  ctx.fillText(
    bisaya ? 'Susiha ang pinakabag-ong pahibalo' : 'Check for newer notices',
    1010,
    canvas.height - 70,
    495
  );
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      blob => (blob ? resolve(blob) : reject(new Error('PNG unavailable'))),
      'image/png'
    )
  );
}
