// Hidden edge cases (run when the candidate finishes, on top of visible_tests.js)
const { nextRun } = require("./schedule");
const { createScheduler } = require("./scheduler");

const at = iso => Date.parse(iso);
const iso = t => new Date(t).toISOString().replace(".000Z", "Z");
const rem = (time, timeZone) => ({ id: "r", time, timeZone });
const next = (time, zone, after) => iso(nextRun(rem(time, zone), at(after)));
// Adds a reminder, then ticks exactly when it is due, `n` times. Returns when each one was sent.
const runDays = (time, zone, start, n) => {
  const sent = [];
  const s = createScheduler((id, when) => sent.push(iso(when)));
  s.add(rem(time, zone), at(start));
  for (let i = 0; i < n; i++) s.tick(s.nextAt("r"));
  return sent;
};

test("stays at 9:00 in New York when the clocks go back (#8812)", () => {
  eq(runDays("09:00", "America/New_York", "2026-10-31T00:00:00Z", 3),
    ["2026-10-31T13:00:00Z", "2026-11-01T14:00:00Z", "2026-11-02T14:00:00Z"]);
});

test("stays at 9:00 in New York when the clocks jump forward", () => {
  eq(runDays("09:00", "America/New_York", "2027-03-13T00:00:00Z", 3),
    ["2027-03-13T14:00:00Z", "2027-03-14T13:00:00Z", "2027-03-15T13:00:00Z"]);
});

test("London changes on a different weekend from New York (#8815)", () => {
  eq(runDays("09:00", "Europe/London", "2026-10-24T00:00:00Z", 3),
    ["2026-10-24T08:00:00Z", "2026-10-25T09:00:00Z", "2026-10-26T09:00:00Z"]);
});

test("the southern hemisphere changes the other way", () => {
  eq(runDays("09:00", "Australia/Sydney", "2026-10-02T12:00:00Z", 3),
    ["2026-10-02T23:00:00Z", "2026-10-03T22:00:00Z", "2026-10-04T22:00:00Z"]);
});

test("an evening signup west of UTC gets its reminder the same evening (#8831)", () => {
  eq(next("20:00", "America/Los_Angeles", "2026-11-04T01:30:00Z"), "2026-11-04T04:00:00Z");
});

test("east of UTC, a time already passed today is not scheduled in the past", () => {
  // 08:00 on Nov 5 in Tokyo, reminder at 07:00
  eq(next("07:00", "Asia/Tokyo", "2026-11-04T23:00:00Z"), "2026-11-05T22:00:00Z");
});

test("a time just after the jump forward is on the new offset", () => {
  eq(next("03:30", "America/New_York", "2027-03-14T00:00:00Z"), "2027-03-14T07:30:00Z");
});

test("a time that does not exist fires an hour later that day, then returns to normal", () => {
  eq(runDays("02:30", "America/New_York", "2027-03-13T00:00:00Z", 3),
    ["2027-03-13T07:30:00Z", "2027-03-14T07:30:00Z", "2027-03-15T06:30:00Z"]);
});

test("a time that happens twice fires only once, at the earlier one", () => {
  eq(runDays("01:30", "America/New_York", "2026-10-31T00:00:00Z", 3),
    ["2026-10-31T05:30:00Z", "2026-11-01T05:30:00Z", "2026-11-02T06:30:00Z"]);
});

test("between the two 1:30s, the next run is tomorrow", () => {
  eq(next("01:30", "America/New_York", "2026-11-01T06:00:00Z"), "2026-11-02T06:30:00Z");
});

test("after a three day outage a user gets one reminder, not a backlog", () => {
  let count = 0;
  const s = createScheduler(() => count++);
  s.add(rem("09:00", "America/New_York"), at("2026-07-10T11:00:00Z"));
  const back = at("2026-07-13T15:00:00Z");
  for (let m = 0; m < 5; m++) s.tick(back + m * 60000);
  eq(count, 1);
  eq(iso(s.nextAt("r")), "2026-07-14T13:00:00Z");
});
