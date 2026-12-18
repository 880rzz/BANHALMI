const fields = Object.freeze({
  venue: [250, true], agenda: [1500, true], mustCapture: [1000, false],
  noPhoto: [1000, false], deliverables: [1000, true], approverName: [120, true],
  approverRole: [120, true], poReference: [120, false],
});
const orderKeys = new Set([
  ...Object.keys(fields), 'requestId', 'date', 'time', 'estimatedHours', 'pressDeadline', 'embargo',
]);
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const opaque = /^[A-Za-z0-9_-]{43}$/;
const email = /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)+$/;
const format = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Vienna', year: 'numeric', month: '2-digit', day: '2-digit',
  hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
export function local(instant) {
  const values = Object.fromEntries(format.formatToParts(instant).map(x => [x.type, x.value]));
  return `${values.year}-${values.month}-${values.day}T${values.hour}:${values.minute}`;
}
export function normalizeEmail(value) {
  if (typeof value !== 'string') return null;
  const normalized = value.trim().toLowerCase();
  return normalized.length <= 254 && email.test(normalized) ? normalized : null;
}
export function exactObject(value, fields) {
  return value !== null && typeof value === 'object' && !Array.isArray(value) &&
    Object.keys(value).every(key => fields.has(key));
}
function instant(value) {
  if (typeof value !== 'string' || !/^20\d\d-\d\d-\d\dT(?:[01]\d|2[0-3]):[0-5]\d$/.test(value)) return null;
  const n = new Date(`${value}Z`);
  if (!Number.isFinite(n.valueOf()) || n.toISOString().slice(0,16) !== value) return null;
  // In Vienna a local time can map to zero or two instants at DST changes.
  const possible = [1,2].map(hours => new Date(+n - hours * 3600000)).filter(date => local(date) === value);
  return possible.length === 1 ? +possible[0] : null;
}
export function normalizeOrder(value) {
  if (!exactObject(value, orderKeys) || typeof value.requestId !== 'string' || !uuid.test(value.requestId)
    || typeof value.date !== 'string' || typeof value.time !== 'string'
    || !/^20\d\d-\d\d-\d\d$/.test(value.date) || !/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value.time)
    || !Number.isFinite(value.estimatedHours) || value.estimatedHours < .5 || value.estimatedHours > 24
    || value.estimatedHours * 2 % 1 !== 0) return null;
  const starts = instant(`${value.date}T${value.time}`);
  if (starts === null) return null;
  const out = { requestId: value.requestId.toLowerCase(), date: value.date, time: value.time,
    estimatedHours: value.estimatedHours };
  for (const [key,[max, required]] of Object.entries(fields)) {
    if (value[key] === undefined && !required) continue;
    if (typeof value[key] !== 'string' || value[key].length > max ||
      /[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(value[key])) return null;
    const trimmed = value[key].trim();
    if (!trimmed && required) return null;
    if (trimmed) out[key] = trimmed;
  }
  for (const key of ['pressDeadline','embargo']) {
    if (value[key] === '' || value[key] === undefined) continue;
    const stamp = instant(value[key]);
    if (stamp === null || (key === 'pressDeadline' && stamp < starts)) return null;
    out[key] = value[key];
  }
  return out;
}
export function hasLeadTime(date, now, days = 14) {
  const minimum = new Date(`${local(now).slice(0,10)}T00:00:00.000Z`);
  minimum.setUTCDate(minimum.getUTCDate() + days);
  return date >= minimum.toISOString().slice(0,10);
}
