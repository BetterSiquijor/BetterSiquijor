import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = file => JSON.parse(readFileSync(file, 'utf8'));
export const [source] = read('data/sources/salary-sources.json').sources;
export const review = read(`data/reviews/salaries-${source.reviewed}.json`);

// Preserve the Part VI labels in the extract. Only use aliases for the join.
export function reportingAgency(year, agency) {
  if (
    (year === 2010 && agency === 'Metro Siquijor WD - 12') ||
    ([2011, 2012].includes(year) && agency === 'Metro Siquijor')
  ) {
    return 'Metro Siquijor Water District';
  }
  return agency;
}

function centavos(pesos) {
  assert.match(pesos, /^-?\d+\.\d{2}$/);
  return Number(pesos.replace('.', ''));
}

export function validateSalaries(data) {
  const { records } = data;
  assert.equal(data.sourceId, source.id);
  assert.equal(data.sourceUrl, source.url);
  assert.equal(data.sourceDate, source.sourceDate);
  assert.equal(data.currency, 'PHP');
  assert.equal(data.period, source.recordPeriod);
  assert.equal(review.sourceId, source.id);
  assert.equal(records.length, source.resources.salaries_by_agency.localRows);
  const positions = records.flatMap(r => r.breakdown);
  assert.equal(
    positions.length,
    source.resources.details_position_breakdown.localRows
  );
  assert.equal(positions.filter(p => p.totalPhp === null).length, 4);
  assert.equal(
    new Set(records.map(r => [r.year, r.agency, r.name].join('|'))).size,
    records.length,
    'Each agency entry must occur once per report'
  );
  for (const group of review.agencyTotals) {
    const rows = records.filter(r => r.agency === group.agency);
    assert.equal(rows.length, group.rows);
    assert.equal(new Set(rows.map(r => r.year)).size, 17);
    assert.equal(
      rows.reduce((total, r) => total + centavos(r.amountPhp), 0),
      centavos(group.amountPhp),
      group.agency
    );
  }
  for (const r of records) {
    assert(Number.isInteger(r.year) && r.year >= 2009 && r.year <= 2025);
    assert(r.name && r.position && r.sourcePage > 0 && r.breakdown.length);
    const label = `${r.year} ${r.agency} ${r.name}`;
    let total = 0;
    for (const p of r.breakdown) {
      assert(p.sourcePage > 0 && p.position && p.agency, label);
      assert.equal(reportingAgency(r.year, p.agency), r.agency, label);
      if (p.name !== r.name) {
        assert(r.year === 2013 && r.agency === 'Siquijor State College');
        assert.equal(review.college2013PartIIToVI[r.name], p.name);
        assert.equal(p.position, r.position);
      }
      const components = [
        p.basicSalary,
        p.peraAdcomHonorarium,
        p.allowances,
        p.bonusIncentivesBenefits,
        p.others,
        p.priorYearsAdjustment,
        p.discretionaryEme,
      ].filter(value => value !== null);
      if (p.totalPhp === null) {
        assert.equal(components.length, 0, label);
        assert.equal(r.amountPhp, '0.00', label);
      } else {
        const amount = centavos(p.totalPhp);
        assert.equal(
          components.reduce((sum, v) => sum + centavos(v), 0),
          amount,
          label
        );
        total += amount;
      }
    }
    assert.equal(total, centavos(r.amountPhp), label);
  }
  assert.equal(records.filter(r => r.amountPhp === '0.00').length, 8);
}

export function salaryCsv(data) {
  const rows = data.records.map(r => [
    r.year,
    r.agency,
    r.name,
    r.position,
    r.amountPhp,
    r.sourcePage,
    data.sourceUrl,
  ]);
  const header = [
    'year',
    'agency',
    'name',
    'position',
    'gross_amount_php',
    'rosa_part_ii_page',
    'source_url',
  ];
  return (
    [header, ...rows]
      .map(row =>
        row.map(v => '"' + String(v).replaceAll('"', '""') + '"').join(',')
      )
      .join('\n') + '\n'
  );
}

export function validateLocalPay(pay, census) {
  const { sources } = read('data/sources/salary-sources.json');
  const sourceIds = new Set(sources.map(s => s.id));
  for (const id of [...pay.scheduleSourceIds, pay.spendingSourceId]) {
    assert(sourceIds.has(id), `Unknown local pay source ${id}`);
  }
  const reports = sources.find(s => s.id === pay.spendingSourceId).reports;
  const expected = [census.province, ...census.municipalities];
  assert.deepEqual(
    pay.governments.map(g => g.psgc).sort(),
    expected.map(g => g.psgc).sort()
  );
  for (const g of pay.governments) {
    const area = expected.find(a => a.psgc === g.psgc);
    assert.equal(g.name, area.name);
    assert.equal(g.slug, area.slug ?? 'province');
    assert.equal(
      g.level,
      area === census.province ? 'province' : 'municipality'
    );
    assert.equal(g.incomeClass, area.incomeClass);
    const schedules = pay.schedules.filter(
      s => s.incomeClass === g.incomeClass && s.level === g.level
    );
    assert.equal(schedules.length, 1, g.slug);
    const { positions, sourcePage, annex } = schedules[0];
    assert.equal(sourcePage, 8 + Number(annex.slice(2)));
    assert.deepEqual(
      positions.map(p => p.grade),
      g.level === 'province' ? [30, 28, 27] : [27, 25, 24]
    );
    for (const p of positions) {
      assert.equal(p.monthlyPhpByStep.length, 8);
      assert(
        p.monthlyPhpByStep.every(
          (v, i, steps) => Number.isInteger(v) && v > (steps[i - 1] ?? 0)
        )
      );
    }
    assert.deepEqual(
      g.personalServices.map(r => r.year),
      reports.map(r => r.year)
    );
    for (const r of g.personalServices) {
      assert(r.sourcePage > 0);
      if (g.slug === 'larena' && r.year === 2007)
        assert.equal(r.amountPhp, null);
      else assert(Number.isInteger(r.amountPhp) && r.amountPhp > 0);
      if (g.slug === 'enrique-villanueva' && r.year === 2005) {
        assert.equal(r.sourcePage, 319);
        assert.equal(r.amountPhp, 10619100);
      }
    }
  }
}
