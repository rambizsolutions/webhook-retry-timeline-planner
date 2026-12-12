# Retry Backoff Timeline

An offline, client-side tool that renders a horizontal timeline and a table of every retry attempt for a given backoff configuration. Enter a base delay, multiplier, max attempts, max delay cap, and optional jitter percentage (with a deterministic seed) to see exact timestamps, cumulative elapsed time, and the gap between attempts.

## What it does

- Computes each retry attempt's delay using exponential backoff with an optional cap.
- Applies optional deterministic jitter (percentage of the capped delay) using a seeded PRNG so results are reproducible.
- Renders a horizontal timeline with a tick per attempt and a table with attempt number, delay, ISO timestamp, cumulative elapsed time, and gap.
- Flags configurations whose total elapsed time exceeds a 24-hour window.
- Flags duplicate-looking timestamps (attempts landing on the same millisecond).
- Exports the schedule as CSV or JSON.

## How to run

Open `index.html` directly in a browser from the file system. No server, build step, or network access is required. All computation happens in the browser.

## How to test

Run the Node assert suite:

```
node tests/logic.test.js
```

It prints `ok - N checks passed` and exits non-zero on failure.

## Limits

- Timestamps are anchored to the moment the schedule is rendered (`Date.now()`); the tool does not accept a custom start time in the UI.
- Jitter is deterministic per seed and attempt index, not cryptographically random.
- The 24-hour check uses the final cumulative elapsed time only.
- Duplicate detection compares exact millisecond timestamps; near-duplicates are not flagged.
- Very large attempt counts or multipliers can produce extremely long timelines; the timeline scrolls horizontally.
