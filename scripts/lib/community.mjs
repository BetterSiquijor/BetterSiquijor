import { readFileSync, writeFileSync } from 'node:fs';
import { formatScheduleTime, formatTime } from '../../src/lib/formatTime.ts';
const read = path => JSON.parse(readFileSync(path, 'utf8'));

export function communityMirrors() {
  const pages = read('src/data/community.json');
  const { power, ferries, listings, comparison } = read(
    'data/records/community.json'
  );
  const { sources } = read('data/sources/community-sources.json');
  const { municipalities } = read('data/records/census.json');
  const mirrors = new Map();
  for (const [slug, page] of Object.entries(pages)) {
    const lines = [
      '# ' + page.title,
      page.description,
      page.cebTitle + ' · ' + page.cebDescription,
    ];
    const ids = new Set();
    const add = (item, parts) => {
      item.sourceIds.forEach(id => ids.add(id));
      lines.push(
        parts.filter(Boolean).join(' · ') +
          ' (' +
          item.sourceIds.join(', ') +
          ')'
      );
    };
    if (slug === 'brownouts') {
      add(power, ['PROSIELCO', ...power.phones, 'PHP/kWh', ...power.classes]);
      for (const m of power.months) {
        lines.push([m.month, ...m.rates].join(' · '));
        if (m.generationBreakdown) {
          const gb = m.generationBreakdown;
          lines.push(
            [
              m.month + ' generation charges',
              gb.category,
              gb.totalKwh + ' kWh',
              'PHP ' + gb.totalCostPhp,
              ...gb.rows.map(
                r =>
                  `${r.source} (${r.shareLabel}): ${r.kwhPurchased} kWh · PHP ${r.averageCostPerKwh}/kWh`
              ),
            ].join(' · ')
          );
        }
      }
      for (const item of power.notices)
        add(item, [
          item.date,
          item.start && formatScheduleTime(item.start),
          item.end && formatScheduleTime(item.end),
          ...item.towns,
          ...item.barangays,
          item.en,
          item.ceb,
        ]);
    } else if (slug === 'ferries') {
      lines.push(
        'Published departure references only. Confirm with the operator before travel.'
      );
      for (const row of ferries)
        add(row, [
          row.from + ' → ' + row.to,
          row.operator,
          row.phone,
          row.times.map(formatTime).join(', '),
          row.fares &&
            Object.entries(row.fares)
              .map(([name, price]) => name + ' ₱' + price)
              .join(', '),
          row.operatorTimes &&
            'Operator schedule ' + row.operatorTimes.map(formatTime).join(', '),
          row.dates.join(', ') ||
            row.days
              .map(
                day => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][day]
              )
              .join(', ') ||
            'Daily',
        ]);
    } else if (slug === 'compare') {
      for (const m of municipalities)
        add(comparison, [
          m.name,
          '2024 POPCEN ' + m.population,
          m.barangayCount + ' barangays',
          m.incomeClass,
        ]);
      for (const m of comparison.finances)
        add(comparison, [
          m.town,
          'FY ' + comparison.fiscalYear,
          'Local revenues ₱' + m.revenue,
          'Total current operating income ₱' + m.income,
          m.ratio,
          'Development fund ₱' + m.developmentFund,
          m.expenditures === null
            ? 'Expenditures unreported'
            : 'Fund expenditures ₱' + m.expenditures,
          m.disbursement,
        ]);
    } else {
      if (slug === 'local-fares')
        lines.push(
          'Historical tourist tariffs only. Confirm current fares locally.'
        );
      if (slug === 'tesda') ids.add('sq-tvi');
      for (const item of listings[slug]) {
        add(item, [
          item.title,
          item.tag,
          item.town,
          item.asOf,
          item.cycle,
          item.closed && 'Closed',
          item.deadline && 'Deadline ' + item.deadline,
          item.price && '₱' + item.price + ' per trip',
          item.abc && 'Bid ceiling ₱' + item.abc,
          item.reportedCost && 'Reported cost ₱' + item.reportedCost,
          item.en,
          item.ceb,
          item.phone,
          item.email,
          item.courses && item.coursePeriod + ' · ' + item.courses.join(', '),
        ]);
      }
    }
    lines.push('## Sources');
    for (const id of ids) {
      const src = sources.find(s => s.id === id);
      if (!src) throw new Error('Missing source ' + id);
      lines.push(
        id +
          ' · [' +
          src.title +
          '](' +
          src.url +
          ') · ' +
          src.publisher +
          ' · ' +
          (src.sourceDate || 'Undated') +
          ' · Reviewed ' +
          src.reviewedAt
      );
    }
    mirrors.set(
      'content/' + page.category + '/' + slug + '.md',
      lines.join('\n\n') + '\n'
    );
  }
  return mirrors;
}

export function writeCommunity() {
  for (const [file, body] of communityMirrors()) writeFileSync(file, body);
}
