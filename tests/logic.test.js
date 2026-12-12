"use strict";

var assert = require("assert");
var Logic = require("../assets/logic.js");

var checks = 0;
function ok(cond, msg) {
  assert.ok(cond, msg);
  checks++;
}
function eq(a, b, msg) {
  assert.strictEqual(a, b, msg);
  checks++;
}

// rawDelay grows geometrically.
eq(Logic.rawDelay(100, 2, 1), 100, "rawDelay attempt 1");
eq(Logic.rawDelay(100, 2, 3), 400, "rawDelay attempt 3");
eq(Logic.rawDelay(100, 2, 4), 800, "rawDelay attempt 4");

// attemptDelay respects cap.
eq(Logic.attemptDelay(100, 2, 500, 4, 0, 0), 500, "cap applied");
eq(Logic.attemptDelay(100, 2, 500, 2, 0, 0), 200, "below cap");

// Jitter is deterministic for a given seed.
var j1 = Logic.attemptDelay(1000, 2, 100000, 3, 10, 42);
var j2 = Logic.attemptDelay(1000, 2, 100000, 3, 10, 42);
eq(j1, j2, "jitter deterministic");
ok(j1 >= 3600 && j1 <= 4400, "jitter within 10% of 4000");

// buildSchedule produces correct cumulative elapsed and gaps.
var rows = Logic.buildSchedule({
  base: 100, multiplier: 2, maxAttempts: 4, cap: 10000,
  jitterPct: 0, seed: 0, startTime: 1000000
});
eq(rows.length, 4, "row count");
eq(rows[0].delay, 100, "row0 delay");
eq(rows[1].delay, 200, "row1 delay");
eq(rows[2].delay, 400, "row2 delay");
eq(rows[3].delay, 800, "row3 delay");
eq(rows[0].elapsed, 100, "row0 elapsed");
eq(rows[1].elapsed, 300, "row1 elapsed");
eq(rows[2].elapsed, 700, "row2 elapsed");
eq(rows[3].elapsed, 1500, "row3 elapsed");
eq(rows[0].timestamp, 1000100, "row0 timestamp");
eq(rows[3].timestamp, 1001500, "row3 timestamp");
eq(rows[0].gap, 100, "row0 gap");
eq(rows[1].gap, 200, "row1 gap");
eq(rows[3].gap, 800, "row3 gap");

// exceedsDay.
ok(!Logic.exceedsDay(rows), "short schedule under a day");
var longRows = Logic.buildSchedule({
  base: 1000, multiplier: 10, maxAttempts: 10, cap: 1e12,
  jitterPct: 0, seed: 0, startTime: 0
});
ok(Logic.exceedsDay(longRows), "long schedule exceeds a day");

// duplicateTimestamps: zero delays produce duplicates.
var dupRows = Logic.buildSchedule({
  base: 0, multiplier: 2, maxAttempts: 3, cap: 1000,
  jitterPct: 0, seed: 0, startTime: 0
});
var dups = Logic.duplicateTimestamps(dupRows);
eq(dups.length, 2, "two duplicate timestamps");

// collectWarnings.
var w = Logic.collectWarnings(longRows);
ok(w.some(function (x) { return x.level === "danger"; }), "danger warning present");
var w2 = Logic.collectWarnings(dupRows);
ok(w2.some(function (x) { return x.level === "warn"; }), "duplicate warning present");

// formatDuration.
eq(Logic.formatDuration(500), "500 ms", "format ms");
eq(Logic.formatDuration(1500), "1.50 s", "format s");
eq(Logic.formatDuration(90000), "1.50 min", "format min");
eq(Logic.formatDuration(7200000), "2.00 h", "format h");

// formatTimestamp.
eq(Logic.formatTimestamp(0), "1970-01-01T00:00:00.000Z", "format epoch");

// toCSV.
var csv = Logic.toCSV(rows);
var csvLines = csv.split("\n");
eq(csvLines[0], "attempt,delay_ms,timestamp_iso,elapsed_ms,gap_ms", "csv header");
eq(csvLines.length, 5, "csv line count");
ok(csvLines[1].indexOf("1,100,") === 0, "csv first row");

// toJSON.
var json = Logic.toJSON(rows);
var parsed = JSON.parse(json);
eq(parsed.length, 4, "json length");
eq(parsed[0].attempt, 1, "json attempt");
eq(parsed[0].delayMs, 100, "json delay");

// seededUnit is in [0,1).
for (var i = 0; i < 20; i++) {
  var u = Logic.seededUnit(7, i);
  ok(u >= 0 && u < 1, "seededUnit in range");
}

console.log("ok - " + checks + " checks passed");
