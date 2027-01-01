import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { load } from 'js-yaml';
import { communityMirrors } from './lib/community.mjs';
import { formatScheduleTime, formatTime } from '../src/lib/formatTime.ts';

assert.equal(formatTime('00:00'), '12:00 AM');
assert.equal(formatTime('06:05'), '6:05 AM');
assert.equal(formatTime('12:00'), '12:00 PM');
assert.equal(formatTime('23:59'), '11:59 PM');
assert.equal(
  formatScheduleTime('2026-12-13T19:00:00+08:00'),
  '2026-12-13 · 7:00 PM'
);
const read = path => JSON.parse(readFileSync(path, 'utf8'));
const { power, ferries, listings, comparison, rollingCargo, ferryAdvisories } =
  read('data/records/community.json');
const { municipalities } = read('data/records/census.json');
const towns = new Map(municipalities.map(m => [m.name, m]));
const { sources } = read('data/sources/community-sources.json');
const catalogue = read('public/data/source-catalogue.json');
const pages = read('src/data/community.json');
const validDate = d =>
  /^\d{4}-\d\d-\d\d$/.test(d) && new Date(d).toISOString().slice(0, 10) === d;
const unique = items => assert.equal(items.length, new Set(items).size);
const mirrors = communityMirrors();
for (const [file, body] of mirrors)
  assert.equal(readFileSync(file, 'utf8'), body, file);
for (const [slug, page] of Object.entries(pages)) {
  const index = load(
    readFileSync('content/' + page.category + '/index.yaml', 'utf8')
  );
  assert.equal(index.pages.find(p => p.slug === slug)?.name, page.title);
  assert(page.cebTitle && page.cebDescription);
}
for (const source of sources) {
  assert(
    validDate(source.reviewedAt) && source.coverage && 'sourceDate' in source
  );
  assert(mirrors.has('content' + source.localPage + '.md'));
  assert(
    catalogue.sources.some(
      s =>
        s.url === new URL(source.url).href &&
        s.localPages.includes(source.localPage)
    )
  );
}
for (const [key, rows] of Object.entries(listings)) {
  assert(rows.length && pages[key]);
  unique(rows.map(r => r.id));
  for (const r of rows) {
    assert(r.title && r.en && r.ceb && r.sourceIds.length);
    if (r.town) assert(towns.has(r.town));
    if (r.eventStart || r.eventEnd) {
      assert(key === 'events' && validDate(r.eventStart));
      assert(
        !r.eventEnd || (validDate(r.eventEnd) && r.eventEnd >= r.eventStart)
      );
    }
    if (r.examDate) assert(key === 'scholarships' && validDate(r.examDate));
    if (key === 'barangay-officials')
      assert(
        r.asOf &&
          towns
            .get(r.town)
            .barangays.some(b => b.psgc === r.psgc && r.en.startsWith(b.name))
      );
    if (key === 'events')
      assert(
        r.months.length &&
          r.months.every(m => Number.isInteger(m) && m >= 1 && m <= 12)
      );
    if (key === 'local-fares')
      assert(r.price > 0 && r.sourceIds.includes('sq-archive'));
    if (key === 'scholarships')
      assert(
        r.cycle &&
          (r.closed ||
            validDate(r.deadline) ||
            (r.deadline === null && validDate(r.asOf)))
      );
    if (r.courses) assert(validDate(r.coursePeriod + '-01'));
    if (key === 'infrastructure') {
      assert(validDate(r.asOf));
      assert(!(r.abc && r.reportedCost));
      if (r.abc) assert(r.tag.startsWith('Bid '));
    }
  }
}
assert.deepEqual(
  comparison.finances.map(f => f.town).sort(),
  [...towns.keys()].sort()
);
for (const row of comparison.finances)
  assert.equal(((100 * row.revenue) / row.income).toFixed(2) + '%', row.ratio);
for (const row of comparison.finances) {
  if (row.expenditures !== null)
    assert.equal(
      ((100 * row.expenditures) / row.developmentFund).toFixed(2) + '%',
      row.disbursement
    );
}
assert.equal(
  comparison.finances.find(f => f.town === 'Lazi').expenditures,
  null
);
unique(power.months.map(m => m.month));
assert.equal(power.classes.length, 6);
for (const row of power.months) {
  assert(validDate(row.month + '-01'));
  assert.equal(row.rates.length, power.classes.length);
  assert(row.rates.every(rate => /^\d+\.\d{3,4}$/.test(rate)));
  for (const url of [row.poster, row.generationSheet])
    assert(url.startsWith('https://i0.wp.com/prosielco.com/'));
}
for (const n of power.notices) {
  assert(n.towns.every(t => towns.has(t)) && validDate(n.date));
  assert(
    (n.start === null && n.end === null) ||
      ([n.start, n.end].every(
        d => d.endsWith('+08:00') && Number.isFinite(Date.parse(d))
      ) &&
        n.start < n.end)
  );
}
for (const trip of ferries) {
  assert(
    trip.sourceIds.length &&
      trip.from !== trip.to &&
      trip.operator &&
      trip.times.length
  );
  assert(
    [
      ...trip.times,
      ...(trip.operatorTimes || []),
      ...(trip.ppaTimes || []),
    ].every(time => /^([01]\d|2[0-3]):[0-5]\d$/.test(time))
  );
  if (trip.eta) assert(/^([01]\d|2[0-3]):[0-5]\d$/.test(trip.eta));
  if (trip.sailings) {
    assert.equal(trip.sailings.length, trip.times.length);
    for (const [idx, sailing] of trip.sailings.entries()) {
      assert.equal(sailing.time, trip.times[idx]);
      assert(/^([01]\d|2[0-3]):[0-5]\d$/.test(sailing.eta));
    }
  }
  assert(trip.days.every(day => Number.isInteger(day) && day >= 0 && day <= 6));
  assert(trip.dates.every(validDate));
  assert(!trip.dates.length || !trip.days.length);
  if (trip.sourceIds.includes('sq-lite')) assert(trip.dates.length);
  unique(trip.dates);
  unique(trip.times);
  if (trip.fares) {
    assert(
      trip.sourceIds.some(
        id => id.startsWith('sq-mon-') || id === 'sq-lite-larena-2026'
      )
    );
    assert(Object.values(trip.fares).every(n => n > 0));
  }
}
for (const tariff of rollingCargo || []) {
  assert(
    tariff.id &&
      tariff.operator &&
      tariff.vessel &&
      validDate(tariff.asOf) &&
      tariff.minimum > 0 &&
      tariff.sourceIds.length &&
      tariff.rows.length
  );
  if (tariff.passagePromo) {
    assert(validDate(tariff.passagePromo.effectiveDate));
    for (const pr of tariff.passagePromo.routes) {
      assert(pr.route && pr.standard > 0 && pr.tourist > 0);
    }
  }
  for (const row of tariff.rows) {
    assert(
      row.vehicle && row.larPlar > 0 && row.larTagb > 0 && row.larCebu > 0
    );
    if (row.larTagbAlt !== undefined) assert(row.larTagbAlt > 0);
  }
}
if (ferryAdvisories) {
  unique(ferryAdvisories.map(a => a.id));
  for (const adv of ferryAdvisories) {
    assert(
      adv.id &&
        adv.advisoryNumber &&
        adv.issuedAt.endsWith('+08:00') &&
        Number.isFinite(Date.parse(adv.issuedAt)) &&
        adv.dates.length &&
        adv.dates.every(validDate) &&
        adv.ports?.length &&
        adv.issuer &&
        adv.operator &&
        adv.vessel &&
        adv.route &&
        adv.en &&
        adv.ceb &&
        adv.sourceIds.length
    );
    if (adv.time) assert(/^([01]\d|2[0-3]):[0-5]\d$/.test(adv.time));
    if (adv.times) {
      assert(
        Array.isArray(adv.times) &&
          adv.times.every(t => /^([01]\d|2[0-3]):[0-5]\d$/.test(t))
      );
      unique(adv.times);
    }
    unique(adv.dates);
    for (const sid of adv.sourceIds) {
      assert(
        sources.some(s => s.id === sid),
        `Ferry advisory source exists: ${adv.id} → ${sid}`
      );
    }
  }
}
console.log(
  'Community records checked against sources, mirrors and category indexes.'
);
