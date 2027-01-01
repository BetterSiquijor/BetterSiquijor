import { zstdDecompressSync } from 'node:zlib';
import { parquetReadObjects } from 'hyparquet';

export const parquetCompressors = {
  ZSTD: input => new Uint8Array(zstdDecompressSync(input)),
};

function normalizeValue(v) {
  if (typeof v === 'bigint') return Number(v);
  if (Array.isArray(v)) return v.map(normalizeValue);
  if (v && typeof v === 'object' && !(v instanceof Date)) {
    const out = {};
    for (const [k, val] of Object.entries(v)) out[k] = normalizeValue(val);
    return out;
  }
  return v;
}

export async function readParquetBuffer(buf, options = {}) {
  const file = buf.buffer.slice(
    buf.byteOffset,
    buf.byteOffset + buf.byteLength
  );
  const rows = await parquetReadObjects({
    file,
    compressors: parquetCompressors,
    ...options,
  });
  return rows.map(normalizeValue);
}
