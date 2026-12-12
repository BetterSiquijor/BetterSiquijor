/** Format a Philippine local HH:mm clock reading without changing time zones. */
export function formatTime(value: string) {
  const [hours, minutes] = value.split(':');
  const hour = Number(hours);
  return `${hour % 12 || 12}:${minutes} ${hour < 12 ? 'AM' : 'PM'}`;
}

/** Schedule timestamps include an explicit Philippine offset (+08:00). */
export function formatScheduleTime(timestamp: string) {
  return timestamp.slice(0, 10) + ' · ' + formatTime(timestamp.slice(11, 16));
}
