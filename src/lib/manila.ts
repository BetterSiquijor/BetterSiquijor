// All portal dates are Philippine civil dates, independent of the device zone.
export function manilaDay(now: number) {
  return new Date(now + 8 * 3600000).toISOString().slice(0, 10);
}
export function isDay(date: string) {
  return (
    /^\d{4}-\d{2}-\d{2}$/.test(date) &&
    Number.isFinite(Date.parse(date)) &&
    new Date(date).toISOString().slice(0, 10) === date
  );
}
export function shiftDay(day: string, offset: number) {
  return new Date(Date.parse(day) + offset * 86400000)
    .toISOString()
    .slice(0, 10);
}
export function manilaMinutes(now: number) {
  const local = new Date(now + 8 * 3600000);
  return local.getUTCHours() * 60 + local.getUTCMinutes();
}
