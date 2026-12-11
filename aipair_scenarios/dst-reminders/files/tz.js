// Time zone helpers built on Intl. This file works.
// An "instant" is milliseconds since the Unix epoch. A date is "YYYY-MM-DD", a time is "HH:MM".
const formats = new Map();
const MINUTE_MS = 60 * 1000;

// What the clock and calendar in `timeZone` read at this instant.
function localParts(instant, timeZone) {
  let f = formats.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone, hourCycle: "h23",
      year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    });
    formats.set(timeZone, f);
  }
  const p = Object.fromEntries(f.formatToParts(instant).map(x => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

// The instant at which a clock set to UTC would read this date and time.
function utcInstant(date, time) {
  return Date.parse(`${date}T${time}:00Z`);
}

// How far `timeZone` is ahead of UTC at this instant, in milliseconds (New York in winter: -5 hours).
function offsetAt(instant, timeZone) {
  const { date, time } = localParts(instant, timeZone);
  return utcInstant(date, time) - Math.floor(instant / MINUTE_MS) * MINUTE_MS;
}

// The calendar date n days after `date` (n may be negative).
function addDays(date, n) {
  const d = new Date(utcInstant(date, "00:00"));
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

module.exports = { localParts, utcInstant, offsetAt, addDays };
