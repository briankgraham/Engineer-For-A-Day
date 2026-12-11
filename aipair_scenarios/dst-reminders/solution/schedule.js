const { localParts, utcInstant, offsetAt, addDays } = require("./tz");

const DAY_MS = 24 * 60 * 60 * 1000;

// The instant when clocks in `timeZone` read this date and time. A time that happens twice
// gives the earlier instant; a time that is skipped is moved later by the size of the jump.
function zonedToUtc(date, time, timeZone) {
  const wall = utcInstant(date, time);
  // The offsets in force a day either side cover both sides of any clock change.
  const before = wall - offsetAt(wall - DAY_MS, timeZone);
  const after = wall - offsetAt(wall + DAY_MS, timeZone);
  const real = [before, after].filter(t => {
    const p = localParts(t, timeZone);
    return p.date === date && p.time === time;
  });
  return real.length ? Math.min(...real) : before;
}

// The first time after `after` that the reminder should fire.
function nextRun(reminder, after) {
  // Walk local calendar days. Start a day early: a skipped time near midnight lands on the next date.
  let date = addDays(localParts(after, reminder.timeZone).date, -1);
  for (;;) {
    const at = zonedToUtc(date, reminder.time, reminder.timeZone);
    if (at > after) return at;
    date = addDays(date, 1);
  }
}

module.exports = { nextRun, zonedToUtc };
