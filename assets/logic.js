(function (root) {
  "use strict";

  var DAY_MS = 24 * 60 * 60 * 1000;

  // Deterministic pseudo-random in [0, 1) from an integer seed and index.
  function seededUnit(seed, index) {
    var x = (seed >>> 0) ^ Math.imul(index + 1, 2654435761);
    x = Math.imul(x ^ (x >>> 15), 2246822507);
    x = Math.imul(x ^ (x >>> 13), 3266489909);
    x = (x ^ (x >>> 16)) >>> 0;
    return x / 4294967296;
  }

  // Raw (pre-cap) delay for attempt n (1-based).
  function rawDelay(base, multiplier, attempt) {
    return base * Math.pow(multiplier, attempt - 1);
  }

  // Delay for attempt n after applying cap and optional jitter.
  function attemptDelay(base, multiplier, cap, attempt, jitterPct, seed) {
    var raw = rawDelay(base, multiplier, attempt);
    var capped = Math.min(raw, cap);
    if (!jitterPct || jitterPct <= 0) return capped;
    var unit = seededUnit(seed || 0, attempt);
    var spread = (jitterPct / 100) * capped;
    var delta = (unit * 2 - 1) * spread;
    var jittered = capped + delta;
    if (jittered < 0) jittered = 0;
    return Math.round(jittered);
  }

  // Build the full schedule. startTime is epoch ms of the first attempt.
  function buildSchedule(config) {
    var base = Number(config.base);
    var multiplier = Number(config.multiplier);
    var maxAttempts = Math.floor(Number(config.maxAttempts));
    var cap = Number(config.cap);
    var jitterPct = Number(config.jitterPct) || 0;
    var seed = Number(config.seed) || 0;
    var startTime = Number(config.startTime) || 0;

    var rows = [];
    var elapsed = 0;
    var prevTime = startTime;
    for (var n = 1; n <= maxAttempts; n++) {
      var delay = attemptDelay(base, multiplier, cap, n, jitterPct, seed);
      elapsed += delay;
      var time = startTime + elapsed;
      rows.push({
        attempt: n,
        delay: delay,
        timestamp: time,
        elapsed: elapsed,
        gap: time - prevTime
      });
      prevTime = time;
    }
    return rows;
  }

  // Detect configurations that exceed a 24h window.
  function exceedsDay(rows) {
    if (!rows.length) return false;
    return rows[rows.length - 1].elapsed > DAY_MS;
  }

  // Detect duplicate-looking timestamps (same ms value).
  function duplicateTimestamps(rows) {
    var seen = {};
    var dups = [];
    for (var i = 0; i < rows.length; i++) {
      var t = rows[i].timestamp;
      if (seen[t]) dups.push(t);
      else seen[t] = true;
    }
    return dups;
  }

  // Collect warnings for a schedule.
  function collectWarnings(rows) {
    var warnings = [];
    if (exceedsDay(rows)) {
      warnings.push({
        level: "danger",
        message: "Total elapsed time exceeds 24 hours (" + rows[rows.length - 1].elapsed + " ms)."
      });
    }
    var dups = duplicateTimestamps(rows);
    if (dups.length) {
      warnings.push({
        level: "warn",
        message: dups.length + " duplicate-looking timestamp(s) detected (same millisecond)."
      });
    }
    return warnings;
  }

  // Format a duration in ms as a compact human string.
  function formatDuration(ms) {
    if (ms < 1000) return ms + " ms";
    var s = ms / 1000;
    if (s < 60) return s.toFixed(2) + " s";
    var m = s / 60;
    if (m < 60) return m.toFixed(2) + " min";
    var h = m / 60;
    return h.toFixed(2) + " h";
  }

  // Format an epoch ms as ISO string.
  function formatTimestamp(ms) {
    return new Date(ms).toISOString();
  }

  // Serialize rows to CSV.
  function toCSV(rows) {
    var lines = ["attempt,delay_ms,timestamp_iso,elapsed_ms,gap_ms"];
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      lines.push([
        r.attempt,
        r.delay,
        formatTimestamp(r.timestamp),
        r.elapsed,
        r.gap
      ].join(","));
    }
    return lines.join("\n");
  }

  // Serialize rows to JSON.
  function toJSON(rows) {
    return JSON.stringify(rows.map(function (r) {
      return {
        attempt: r.attempt,
        delayMs: r.delay,
        timestampIso: formatTimestamp(r.timestamp),
        elapsedMs: r.elapsed,
        gapMs: r.gap
      };
    }), null, 2);
  }

  var api = {
    DAY_MS: DAY_MS,
    seededUnit: seededUnit,
    rawDelay: rawDelay,
    attemptDelay: attemptDelay,
    buildSchedule: buildSchedule,
    exceedsDay: exceedsDay,
    duplicateTimestamps: duplicateTimestamps,
    collectWarnings: collectWarnings,
    formatDuration: formatDuration,
    formatTimestamp: formatTimestamp,
    toCSV: toCSV,
    toJSON: toJSON
  };

  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  }
  root.RetryLogic = api;
})(typeof window !== "undefined" ? window : this);
