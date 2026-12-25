/* --- Garry's Mod Loading Screen Callbacks --- */
(function initGModLoading() {
  const progressbar = document.getElementById("progressbar");
  const progressText = document.getElementById("progress");
  const statusText = document.getElementById("status");

  let filesTotal = 0;
  let filesNeeded = 0;
  let downloadedFiles = 0;
  let currentPercent = 0;
  let finished = false;

  function setStatus(text) {
    if (statusText && typeof text === "string" && text.trim()) {
      statusText.textContent = text.trim();
    }
  }

  function setProgress(percent) {
    const clamped = Math.max(0, Math.min(100, percent));
    if (clamped < currentPercent && !finished) return;
    currentPercent = clamped;

    if (progressbar) {
      progressbar.style.width = `${currentPercent.toFixed(2)}%`;
    }
    if (progressText) {
      progressText.textContent = `${Math.ceil(currentPercent)}%`;
    }
  }

  function updateFileProgress() {
    if (finished || filesTotal <= 0) return;
    const completed = Math.max(filesTotal - filesNeeded, downloadedFiles);
    const ratio = Math.max(0, Math.min(1, completed / filesTotal));
    // Map file downloads across 5% -> 90%, leaving room for final Lua/client init
    setProgress(5 + ratio * 85);
  }

  // Expose callbacks on window so Garry's Mod can invoke them even when bundled
  window.GameDetails = function GameDetails(
    _servername,
    _serverurl,
    _mapname,
    _maxplayers,
    _steamid,
    _gamemode,
    _volume,
    _language,
    _gamemodeNice
  ) {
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
      setStatus(`Downloading ${fileName.trim()}`);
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

    const normalized = status.trim().toLowerCase();

    if (
      normalized.includes("starting lua") ||
      normalized.includes("lua started") ||
      normalized.includes("fully connected")
    ) {
      finished = true;
      setProgress(100);
      return;
    }

    if (
      normalized.includes("sending client info") ||
      normalized.includes("client info sent")
    ) {
      setProgress(92);
    } else if (normalized.includes("workshop complete")) {
      setProgress(80);
    } else if (
      normalized.includes("downloading") ||
      normalized.includes("extracting")
    ) {
      // Gently advance progress during Steam Workshop addon downloads when filesTotal isn't used
      if (filesTotal === 0) {
        setProgress(Math.min(78, Math.max(currentPercent + 2, 25)));
      }
    } else if (
      normalized.includes("mounting addons") ||
      normalized.includes("getting addons")
    ) {
      setProgress(45);
    } else if (normalized.includes("retrieving server info")) {
      setProgress(15);
    }
  };
})();

(function initLuminPattern() {
  const layer = document.getElementById("lumin-pattern-layer");
  if (!layer) return;

  function getPatternMetrics() {
    const styles = getComputedStyle(document.documentElement);
    const logoWidth =
      parseFloat(styles.getPropertyValue("--lumin-logo-width")) || 136;
    const gapX = parseFloat(styles.getPropertyValue("--lumin-gap-x")) || 32;
    const rowHeight =
      parseFloat(styles.getPropertyValue("--lumin-row-height")) || 62;
    return {
      tileWidth: logoWidth + gapX,
      rowHeight,
    };
  }

  let currentCols = 0;
  let currentRows = 0;
  let resizeFrame = null;

  function buildPattern() {
    const { tileWidth, rowHeight } = getPatternMetrics();
    const planeSize = Math.max(window.innerWidth, window.innerHeight) * 1.8;
    // Extra columns cover the left buffer, row stagger offset, and -1 tile drift
    const cols = Math.ceil(planeSize / tileWidth) + 4;
    const rows = Math.ceil(planeSize / rowHeight) + 2;

    if (cols === currentCols && rows === currentRows) return;
    currentCols = cols;
    currentRows = rows;

    const fragment = document.createDocumentFragment();
    for (let r = 0; r < rows; r++) {
      const row = document.createElement("div");
      row.className = r % 2 === 1 ? "lumin-row lumin-row--offset" : "lumin-row";

      for (let c = 0; c < cols; c++) {
        const tile = document.createElement("div");
        tile.className = "lumin-tile";
        row.appendChild(tile);
      }

      fragment.appendChild(row);
    }

    layer.replaceChildren(fragment);
  }

  buildPattern();

  window.addEventListener("resize", () => {
    if (resizeFrame !== null) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = null;
      buildPattern();
    });
  });
})();
