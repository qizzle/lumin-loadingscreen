/* --- Garry's Mod Loading Screen Callbacks (ES5-compatible for CEF 86 + Awesomium) --- */
(function initGModLoading() {
  var progressbar = document.getElementById("progressbar");
  var progressText = document.getElementById("progress");
  var statusText = document.getElementById("status");

  var filesTotal = 0;
  var filesNeeded = 0;
  var downloadedFiles = 0;
  var currentPercent = 0;
  var finished = false;

  function setStatus(text) {
    if (statusText && typeof text === "string" && text.trim()) {
      statusText.textContent = text.trim();
    }
  }

  function setProgress(percent) {
    var clamped = Math.max(0, Math.min(100, percent));
    if (clamped < currentPercent && !finished) return;
    currentPercent = clamped;

    if (progressbar) {
      progressbar.style.width = currentPercent.toFixed(2) + "%";
    }
    if (progressText) {
      progressText.textContent = Math.ceil(currentPercent) + "%";
    }
  }

  function updateFileProgress() {
    if (finished || filesTotal <= 0) return;
    var completed = Math.max(filesTotal - filesNeeded, downloadedFiles);
    var ratio = Math.max(0, Math.min(1, completed / filesTotal));
    // Map file downloads across 5% -> 90%, leaving room for final Lua/client init
    setProgress(5 + ratio * 85);
  }

  // Expose callbacks on window so Garry's Mod can invoke them even when bundled
  window.GameDetails = function GameDetails() {
    if (!finished) {
      setProgress(5);
    }
  };

  window.SetFilesTotal = function SetFilesTotal(total) {
    filesTotal = Math.max(0, Number(total) || 0);
    updateFileProgress();
  };

  window.SetFilesNeeded = function SetFilesNeeded(needed) {
    if (finished) return;
    filesNeeded = Math.max(0, Number(needed) || 0);
    // GMod can occasionally report more needed files than the initial total
    if (filesNeeded > filesTotal) {
      filesTotal = filesNeeded;
    }
    updateFileProgress();
  };

  // Called by GMod for each FastDL / server resource file (e.g. "materials/models/car.mdl")
  window.DownloadingFile = function DownloadingFile(fileName) {
    if (finished) return;
    downloadedFiles += 1;
    if (typeof fileName === "string" && fileName.trim()) {
      setStatus("Downloading " + fileName.trim());
    }
    if (filesTotal > 0) {
      updateFileProgress();
    }
  };

  // Called by GMod for connection stages AND Steam Workshop addon downloads/extractions
  window.SetStatusChanged = function SetStatusChanged(status) {
    if (typeof status !== "string") return;

    setStatus(status);

    if (finished) return;

    var normalized = status.trim().toLowerCase();

    if (
      normalized.indexOf("starting lua") !== -1 ||
      normalized.indexOf("lua started") !== -1 ||
      normalized.indexOf("fully connected") !== -1
    ) {
      finished = true;
      setProgress(100);
      return;
    }

    if (
      normalized.indexOf("sending client info") !== -1 ||
      normalized.indexOf("client info sent") !== -1
    ) {
      setProgress(92);
    } else if (normalized.indexOf("workshop complete") !== -1) {
      setProgress(80);
    } else if (
      normalized.indexOf("downloading") !== -1 ||
      normalized.indexOf("extracting") !== -1
    ) {
      // Gently advance progress during Steam Workshop addon downloads when filesTotal isn't used
      if (filesTotal === 0) {
        setProgress(Math.min(78, Math.max(currentPercent + 2, 25)));
      }
    } else if (
      normalized.indexOf("mounting addons") !== -1 ||
      normalized.indexOf("getting addons") !== -1
    ) {
      setProgress(45);
    } else if (normalized.indexOf("retrieving server info") !== -1) {
      setProgress(15);
    }
  };
})();

/* --- Responsive Diagonal Lumin Logo Background (ES5-compatible) --- */
(function initLuminPattern() {
  var layer = document.getElementById("lumin-pattern-layer");
  if (!layer) return;

  var plane = layer.parentElement;

  function getPatternMetrics() {
    var logoWidth = 136;
    var gapX = 32;
    var rowHeight = 62;

    if (window.getComputedStyle) {
      var styles = getComputedStyle(document.documentElement);
      var cssLogoWidth = parseFloat(styles.getPropertyValue("--lumin-logo-width"));
      var cssGapX = parseFloat(styles.getPropertyValue("--lumin-gap-x"));
      var cssRowHeight = parseFloat(styles.getPropertyValue("--lumin-row-height"));
      if (!isNaN(cssLogoWidth) && cssLogoWidth > 0) logoWidth = cssLogoWidth;
      if (!isNaN(cssGapX) && cssGapX >= 0) gapX = cssGapX;
      if (!isNaN(cssRowHeight) && cssRowHeight > 0) rowHeight = cssRowHeight;
    }

    return {
      tileWidth: logoWidth + gapX,
      rowHeight: rowHeight,
    };
  }

  var currentCols = 0;
  var currentRows = 0;
  var resizeTimer = null;

  function buildPattern() {
    var metrics = getPatternMetrics();
    var planeSize = Math.ceil(Math.max(window.innerWidth, window.innerHeight) * 1.8);

    if (plane) {
      plane.style.width = planeSize + "px";
      plane.style.height = planeSize + "px";
    }

    // Extra columns cover the left buffer, row stagger offset, and -1 tile drift
    var cols = Math.ceil(planeSize / metrics.tileWidth) + 4;
    var rows = Math.ceil(planeSize / metrics.rowHeight) + 2;

    if (cols === currentCols && rows === currentRows) return;
    currentCols = cols;
    currentRows = rows;

    var fragment = document.createDocumentFragment();
    for (var r = 0; r < rows; r++) {
      var row = document.createElement("div");
      row.className = r % 2 === 1 ? "lumin-row lumin-row--offset" : "lumin-row";

      for (var c = 0; c < cols; c++) {
        var tile = document.createElement("div");
        tile.className = "lumin-tile";
        row.appendChild(tile);
      }

      fragment.appendChild(row);
    }

    layer.innerHTML = "";
    layer.appendChild(fragment);
  }

  buildPattern();

  window.addEventListener("resize", function () {
    if (resizeTimer !== null) return;
    resizeTimer = setTimeout(function () {
      resizeTimer = null;
      buildPattern();
    }, 100);
  });
})();
