const { utcInstant, offsetAt } = require("./tz");

const DAY_MS = 24 * 60 * 60 * 1000;

// The instant when clocks in `timeZone` read this date and time.
function zonedToUtc(date, time, timeZone) {
  const guess = utcInstant(date, time);
  return guess - offsetAt(guess, timeZone);
}

// The first time after `after` that the reminder should fire.
function nextRun(reminder, after) {
  const today = new Date(after).toISOString().slice(0, 10);
  let at = zonedToUtc(today, reminder.time, reminder.timeZone);
  if (at <= after) at += DAY_MS;
  return at;
}

module.exports = { nextRun, zonedToUtc };
