(function () {
  "use strict";

  var Logic = window.RetryLogic;
  var form = document.getElementById("config-form");
  var warningsEl = document.getElementById("warnings");
  var timelineEl = document.getElementById("timeline");
  var tbody = document.querySelector("#schedule-table tbody");
  var exportCsvBtn = document.getElementById("export-csv");
  var exportJsonBtn = document.getElementById("export-json");

  var currentRows = [];

  function readConfig() {
    return {
      base: Number(document.getElementById("base").value),
      multiplier: Number(document.getElementById("multiplier").value),
      maxAttempts: Number(document.getElementById("maxAttempts").value),
      cap: Number(document.getElementById("cap").value),
      jitterPct: Number(document.getElementById("jitter").value) || 0,
      seed: Number(document.getElementById("seed").value) || 0,
      startTime: Date.now()
    };
  }

  function renderWarnings(warnings) {
    warningsEl.innerHTML = "";
    if (!warnings.length) return;
    warnings.forEach(function (w) {
      var div = document.createElement("div");
      div.className = "warn" + (w.level === "danger" ? " danger" : "");
      div.textContent = w.message;
      warningsEl.appendChild(div);
    });
  }

  function renderTimeline(rows) {
    timelineEl.innerHTML = "";
    if (!rows.length) {
      timelineEl.innerHTML = '<p class="empty">No attempts.</p>';
      return;
    }
    var maxElapsed = rows[rows.length - 1].elapsed || 1;
    var track = document.createElement("div");
    track.className = "timeline-track";
    rows.forEach(function (r) {
      var pct = (r.elapsed / maxElapsed) * 100;
      var tick = document.createElement("div");
      tick.className = "tick";
      tick.style.left = pct + "%";
      var dot = document.createElement("div");
      dot.className = "dot";
      var label = document.createElement("div");
      label.className = "label";
      label.textContent = "#" + r.attempt;
      var sub = document.createElement("div");
      sub.textContent = Logic.formatDuration(r.elapsed);
      tick.appendChild(dot);
      tick.appendChild(label);
      tick.appendChild(sub);
      track.appendChild(tick);
    });
    timelineEl.appendChild(track);
  }

  function renderTable(rows) {
    tbody.innerHTML = "";
    rows.forEach(function (r) {
      var tr = document.createElement("tr");
      [
        r.attempt,
        r.delay,
        Logic.formatTimestamp(r.timestamp),
        r.elapsed,
        r.gap
      ].forEach(function (val) {
        var td = document.createElement("td");
        td.textContent = String(val);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }

  function render() {
    var config = readConfig();
    var rows = Logic.buildSchedule(config);
    currentRows = rows;
    renderWarnings(Logic.collectWarnings(rows));
    renderTimeline(rows);
    renderTable(rows);
  }

  function download(filename, text, mime) {
    var blob = new Blob([text], { type: mime });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 0);
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    render();
  });

  exportCsvBtn.addEventListener("click", function () {
    if (!currentRows.length) render();
    download("retry-schedule.csv", Logic.toCSV(currentRows), "text/csv");
  });

  exportJsonBtn.addEventListener("click", function () {
    if (!currentRows.length) render();
    download("retry-schedule.json", Logic.toJSON(currentRows), "application/json");
  });

  render();
})();
