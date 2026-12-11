// Read-only: the service's own tests. They all pass in CI. More cases run when you finish.
const { nextRun } = require("./schedule");
const { createScheduler } = require("./scheduler");

const at = iso => Date.parse(iso);
const iso = t => new Date(t).toISOString().replace(".000Z", "Z");
const ny = { id: "r1", time: "09:00", timeZone: "America/New_York" };

test("a reminder later today fires today", () => {
  // 07:00 in New York
  eq(iso(nextRun(ny, at("2026-07-10T11:00:00Z"))), "2026-07-10T13:00:00Z");
});

test("a reminder whose time has passed fires tomorrow", () => {
  // 10:00 in New York
  eq(iso(nextRun(ny, at("2026-07-10T14:00:00Z"))), "2026-07-11T13:00:00Z");
});

test("the next run is strictly after the given instant", () => {
  eq(iso(nextRun(ny, at("2026-07-10T13:00:00Z"))), "2026-07-11T13:00:00Z");
});

test("uses the reminder's own time zone", () => {
  const tokyo = { id: "r2", time: "18:30", timeZone: "Asia/Tokyo" };
  eq(iso(nextRun(tokyo, at("2026-07-10T01:00:00Z"))), "2026-07-10T09:30:00Z");
});

test("tick sends a due reminder once and schedules the next day", () => {
  const sent = [];
  const s = createScheduler((id, when) => sent.push([id, iso(when)]));
  s.add(ny, at("2026-07-10T11:00:00Z"));
  s.tick(at("2026-07-10T13:00:00Z"));
  s.tick(at("2026-07-10T13:01:00Z"));
  eq(sent, [["r1", "2026-07-10T13:00:00Z"]]);
  eq(iso(s.nextAt("r1")), "2026-07-11T13:00:00Z");
});

test("tick sends nothing before a reminder is due", () => {
  const sent = [];
  const s = createScheduler(id => sent.push(id));
  s.add(ny, at("2026-07-10T11:00:00Z"));
  s.tick(at("2026-07-10T12:59:00Z"));
  eq(sent, []);
});
