const $ = id => document.getElementById(id);
const db = window.PROJECT_DATA || {};
const params = new URLSearchParams(window.location.search);

const activeProj = (Array.isArray(db.projects) && db.projects.length)
  ? (db.projects.find(p => p.id === db.activeProjectId) || db.projects[0])
  : db;

const mergedRecords = Object.assign({}, activeProj.records || {}, db.records || {});
const mergedFolders = Object.assign({}, activeProj.dateFolders || {}, db.dateFolders || {});
const mergedQuadrats = (activeProj.quadrats && activeProj.quadrats.length) ? activeProj.quadrats : (db.quadrats || []);

let syncZoom = false;
const state = {
  left: { z: 1, x: 0, y: 0, rot: 0 },
  right: { z: 1, x: 0, y: 0, rot: 0 }
};

function applyTransforms() {
  const l = state.left;
  const r = state.right;
  if ($("sImgA")) $("sImgA").style.transform = `translate(${l.x}px, ${l.y}px) scale(${l.z}) rotate(${l.rot}deg)`;
  if ($("sImgB")) $("sImgB").style.transform = `translate(${r.x}px, ${r.y}px) scale(${r.z}) rotate(${r.rot}deg)`;
  if ($("zResL")) $("zResL").textContent = Math.round(l.z * 100) + "%";
  if ($("zResR")) $("zResR").textContent = Math.round(r.z * 100) + "%";
}

function stepZoom(side, delta, reset = false) {
  const targets = syncZoom ? ["left", "right"] : [side];
  targets.forEach(k => {
    if (reset) {
      state[k].z = 1;
      state[k].x = 0;
      state[k].y = 0;
    } else {
      state[k].z = Math.max(0.25, Math.min(6, +(state[k].z + delta).toFixed(2)));
    }
  });
  applyTransforms();
}

function getAllProjectDates() {
  const set = new Set();
  Object.keys(mergedFolders).forEach(d => { if (d) set.add(d); });
  Object.values(mergedRecords).forEach(arr => {
    (arr || []).forEach(r => { if (r && r.date) set.add(r.date); });
  });
  return Array.from(set).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort();
}

function resolveUrl(rec) {
  if (!rec) return "";
  const val = (rec.file || rec.id || "").trim();
  if (!val) return "";
  if (val.startsWith("data:") || val.startsWith("http://") || val.startsWith("https://")) return val;
  if (/^[a-zA-Z0-9_-]{25,55}$/.test(val) && !val.includes(".")) {
    return `https://googleusercontent.com{val}=w1200`;
  }
  const folder = (rec.folder || mergedFolders[rec.date] || "").replace(/^\.?\//, "").replace(/\/+$/, "");
  const cleanVal = val.replace(/^\.?\//, "");
  return cleanVal.includes("/") || !folder ? cleanVal : `${folder}/${cleanVal}`;
}

function setSlotImage(imgEl, origUrl) {
  if (!imgEl) return;
  if (!origUrl || origUrl.startsWith("data:image/svg+xml")) {
    imgEl.removeAttribute("src");
    imgEl.style.opacity = "0";
    imgEl.style.visibility = "hidden";
    return;
  }
  imgEl.style.opacity = "1";
  imgEl.style.visibility = "visible";

  const cleanOrig = origUrl.replace(/^\.?\//, "").replace(/^(web_photos\/)+/, "");
  const isRemote = cleanOrig.startsWith("http://") || cleanOrig.startsWith("https://") || cleanOrig.startsWith("data:");
  const preferred = isRemote ? cleanOrig : ("web_photos/" + cleanOrig);

  imgEl.dataset.fallback = cleanOrig;
  imgEl.dataset.tried = "";
  imgEl.onerror = () => {
    if (imgEl.dataset.fallback && !imgEl.dataset.tried) {
      imgEl.dataset.tried = "1";
      imgEl.src = imgEl.dataset.fallback;
    } else {
      imgEl.removeAttribute("src");
      imgEl.style.opacity = "0";
      imgEl.style.visibility = "hidden";
    }
  };
  imgEl.src = preferred;
}

function renderSlots() {
  const qId = $("qSwitch").value;
  const recs = mergedRecords[qId] || [];
  const dA = $("selA").value;
  const dB = $("selB").value;

  const recA = dA ? recs.find(r => r.date === dA) : null;
  const recB = (dB && dB !== dA) ? recs.find(r => r.date === dB) : null;

  state.left.rot = recA && typeof recA.rot === "number" ? recA.rot : 0;
  state.right.rot = recB && typeof recB.rot === "number" ? recB.rot : 0;

  setSlotImage($("sImgA"), resolveUrl(recA));
  setSlotImage($("sImgB"), resolveUrl(recB));

  $("sDateA").textContent = dA || "—";
  $("sDateB").textContent = dB || "—";
  $("sNoteA").textContent = recA ? (recA.notes || "") : "";
  $("sNoteB").textContent = recB ? (recB.notes || "") : "";
  applyTransforms();
}

function populateDates(preferA, preferB) {
  const allDates = getAllProjectDates();
  const curA = preferA || $("selA").value || allDates[0] || "";
  const curB = preferB || $("selB").value || "";

  $("selA").innerHTML = "";
  allDates.forEach(d => $("selA").add(new Option(d, d)));
  if (curA && allDates.includes(curA)) $("selA").value = curA;

  const chosenA = $("selA").value;
  const otherDates = allDates.filter(d => d !== chosenA);

  $("selB").innerHTML = "";
  if (otherDates.length === 0) {
    $("selB").add(new Option("— No other date —", ""));
    $("selB").value = "";
  } else {
    otherDates.forEach(d => $("selB").add(new Option(d, d)));
    $("selB").value = otherDates.includes(curB) ? curB : otherDates[otherDates.length - 1];
  }
  renderSlots();
}

function bindDragAndWheel(boxId, side) {
  const box = $(boxId);
  if (!box) return;
  let dragging = false, sx = 0, sy = 0;

  box.addEventListener("mousedown", e => {
    if (e.button !== 0) return;
    e.preventDefault();
    dragging = true;
    sx = e.clientX - state[side].x;
    sy = e.clientY - state[side].y;
  });
  window.addEventListener("mousemove", e => {
    if (!dragging) return;
    state[side].x = e.clientX - sx;
    state[side].y = e.clientY - sy;
    if (syncZoom) {
      const other = side === "left" ? "right" : "left";
      state[other].x = state[side].x;
      state[other].y = state[side].y;
    }
    applyTransforms();
  });
  window.addEventListener("mouseup", () => { dragging = false; });

  box.addEventListener("wheel", e => {
    e.preventDefault();
    stepZoom(side, e.deltaY < 0 ? 0.15 : -0.15);
  }, { passive: false });
}

mergedQuadrats.forEach(q => {
  const lbl = (q.label && q.label !== q.id) ? `${q.id} (${q.label})` : q.id;
  $("qSwitch").add(new Option(lbl, q.id));
});
const initQ = params.get("q");
if (initQ && mergedQuadrats.some(q => q.id === initQ)) $("qSwitch").value = initQ;
document.title = `Compare: ${$("qSwitch").value || "Quadrat"}`;

$("qSwitch").onchange = () => {
  document.title = `Compare: ${$("qSwitch").value}`;
  populateDates($("selA").value, $("selB").value);
};
$("selA").onchange = () => populateDates($("selA").value, $("selB").value);
$("selB").onchange = () => renderSlots();

$("syncZoomBtn").onclick = () => {
  syncZoom = !syncZoom;
  $("syncZoomBtn").textContent = syncZoom ? "🔗 Sync: ON" : "🔓 Sync: OFF";
};
$("resetBothBtn").onclick = () => {
  stepZoom("left", 0, true);
  stepZoom("right", 0, true);
};

$("zOutL").onclick = () => stepZoom("left", -0.2);
$("zResL").onclick = () => stepZoom("left", 0, true);
$("zInL").onclick = () => stepZoom("left", 0.2);
$("rotL").onclick = () => { state.left.rot = (state.left.rot + 90) % 360; applyTransforms(); };

$("zOutR").onclick = () => stepZoom("right", -0.2);
$("zResR").onclick = () => stepZoom("right", 0, true);
$("zInR").onclick = () => stepZoom("right", 0.2);
$("rotR").onclick = () => { state.right.rot = (state.right.rot + 90) % 360; applyTransforms(); };

bindDragAndWheel("boxL", "left");
bindDragAndWheel("boxR", "right");

populateDates(params.get("dA") || params.get("a") || "", params.get("dB") || params.get("b") || "");

// Sync Pop-Out Window with Cloudflare KV (/api/data) and Display Survey Date Headers Above Frames
(function syncPopOutWithCloudKV() {
  async function loadLatestDataFromKV() {
    try {
      const res = await fetch("/api/data?t=" + Date.now());
      if (!res.ok) return;
      const kvData = await res.json();
      if (!kvData || kvData.empty) return;

      window.PROJECT_DATA = kvData;
      const proj = (Array.isArray(kvData.projects) && kvData.projects.length)
        ? (kvData.projects.find(p => p.id === kvData.activeProjectId) || kvData.projects[0])
        : kvData;

      Object.assign(mergedRecords, proj.records || {}, kvData.records || {});
      Object.assign(mergedFolders, proj.dateFolders || {}, kvData.dateFolders || {});

      const freshQuadrats = (proj.quadrats && proj.quadrats.length) ? proj.quadrats : (kvData.quadrats || []);
      if (freshQuadrats.length && $("qSwitch")) {
        const prevQ = $("qSwitch").value || params.get("q") || "";
        $("qSwitch").innerHTML = "";
        freshQuadrats.forEach(q => {
          const lbl = (q.label && q.label !== q.id) ? `${q.id} (${q.label})` : q.id;
          $("qSwitch").add(new Option(lbl, q.id));
        });
        if (prevQ && freshQuadrats.some(q => q.id === prevQ)) {
          $("qSwitch").value = prevQ;
        }
      }

      populateDates($("selA")?.value, $("selB")?.value);
    } catch (e) {
      // Falls back to static data.js if KV is empty or offline
    }
  }

  // Ensure both top card headers clearly label the Survey Date above each image
  if ($("sDateA") && !$("sDateA").dataset.labeled) {
    $("sDateA").dataset.labeled = "1";
    const lblA = document.createElement("span");
    lblA.textContent = "📅 Survey Date (Left): ";
    lblA.style.color = "#059669";
    $("sDateA").parentElement.insertBefore(lblA, $("sDateA"));
  }
  if ($("sDateB") && !$("sDateB").dataset.labeled) {
    $("sDateB").dataset.labeled = "1";
    const lblB = document.createElement("span");
    lblB.textContent = "📅 Survey Date (Right): ";
    lblB.style.color = "#0284c7";
    $("sDateB").parentElement.insertBefore(lblB, $("sDateB"));
  }

  loadLatestDataFromKV();
})();
