const { nextRun } = require("./schedule");

// Holds every reminder and when it is next due. The server calls tick() once a minute.
function createScheduler(send) {
  const reminders = new Map();
  return {
    add(reminder, now) {
      reminders.set(reminder.id, { ...reminder, nextAt: nextRun(reminder, now) });
    },
    nextAt(id) {
      return reminders.get(id)?.nextAt;
    },
    tick(now) {
      for (const r of reminders.values()) {
        if (r.nextAt > now) continue;
        send(r.id, r.nextAt);
        r.nextAt = nextRun(r, now);
      }
    },
  };
}

module.exports = { createScheduler };
