// Opt-in refresh only. Site builds use the checked-in Siquijor election extract.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Extracts Siquijor Province and municipal election winners (2001–2025) and
 * local/lone-district vote counts (2007–2025) from BetterGov.ph Dataset 25
 * (OpenHalalan, ODbL v1.0), plus Siquijor provincial political dynasty & HDI /
 * poverty indicators (1997–2013) from BetterGov.ph Dataset 3 (Ateneo Policy
 * Center / ASOG).
 *
 * Usage:
 *   npm run data:import:elections -- /path/to/cache-dir
 */

const WINNERS_URL =
  'https://github.com/RobertRLeung/OpenHalalan/releases/download/data-latest/NLE_Winners_2004-2025.csv';
const VOTES_URL =
  'https://github.com/RobertRLeung/OpenHalalan/releases/download/data-latest/NLE_Vote_Counts_2007-2025.csv.gz';
const DYNASTY_URL =
  'https://www.inclusivedemocracy.ph/_files/ugd/393b52_c5e0228bb5ab493e9c36b1e8daba705b.xlsx?dn=ASoG-POLITICAL-DYNASTIES-DATASET-V2016.xlsx';
const OUTPUT_FILE = 'data/records/elections.json';

const dirArg = process.argv[2];
assert(
  dirArg,
  'Provide cache directory containing ds25_winners.csv, ds25_votes.csv.gz, and ds3_dynasties.xlsx'
);

const winnersPath = join(dirArg, 'ds25_winners.csv');
const votesPath = join(dirArg, 'ds25_votes.csv.gz');
const dynastyPath = join(dirArg, 'ds3_dynasties.xlsx');
assert(existsSync(winnersPath), `Missing ${winnersPath}`);
assert(existsSync(votesPath), `Missing ${votesPath}`);
assert(existsSync(dynastyPath), `Missing ${dynastyPath}`);

const winnersSha = createHash('sha256')
  .update(readFileSync(winnersPath))
  .digest('hex');
const votesSha = createHash('sha256')
  .update(readFileSync(votesPath))
  .digest('hex');
const dynastySha = createHash('sha256')
  .update(readFileSync(dynastyPath))
  .digest('hex');

const pyData = JSON.parse(
  execFileSync(
    'python3',
    [
      '-c',
      `
import duckdb, openpyxl, json, sys

con = duckdb.connect()
winners_path, votes_path, dynasty_path = sys.argv[1], sys.argv[2], sys.argv[3]

def norm_muni(city):
    if not city: return None
    m = {
        'ENRIQUE VILLANUEVA': 'Enrique Villanueva',
        'LARENA': 'Larena',
        'LAZI': 'Lazi',
        'MARIA': 'Maria',
        'SAN JUAN': 'San Juan',
        'SIQUIJOR': 'Siquijor',
    }
    return m.get(str(city).strip().upper(), str(city).strip().title())

w_rows = con.execute(f"""
  SELECT Year, Position, City, "Full Name", "Last Name", "First Name", "Middle Name", Party, Sex
  FROM read_csv_auto('{winners_path}', ignore_errors=true)
  WHERE UPPER(COALESCE(Province, '')) = 'SIQUIJOR'
  ORDER BY Year DESC, Position, City, "Last Name"
""").fetchall()

winners = []
for r in w_rows:
    winners.append({
        'year': int(r[0]),
        'position': str(r[1]).strip(),
        'municipality': norm_muni(r[2]),
        'fullName': str(r[3] or '').strip(),
        'lastName': str(r[4] or '').strip() or None,
        'firstName': str(r[5] or '').strip() or None,
        'party': str(r[7] or '').strip() or None,
        'sex': str(r[8] or '').strip() or None,
    })

v_rows = con.execute(f"""
  SELECT year, position, city, district, candidate_name, party, votes, percentage, rank
  FROM read_csv_auto('{votes_path}', ignore_errors=true)
  WHERE UPPER(COALESCE(province, '')) = 'SIQUIJOR'
    AND NOT COALESCE(is_national_race, false)
  ORDER BY year DESC, position, city, rank NULLS LAST, votes DESC NULLS LAST
""").fetchall()

local_votes = []
for r in v_rows:
    local_votes.append({
        'year': int(r[0]),
        'position': str(r[1]).strip(),
        'municipality': norm_muni(r[2]),
        'district': str(r[3]).strip() if r[3] is not None else None,
        'candidateName': str(r[4] or '').strip(),
        'party': str(r[5] or '').strip() or None,
        'votes': int(r[6]) if r[6] is not None else None,
        'percentage': round(float(r[7]), 2) if r[7] is not None else None,
        'rank': int(r[8]) if r[8] is not None else None,
    })

# National races top summary in Siquijor (President & Vice President only for compact context)
nat_rows = con.execute(f"""
  SELECT year, position, candidate_name, party, SUM(votes) AS total_votes
  FROM read_csv_auto('{votes_path}', ignore_errors=true)
  WHERE UPPER(COALESCE(province, '')) = 'SIQUIJOR'
    AND COALESCE(is_national_race, false)
    AND UPPER(position) IN ('PRESIDENT', 'VICE PRESIDENT', 'VICE-PRESIDENT')
    AND votes IS NOT NULL
  GROUP BY 1, 2, 3, 4
  ORDER BY 1 DESC, 2, 5 DESC
""").fetchall()

national_top = []
by_yr_pos = {}
for yr, pos, cand, party, v in nat_rows:
    key = (int(yr), str(pos).strip().replace('VICE-PRESIDENT', 'VICE PRESIDENT'))
    by_yr_pos.setdefault(key, []).append({'candidateName': str(cand).strip(), 'party': str(party or '').strip() or None, 'votes': int(v)})
for (yr, pos), cands in sorted(by_yr_pos.items(), reverse=True):
    tot = sum(c['votes'] for c in cands)
    for idx, c in enumerate(cands[:5], 1):
        national_top.append({
            'year': yr,
            'position': pos,
            'rank': idx,
            'candidateName': c['candidateName'],
            'party': c['party'],
            'votes': c['votes'],
            'sharePct': round(100.0 * c['votes'] / tot, 2) if tot > 0 else None,
        })

# Dataset 3: APC Political Dynasties provincial stats + HDI/Poverty
wb = openpyxl.load_workbook(dynasty_path, read_only=True, data_only=True)
def extract_prov_row(sheet_name):
    ws = wb[sheet_name]
    rows = ws.iter_rows(values_only=True)
    headers = [str(c).strip() if c is not None else '' for c in next(rows)]
    for row in rows:
        if row and row[0] and str(row[0]).strip().upper() == 'SIQUIJOR':
            d = {}
            for h, val in zip(headers, row):
                if h and val is not None:
                    d[h] = round(float(val), 4) if isinstance(val, float) else val
            return d
    return {}

dynasty_stats = extract_prov_row('DYNASTY STATS')
hdi_poverty = extract_prov_row('POVERTY AND HDI STATS')

print(json.dumps({
    'winners': winners,
    'localVotes': local_votes,
    'nationalTop': national_top,
    'dynastyStats': dynasty_stats,
    'hdiPoverty': hdi_poverty,
}))
`,
      winnersPath,
      votesPath,
      dynastyPath,
    ],
    { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
  )
);

assert(
  pyData.winners.length >= 600,
  'Expected >=600 Siquijor election winners'
);
assert(
  pyData.localVotes.length >= 1200,
  'Expected >=1200 local candidate vote rows'
);

const winnerYears = [...new Set(pyData.winners.map(w => w.year))].sort(
  (a, b) => a - b
);
const voteYears = [...new Set(pyData.localVotes.map(v => v.year))].sort(
  (a, b) => a - b
);

// Build clean dynasty time series (2004, 2007, 2010, 2013) & HDI series (1997-2009)
const ds = pyData.dynastyStats || {};
const dynastySeries = [
  {
    year: 2004,
    fatDynastyShare: ds.DYNSHARE2004 ?? null,
    herfindahl: ds.DYNHERF2004 ?? null,
    largestClanShare: ds.DYNLAR2004 ?? null,
  },
  {
    year: 2007,
    fatDynastyShare: ds.DYNSHARE2007 ?? null,
    herfindahl: ds.DYNHERF2007 ?? null,
    largestClanShare: ds.DYNLAR2007 ?? null,
  },
  {
    year: 2010,
    fatDynastyShare: ds['DYNSHARE2010 updated'] ?? ds.DYNSHARE2010 ?? null,
    herfindahl: ds.DYNHERF2010 ?? null,
    largestClanShare: ds.DYNLAR2010 ?? null,
  },
  {
    year: 2013,
    fatDynastyShare: ds.DYNSHARE2013_updated ?? ds.DYNSHARE2013 ?? null,
    herfindahl: ds.DYNHERF2013 ?? null,
    largestClanShare: ds.DYNLAR2013 ?? null,
  },
].filter(x => x.fatDynastyShare !== null);

const hp = pyData.hdiPoverty || {};
const hdiSeries = [1997, 2000, 2003, 2006, 2009]
  .map(yr => ({ year: yr, hdi: hp[`HDI${yr}`] ?? null }))
  .filter(x => x.hdi !== null);
const povertySeries = [2006, 2009, 2012]
  .map(yr => ({
    year: yr,
    povertyThresholdPhp: hp[`POVTHRESH${yr}`] ?? null,
    familyPovertyIncidencePct: hp[`FAMPOVINC${yr}`] ?? null,
  }))
  .filter(
    x => x.povertyThresholdPhp !== null || x.familyPovertyIncidencePct !== null
  );

const out = {
  metadata: {
    bettergovDatasetIds: [25, 3, 6],
    bettergovDatasetUrls: [
      'https://data.bettergov.ph/datasets/25',
      'https://data.bettergov.ph/datasets/3',
      'https://data.bettergov.ph/datasets/6',
    ],
    title:
      'Siquijor National & Local Election Results (2001–2025) & Political Dynasty Indicators',
    publisher:
      'OpenHalalan (Leung et al.) & Ateneo Policy Center (ASOG) via BetterGov.ph (Datasets 25 & 3)',
    license: 'ODbL v1.0 (OpenHalalan)',
    extractedAt: '2027-01-01',
    winnerCount: pyData.winners.length,
    winnerYears,
    localVoteRowCount: pyData.localVotes.length,
    voteYears,
    nationalSummaryCount: pyData.nationalTop.length,
    sources: {
      openHalalanWinners: { url: WINNERS_URL, sha256: winnersSha },
      openHalalanVotes: { url: VOTES_URL, sha256: votesSha },
      apcPoliticalDynasties: { url: DYNASTY_URL, sha256: dynastySha },
    },
    caveat:
      'Election winners (2001–2025) and candidate vote counts (2007–2025) come from OpenHalalan (Dataset 25), compiled from official COMELEC records. Note that OpenHalalan vote count tables are municipality-level for local races and province/municipality aggregated for provincial races; verify current sitting officeholders against BetterSiquijor’s dated Officials directory. Political dynasty share (fat dynasty proportion of local elective offices) and historical HDI/poverty indicators (1997–2013) come from the Ateneo Policy Center V2016 dataset (Dataset 3; also mirrored in Dataset 6).',
  },
  winners: pyData.winners,
  localVotes: pyData.localVotes,
  nationalPresidentialTop: pyData.nationalTop,
  apcContext: {
    dynastySeries,
    hdiSeries,
    povertySeries,
  },
};

mkdirSync('data/records', { recursive: true });
writeFileSync(OUTPUT_FILE, JSON.stringify(out, null, 2) + '\n');
console.log(
  `Imported OpenHalalan Dataset 25 + APC Dataset 3: ${pyData.winners.length} winners (${winnerYears[0]}–${winnerYears.at(-1)}), ${pyData.localVotes.length} local vote rows (${voteYears[0]}–${voteYears.at(-1)}), ${pyData.nationalTop.length} national top rows.`
);
