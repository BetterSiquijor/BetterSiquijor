import { format, resolveConfig } from 'prettier';

// Keep generated JSON consistent with the formatting of the source records.
const config = await resolveConfig('package.json');

export function generatedJson(value) {
  return format(JSON.stringify(value, null, 2), { ...config, parser: 'json' });
}
