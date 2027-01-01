// Opt-in local importer for BetterGov.ph Dataset 9 (BLGF LGU Fiscal Data XLSX).
// blgf.gov.ph blocks automated datacenter downloads (HTTP 403); download the
// official XLSX workbooks from https://data.bettergov.ph/datasets/9 in a browser
// and pass the folder path to extract verified Siquijor Province + 6 LGU rows.
//
// Usage:
//   npm run data:import:blgf -- /path/to/blgf-xlsx-dir

import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dirArg = process.argv[2];
assert(
  dirArg && existsSync(dirArg),
  'Provide a local directory containing downloaded BLGF XLSX files from https://data.bettergov.ph/datasets/9'
);

const xlsxFiles = readdirSync(dirArg)
  .filter(f => f.toLowerCase().endsWith('.xlsx'))
  .sort();
assert(xlsxFiles.length > 0, `No .xlsx files found in ${dirArg}`);

const workbooks = [];
for (const file of xlsxFiles) {
  const full = join(dirArg, file);
  const sha256 = createHash('sha256').update(readFileSync(full)).digest('hex');
  const rows = JSON.parse(
    execFileSync(
      'python3',
      [
        '-c',
        `
import openpyxl, json, sys
wb = openpyxl.load_workbook(sys.argv[1], read_only=True, data_only=True)
out = []
for sheet in wb.sheetnames:
    ws = wb[sheet]
    headers = []
    for idx, row in enumerate(ws.iter_rows(values_only=True), 1):
        vals = [str(v).strip() if v is not None else '' for v in row]
        if idx <= 10 and any('lgu' in v.lower() or 'province' in v.lower() or 'municipality' in v.lower() for v in vals):
            headers = vals
        if any('siquijor' in v.lower() for v in vals):
            out.append({'sheet': sheet, 'rowNumber': idx, 'headers': headers, 'values': [v if isinstance(v, (int, float)) else (str(v).strip() if v is not None else None) for v in row]})
print(json.dumps(out))
`,
        full,
      ],
      { encoding: 'utf8', maxBuffer: 32 * 1024 * 1024 }
    )
  );
  workbooks.push({ file, sha256, siquijorRowCount: rows.length, rows });
}

const outPath = 'data/records/blgf-fiscal-local.json';
writeFileSync(
  outPath,
  JSON.stringify(
    {
      metadata: {
        bettergovDatasetId: 9,
        bettergovDatasetUrl: 'https://data.bettergov.ph/datasets/9',
        extractedAt: new Date().toISOString().slice(0, 10),
        workbookCount: workbooks.length,
      },
      workbooks,
    },
    null,
    2
  ) + '\n'
);
console.log(
  `Extracted Siquijor rows from ${workbooks.length} local BLGF workbooks -> ${outPath}`
);
