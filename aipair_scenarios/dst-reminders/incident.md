# INC-2291: reminders arriving at the wrong time

**Severity:** SEV-3 · **Opened:** Wed Nov 4, 2026 · **Owner:** you (notifications)

## Summary

Two kinds of complaint since the weekend. (1) Users in the US say their daily reminder now arrives an hour early. (2) Some people who signed up this week did not get their first reminder when they expected it.

## Support tickets

> **#8812** (New York): "I set my medication reminder to 9:00. It's been fine for months. Since Sunday it comes at 8:00."

> **#8815** (London): "Started coming at 8am last week instead of 9. Is that on purpose?"

> **#8820** (Tokyo): no complaint. Replied to our survey: "reminders work great".

> **#8831** (Los Angeles): "Signed up Tuesday at 5:30pm and set a reminder for 8pm. Nothing arrived that night. The first one came Wednesday."

## Scheduler log

All log times are UTC. New York is UTC-4 in summer and UTC-5 from Sunday Nov 1.

```
2026-10-30T13:00:00Z  send  r-8812  (America/New_York, 09:00)
2026-10-31T13:00:00Z  send  r-8812  (America/New_York, 09:00)
2026-11-01T13:00:00Z  send  r-8812  (America/New_York, 09:00)
2026-11-02T13:00:00Z  send  r-8812  (America/New_York, 09:00)

2026-11-04T01:30:00Z  add   r-8831  (America/Los_Angeles, 20:00)  first run: 2026-11-05T04:00:00Z
```

## What we know

- CI is green.
- The server runs in UTC.
- No deploy since Oct 19.
- Restarting the scheduler did not change anything for existing users.

## Suggestions in the incident channel (unverified)

> **sam-ops:** easy, just add an hour to everyone in the US until spring.

> **lee-backend:** we should have saved each user's UTC offset when they signed up.

> **kim-dev:** can we set the server's TZ to America/New_York and use normal Date math?

## Your task

Find out why reminders moved by an hour and why #8831 waited a day, and fix both. Think about which other days and places would break.
