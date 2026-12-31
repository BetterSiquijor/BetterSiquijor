import { readFileSync, writeFileSync } from 'node:fs';
import { formatScheduleTime, formatTime } from '../../src/lib/formatTime.ts';
const read = path => JSON.parse(readFileSync(path, 'utf8'));

export function communityMirrors() {
  const pages = read('src/data/community.json');
  const {
    power,
    ferries,
    listings,
    comparison,
    rollingCargo,
    ferryAdvisories,
  } = read('data/records/community.json');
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
      for (const row of ferries) {
        const distinctVessels = row.sailings
          ? new Set(row.sailings.map(s => s.vessel).filter(Boolean)).size > 1
          : false;
        const timesLabel = row.sailings
          ? row.sailings
              .map(
                s =>
                  formatTime(s.time) +
                  ' (ETA ' +
                  formatTime(s.eta) +
                  (distinctVessels && s.vessel ? ' · ' + s.vessel : '') +
                  ')'
              )
              .join(', ')
          : row.times.map(formatTime).join(', ');
        add(row, [
          row.from + ' → ' + row.to + (row.via ? ' (via ' + row.via + ')' : ''),
          row.vessel ? row.operator + ' (' + row.vessel + ')' : row.operator,
          [row.phone, row.altPhone].filter(Boolean).join(' / '),
          timesLabel,
          row.eta &&
            'ETA ' +
              formatTime(row.eta) +
              (row.etaNextDay ? ' (next day)' : ''),
          row.fares &&
            Object.entries(row.fares)
              .map(([name, price]) => name + ' ₱' + price)
              .join(', '),
          row.operatorTimes &&
            'Operator schedule ' + row.operatorTimes.map(formatTime).join(', '),
          row.ppaTimes &&
            'Undated PPA listing ' + row.ppaTimes.map(formatTime).join(', '),
          row.dates.length
            ? (row.mode === 'port-board-special'
                ? 'Special holiday schedule '
                : '') + row.dates.join(', ')
            : row.days
                .map(
                  day => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][day]
                )
                .join(', ') || 'Daily',
        ]);
      }
      for (const tariff of rollingCargo || []) {
        add(tariff, [
          tariff.vessel + ' Rolling Cargo & Passage Promo',
          tariff.operator,
          [tariff.phone, tariff.ppaPhone].filter(Boolean).join(' / '),
          'As of ' + tariff.asOf,
          'Minimum ₱' + tariff.minimum,
          tariff.docStampIncluded && 'All rates with Doc. Stamp',
        ]);
        if (tariff.passagePromo) {
          for (const pr of tariff.passagePromo.routes) {
            lines.push(
              [
                'Passage promo (eff. ' +
                  tariff.passagePromo.effectiveDate +
                  ')',
                pr.route,
                'Standard Class ₱' + pr.standard,
                'Tourist Class ₱' + pr.tourist,
              ].join(' · ')
            );
          }
        }
        for (const r of tariff.rows) {
          const larTagbLabel = r.larTagbAlt
            ? '₱' + r.larTagbAlt + ' / ₱' + r.larTagb
            : '₱' + r.larTagb;
          lines.push(
            [
              'Rolling cargo',
              r.vehicle,
              'LAR/PLAR ₱' + r.larPlar,
              'LAR/TAGB ' + larTagbLabel,
              'LAR/CEBU ₱' + r.larCebu,
            ].join(' · ')
          );
        }
      }
      for (const adv of ferryAdvisories || []) {
        const times = adv.times?.length
          ? adv.times
          : adv.time
            ? [adv.time]
            : [];
        add(adv, [
          adv.advisoryNumber,
          adv.issuer,
          adv.operator + ' (' + adv.vessel + ')',
          adv.route,
          adv.dates.join(', '),
          times.length && times.map(formatTime).join(', '),
          adv.en,
          adv.ceb,
        ]);
      }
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
