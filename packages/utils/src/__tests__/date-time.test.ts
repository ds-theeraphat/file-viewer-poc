// Run: pnpm --filter @workspace/utils test
import assert from "node:assert/strict";

import { formatDateTimeParts, instantOf, wallClock } from "@workspace/utils/date-time";

const at = (year: number, month: number, day: number, hour: number, minute: number) => ({ year, month, day, hour, minute, second: 0 });

// A zone without DST: Bangkok is UTC+7.
assert.equal(instantOf(at(2026, 12, 1, 9, 30), "Asia/Bangkok").toISOString(), "2026-12-01T02:30:00.000Z");
assert.deepEqual(wallClock(new Date("2026-12-01T02:30:00Z"), "Asia/Bangkok"), at(2026, 12, 1, 9, 30));
assert.equal(instantOf(at(2026, 12, 1, 9, 30), "UTC").toISOString(), "2026-12-01T09:30:00.000Z");

// A zone with DST: New York is UTC-5 in winter and UTC-4 in summer.
assert.equal(instantOf(at(2026, 1, 15, 9, 30), "America/New_York").toISOString(), "2026-01-15T14:30:00.000Z");
assert.equal(instantOf(at(2026, 7, 15, 9, 30), "America/New_York").toISOString(), "2026-07-15T13:30:00.000Z");

// A day change: 23:30 in Bangkok is 16:30 UTC the same day; 01:00 Bangkok is the previous UTC day.
assert.equal(instantOf(at(2026, 12, 1, 1, 0), "Asia/Bangkok").toISOString(), "2026-11-30T18:00:00.000Z");

// The hour a clock skips (2026-03-08 02:30 New York) and the hour it repeats (2026-11-01 01:30): a neighbour, never invalid.
const skipped = instantOf(at(2026, 3, 8, 2, 30), "America/New_York").toISOString();
assert.ok(["2026-03-08T06:30:00.000Z", "2026-03-08T07:30:00.000Z"].includes(skipped), skipped);
const repeated = instantOf(at(2026, 11, 1, 1, 30), "America/New_York").toISOString();
assert.ok(["2026-11-01T05:30:00.000Z", "2026-11-01T06:30:00.000Z"].includes(repeated), repeated);

// Every ordinary time round-trips.
for (const zone of ["UTC", "Asia/Bangkok", "America/New_York", "Europe/Paris", "Pacific/Auckland"]) {
  for (const wall of [at(2026, 1, 1, 0, 0), at(2026, 6, 30, 23, 59), at(2026, 12, 31, 12, 15)]) {
    assert.deepEqual(wallClock(instantOf(wall, zone), zone), wall, `${zone} ${JSON.stringify(wall)}`);
  }
}

const bangkok = new Date("2026-12-01T02:30:45Z");
assert.deepEqual(formatDateTimeParts(bangkok, { timeZone: "Asia/Bangkok" }), { date: "01/12/2026", time: "09:30:45" });
assert.deepEqual(formatDateTimeParts(bangkok, { timeZone: "Asia/Bangkok", dateFormat: "YYYY-MM-DD", timeFormat: "hh:mm a" }), {
  date: "2026-12-01",
  time: "09:30 AM",
});
// 12-hour clock: afternoon and midnight.
assert.equal(formatDateTimeParts(new Date("2026-12-01T13:05:00Z"), { timeZone: "UTC", timeFormat: "hh:mm a" }).time, "01:05 PM");
assert.equal(formatDateTimeParts(new Date("2026-12-01T00:00:00Z"), { timeZone: "UTC", timeFormat: "HH:mm" }).time, "00:00");
assert.equal(formatDateTimeParts(new Date("2026-12-01T00:00:00Z"), { timeZone: "UTC", timeFormat: "hh:mm a" }).time, "12:00 AM");

console.log("date-time: ok");
