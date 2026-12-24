// Opt-in refresh only. Site builds use the checked-in Siquijor extract.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { parquetReadObjects } from 'hyparquet';
import {
  reportingAgency,
  source,
  review,
  validateSalaries,
} from './lib/salaries.mjs';

async function readTable(table, agencyColumn) {
  const resource = source.resources[table];
  let file;
  if (process.argv[2]) {
    const bytes = await readFile(join(process.argv[2], table + '.parquet'));
    file = bytes.buffer.slice(
      bytes.byteOffset,
      bytes.byteOffset + bytes.length
    );
  } else {
    const response = await fetch(resource.url);
    if (!response.ok) throw new Error(`${table}: HTTP ${response.status}`);
    file = await response.arrayBuffer();
  }
  assert.equal(
    createHash('sha256').update(new Uint8Array(file)).digest('hex'),
    resource.sha256,
    `${table} changed. Review the new BetterGov release before importing.`
  );
  const rows = (await parquetReadObjects({ file })).filter(r =>
    /siquijor/i.test(r[agencyColumn])
  );
  assert.equal(rows.length, resource.localRows);
  return rows;
}

function pesos(value) {
  if (value === null) return null;
  assert.equal(Number(value.toFixed(2)), value, 'Unexpected peso precision');
  return value.toFixed(2);
}

const roles = await readTable('details_position_breakdown', 'agency_name');
const byOfficial = Map.groupBy(roles, r => {
  const agency = reportingAgency(Number(r.year), r.agency_name);
  return [r.year, agency, r.name].join('|');
});

const rows = await readTable('salaries_by_agency', 'agency');
const records = rows.map(r => {
  const year = Number(r.year);
  const detailName =
    year === 2013 && r.agency === 'Siquijor State College'
      ? (review.college2013PartIIToVI[r.name] ?? r.name)
      : r.name;
  const key = [year, r.agency, detailName].join('|');
  const positions = byOfficial.get(key);
  assert(positions, `Missing or already used Part VI details for ${key}`);
  byOfficial.delete(key);
  return {
    year,
    agency: r.agency,
    name: r.name,
    position: r.position,
    amountPhp: pesos(r.amount),
    sourcePage: Number(r.source_page),
    breakdown: positions.map(p => ({
      sourcePage: Number(p.source_page),
      name: p.name,
      agency: p.agency_name,
      position: p.position,
      monthsServed: p.months_served,
      basicSalary: pesos(p.basic_salary),
      peraAdcomHonorarium: pesos(p.pera_adcom_honorarium),
      allowances: pesos(p.allowances),
      bonusIncentivesBenefits: pesos(p.bonus_incentives_benefits),
      others: pesos(p.others),
      priorYearsAdjustment: pesos(p.prior_years_adjustment),
      discretionaryEme: pesos(p.discretionary_eme),
      totalPhp: pesos(p.total_amount),
    })),
  };
});
assert.equal(byOfficial.size, 0, 'Unmatched Part VI positions');
records.sort(
  (a, b) => b.year - a.year || Number(b.amountPhp) - Number(a.amountPhp)
);
const data = {
  sourceId: source.id,
  sourceUrl: source.url,
  sourceDate: source.sourceDate,
  period: source.recordPeriod,
  currency: 'PHP',
  coverage: source.coverage,
  note: 'Part II amounts are gross of tax. Nested Part VI position details explain those amounts. Null means unreported. Pages refer to the corresponding calendar year’s COA ROSA report.',
  records,
};
validateSalaries(data);
await writeFile(
  'data/records/salaries.json',
  JSON.stringify(data, null, 2) + '\n'
);
console.log(
  `Imported ${records.length} Siquijor records and ${roles.length} position details.`
);
