
// Dedicated Edit Photo Modal Logic
let editingRecordIdx = null;

App.openEditPhotoModal = function (quadratId, idx) {
  const rec = App.records[quadratId]?.[idx];
  if (!rec) return;
  editingRecordIdx = idx;
  $("editQid").textContent = quadratId;
  $("editPDate").value = rec.date || "";
  $("editPLink").value = rec.file || rec.id || "";
  $("editPNote").value = rec.notes || "";
  if ($("editPFile")) $("editPFile").value = "";
  $("editPhotoModal").classList.remove("hidden");
};

if ($("editPickFileBtn") && $("editPFile")) {
  $("editPickFileBtn").onclick = () => $("editPFile").click();
  $("editPFile").onchange = e => {
    const file = e.target.files.item(0);
    if (file) $("editPLink").value = file.name;
  };
}

if ($("cancelEditPBtn")) $("cancelEditPBtn").onclick = () => { editingRecordIdx = null; $("editPhotoModal").classList.add("hidden"); };
if ($("closeEditPBtn")) $("closeEditPBtn").onclick = () => { editingRecordIdx = null; $("editPhotoModal").classList.add("hidden"); };

if ($("saveEditPBtn")) {
  $("saveEditPBtn").onclick = () => {
    if (editingRecordIdx === null || !App.selId) return;
    const dateVal = $("editPDate").value;
    const fileVal = $("editPLink").value.trim();
    if (!dateVal || !fileVal) {
      alert("Survey Date and Filename/Link cannot be empty.");
      return;
    }
    App.records[App.selId][editingRecordIdx] = {
      date: dateVal,
      file: fileVal,
      notes: $("editPNote").value.trim()
    };
    App.records[App.selId].sort((a, b) => a.date.localeCompare(b.date));
    editingRecordIdx = null;
    $("editPhotoModal").classList.add("hidden");
    App.syncDates();
    App.pickQ(App.selId);
  };
}

if ($("renameQBtn")) $("renameQBtn").onclick = () => { if (App.selId) App.renameQuadrat(App.selId); };
App.deletePhoto = function (quadratId, idx) {
  const list = App.records[quadratId];
  if (!list || !list[idx]) return;
  const rec = list[idx];
  if (!confirm(`Remove photo "${rec.file || rec.notes}" (${rec.date}) from ${quadratId}?`)) return;
  list.splice(idx, 1);
  if (list.length === 0) delete App.records[quadratId];
  App.syncDates();
  App.pickQ(quadratId);
};

if ($("popOutBtn")) {
  $("popOutBtn").onclick = () => {
    if (!App.selId) return alert("Select a quadrat first.");
    const isSliderActive = $("vSlide") && !$("vSlide").classList.contains("hidden") && $("vSlide").style.display !== "none";
    const mode = isSliderActive ? "slider" : "side";
    const url = `compare.html?v=1797365037&q=${encodeURIComponent(App.selId)}&a=${$("selA").value}&b=${$("selB").value}&mode=${mode}`;
    window.open(url, `quadrat_${App.selId}_${Date.now()}`, "width=1150,height=820,resizable=yes");
  };
}

if ($("pickFileBtn") && $("pFile")) $("pickFileBtn").onclick = () => $("pFile").click();

if ($("pFile")) {
  $("pFile").onchange = e => {
    const file = e.target.files.item(0);
    if (!file) return;
    $("pLink").value = file.name;
    $("pFileName").textContent = "Filename: " + file.name;
    $("pFileName").classList.remove("hidden");
    // Leave notes empty by default
  };
}

if ($("folderBtn")) {
  $("folderBtn").onclick = () => {
    const activeDate = $("gDate").value;
    if (!activeDate || activeDate === "No dates") {
      return alert("Select or add a Survey Date first.");
    }
    const currentFolder = App.dateFolders[activeDate] || "study_2021";
    const nextFolder = prompt(
      `Enter folder path (relative to index.html) for survey date ${activeDate}:`,
      currentFolder
    );
    if (nextFolder !== null) {
      App.dateFolders[activeDate] = nextFolder.trim();
      App.drawCmp();
      alert(`Folder for ${activeDate} set to "${App.dateFolders[activeDate] || "(root)"}". Click "Save Project" to keep it.`);
    }
  };
}

let editPhotoIdx = null;
App.openPhotoModal = function (prefillDate, existingIdx = null) {
  if (!App.selId && App.quadrats.length) App.selId = App.quadrats.at(0).id;
  if (!App.selId) return alert("Select or create a quadrat first.");
  editPhotoIdx = existingIdx;
  if ($("pFile")) $("pFile").value = "";
  if ($("pFileName")) { $("pFileName").textContent = ""; $("pFileName").classList.add("hidden"); }
  $("mQid").textContent = App.selId + (existingIdx !== null ? " (Editing)" : "");

  const existing = existingIdx !== null ? App.records[App.selId]?.[existingIdx] : null;
  if (existing) {
    $("pDate").value = existing.date || "";
    $("pLink").value = existing.file || existing.id || "";
    $("pNote").value = existing.notes || "";
  } else {
    $("pDate").value = prefillDate || new Date().toISOString().split("T").at(0);
    $("pLink").value = "";
    $("pNote").value = "";
  }
  $("pModal").classList.remove("hidden");
};

App.showPanel = function () {
  const ok = Boolean(App.selId && App.quadrats.some(q => q.id === App.selId));
  $("emptyBox").classList.toggle("hidden", ok);
  $("panel").classList.toggle("hidden", !ok);
};

App.pickQ = function (id) {
  App.selId = id;
  App.showPanel();
  App.renderGrid();
  const q = App.quadrats.find(x => x.id === id);
  if (!q) return;
  $("qTitle").textContent = q.label && q.label !== q.id ? `${q.id} (${q.label})` : q.id;
  const qDrop = $("qSelectDrop");
  if (qDrop) {
    const activeDate = $("gDate").value;
    qDrop.innerHTML = "";
    const forDate = App.quadrats.filter(item =>
      activeDate && (App.records[item.id] || []).some(r => r.date === activeDate)
    );
    const listToShow = forDate.length ? forDate : App.quadrats;

    listToShow.forEach(item => {
      const lbl = item.label && item.label !== item.id ? `${item.id} (${item.label})` : item.id;
      qDrop.add(new Option(lbl, item.id));
    });

    if (!listToShow.some(item => item.id === id)) {
      const curLbl = q.label && q.label !== q.id ? `${q.id} (${q.label})` : q.id;
      qDrop.add(new Option(`${curLbl} (no photo on ${activeDate})`, id));
    }

    qDrop.value = id;
    qDrop.onchange = () => App.pickQ(qDrop.value);
  }
  const recs = App.getRecs(id);
  $("selA").innerHTML = "";
  $("selB").innerHTML = "";
  $("pills").innerHTML = "";

  if (recs.length === 0) {
    const emptyA = new Option("No photos for this quadrat", "");
    const emptyB = new Option("No photos for this quadrat", "");
    $("selA").add(emptyA);
    $("selB").add(emptyB);
    $("selA").disabled = true;
    $("selB").disabled = true;
  } else {
    $("selA").disabled = false;
    $("selB").disabled = false;
    recs.forEach((r, i) => {
      const label = r.date;
      $("selA").add(new Option(label, i));
      $("selB").add(new Option(label, i));

      const wrap = document.createElement("span");
      wrap.className = "inline-flex items-center rounded-full bg-slate-800 border border-slate-700 overflow-hidden";

      const b = document.createElement("button");
      b.type = "button";
      b.textContent = `${r.date}${r.file ? " · " + r.file : ""}`;
      b.className = "px-2.5 py-0.5 text-xs hover:bg-emerald-700";
      b.onclick = () => { $("selB").value = String(i); App.drawCmp(); };
      wrap.appendChild(b);

      const del = document.createElement("button");
      del.type = "button";
      del.textContent = "✕";
      del.title = `Delete photo for ${r.date}`;
      del.style.cssText = "color:#fb7185;padding:2px 7px;font-size:11px;font-weight:bold;border-left:1px solid #334155;";
      del.onclick = e => { e.stopPropagation(); App.deletePhoto(id, i); };
      wrap.appendChild(del);

      $("pills").appendChild(wrap);
    });

    $("selA").value = "0";
    const m = recs.findIndex(r => r.date === $("gDate").value);
    $("selB").value = String(m !== -1 ? m : recs.length - 1);
  }

  const photoListEl = $("qPhotoList");
  if (photoListEl) {
    photoListEl.innerHTML = "";
    if (recs.length === 0) {
      photoListEl.innerHTML = '<span class="text-slate-500 italic">No saved photos yet. Click "+ Add Photo" above.</span>';
    } else {
      recs.forEach((rec, i) => {
        const row = document.createElement("div");
        row.className = "flex items-center justify-between gap-2 bg-slate-800/70 border border-slate-700/80 rounded-lg px-2.5 py-1.5";
        row.innerHTML = `
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <span class="font-bold text-emerald-400">${rec.date}</span>
              <span class="text-slate-300 truncate">${rec.file || rec.id || "(no file)"}</span>
            </div>
            <div class="text-[11px] text-slate-400 truncate">${rec.notes || ""}</div>
          </div>
          <div class="flex items-center gap-1 shrink-0">
            <button type="button" class="edit-rec-btn px-2 py-0.5 rounded bg-slate-900 hover:bg-slate-700 text-amber-300 border border-slate-700">✏️ Edit</button>
            <button type="button" class="del-rec-btn px-2 py-0.5 rounded bg-slate-900 hover:bg-rose-700 text-rose-400 hover:text-white border border-slate-700">🗑️</button>
          </div>
        `;
        row.querySelector(".edit-rec-btn").onclick = () => App.openEditPhotoModal(id, i);
        row.querySelector(".del-rec-btn").onclick = () => App.deletePhoto(id, i);
        photoListEl.appendChild(row);
      });
    }
  }

  if (App.renderAssignedPlants) App.renderAssignedPlants();
  if (App.syncAddPhotoBanner) App.syncAddPhotoBanner();
  App.drawCmp();
};

App.drawCmp = function () {
  if (!App.selId) return;
  const recs = App.getRecs(App.selId);
  const emptySvg = "data:image/svg+xml;utf8," + encodeURIComponent(
    '<svg xmlns="http://w3.org" width="800" height="450">' +
    '<rect width="800" height="450" fill="#0f172a"/>' +
    '<text x="400" y="225" fill="#64748b" font-family="sans-serif" font-size="18" text-anchor="middle">' +
    'No photos recorded for this quadrat yet</text></svg>'
  );

  if (recs.length === 0) {
    $("imgA").src = $("sImgA").src = emptySvg;
    $("imgB").src = $("sImgB").src = emptySvg;
    $("bA").textContent = $("sDateA").textContent = "—";
    $("bB").textContent = $("sDateB").textContent = "—";
    $("mA").value = "";
    $("mB").value = "";
    $("sNoteA").textContent = "";
    $("sNoteB").textContent = "";
    if ($("sBox").offsetWidth) $("imgA").style.width = $("sBox").offsetWidth + "px";
    return;
  }

  const a = recs[+$("selA").value || 0];
  const b = recs[+$("selB").value || 0];
  if (!a || !b) return;
  $("imgA").src = $("sImgA").src = App.resolvePhotoUrl(a, 0);
  $("imgB").src = $("sImgB").src = App.resolvePhotoUrl(b, 1);
  $("bA").textContent = $("sDateA").textContent = a.date;
  $("bB").textContent = $("sDateB").textContent = b.date;
  setNotePreview($("mA"), a.notes || "");
  setNotePreview($("mB"), b.notes || "");
  $("sNoteA").textContent = a.notes || "";
  $("sNoteB").textContent = b.notes || "";
  if ($("sBox").offsetWidth) $("imgA").style.width = $("sBox").offsetWidth + "px";
};

function setMode(isSlider) {
  $("vSlide").style.display = isSlider ? "flex" : "none";
  $("vSide").style.display = isSlider ? "none" : "grid";
  $("vSlide").classList.toggle("hidden", !isSlider);
  $("vSide").classList.toggle("hidden", isSlider);
  $("mSlide").className = isSlider ? "px-2.5 py-1 text-xs rounded bg-emerald-600 text-white" : "px-2.5 py-1 text-xs rounded bg-slate-800 text-slate-300";
  $("mSide").className = !isSlider ? "px-2.5 py-1 text-xs rounded bg-emerald-600 text-white" : "px-2.5 py-1 text-xs rounded bg-slate-800 text-slate-300";
  if (isSlider && $("sBox").offsetWidth) {
    $("imgA").style.width = $("sBox").offsetWidth + "px";
  }
}

$("gDate").onchange = () => { App.renderGrid(); if (App.selId) App.pickQ(App.selId); };
$("selA").onchange = App.drawCmp;
$("selB").onchange = App.drawCmp;
$("mSlide").onclick = () => setMode(true);
$("mSide").onclick = () => setMode(false);
$("addPhotoBtn").onclick = () => App.openPhotoModal("");
$("cancelPBtn").onclick = () => $("pModal").classList.add("hidden");

$("savePBtn").onclick = () => {
  const dateVal = $("pDate").value;
  const fileVal = $("pLink").value.trim();
  if (!dateVal || !fileVal) {
    alert("Please pick an image file or enter a filename.");
    return;
  }
  if (!fileVal.startsWith("http") && !fileVal.includes("/") && !App.dateFolders[dateVal]) {
    const folder = prompt(`Which folder contains the photos for ${dateVal}? (e.g. study_2021)`, "study_2021");
    if (folder !== null) App.dateFolders[dateVal] = folder.trim();
  }
  if (!App.records[App.selId]) App.records[App.selId] = [];
  const entry = {
    date: dateVal,
    file: fileVal,
    notes: $("pNote").value.trim()
  };
  if (editPhotoIdx !== null && App.records[App.selId][editPhotoIdx]) {
    App.records[App.selId][editPhotoIdx] = entry;
  } else {
    App.records[App.selId].push(entry);
  }
  editPhotoIdx = null;
  App.records[App.selId].sort((a, b) => a.date.localeCompare(b.date));
  $("pModal").classList.add("hidden");
  App.syncDates();
  App.pickQ(App.selId);
};

// Slider drag & Independent Side-by-Side Panning + Zoom
let sDrag = false;
let cmpZoom = 1;
const panState = {
  slider: { x: 0, y: 0 },
  left:   { x: 0, y: 0 },
  right:  { x: 0, y: 0 }
};
let activePan = null; // { key: 'slider'|'left'|'right', startX, startY }

function slide(cx) {
  const r = $("sBox").getBoundingClientRect();
  if (!r.width) return;
  const p = (Math.max(0, Math.min(cx - r.left, r.width)) / r.width) * 100;
  $("ovBox").style.width = p + "%";
}

// Legacy panState/cmpZoom neutralized — unified per-picture zoom/pan/rotation handles all transforms
function applyCmpZoom() { if (App.applyAllUnifiedTransforms) App.applyAllUnifiedTransforms(); }

window.addEventListener("mousemove", e => {
  if (sDrag) slide(e.clientX);
  if (activePan) {
    panState[activePan.key].x = e.clientX - activePan.startX;
    panState[activePan.key].y = e.clientY - activePan.startY;
    applyCmpZoom();
  }
});

window.addEventListener("mouseup", () => {
  sDrag = false;
  activePan = null;
});

window.addEventListener("resize", () => {
  if ($("sBox").offsetWidth) $("imgA").style.width = $("sBox").offsetWidth + "px";
});

// Startup
if (App.edit) {
  $("editBtn").textContent = "✏️ Mark Quadrats: ON";
  $("editTip").classList.remove("hidden");
}
setMode(true);
App.syncDates();
App.showPanel();
App.renderGrid();
if (App.selId) App.pickQ(App.selId);

function updateSelectedNote(selectEl, textVal) {
  if (!App.selId || !App.records[App.selId]) return;
  const idx = +selectEl.value || 0;
  const rec = App.records[App.selId][idx];
  if (!rec) return;
  rec.notes = textVal;
  if (selectEl === $("selA")) $("sNoteA").textContent = textVal;
  if (selectEl === $("selB")) $("sNoteB").textContent = textVal;
  const photoListEl = $("qPhotoList");
  if (photoListEl) {
    const noteLines = photoListEl.querySelectorAll(".text-slate-400.truncate");
    if (noteLines[idx]) noteLines[idx].textContent = textVal;
  }
}

if ($("mA")) $("mA").oninput = e => updateSelectedNote($("selA"), e.target.value);
if ($("mB")) $("mB").oninput = e => updateSelectedNote($("selB"), e.target.value);

// Collapse / Expand Left Frame
function setLeftCollapsed(collapsed) {
  const mainEl = document.querySelector("main");
  if (!mainEl) return;
  if (collapsed && mainEl.classList.contains("right-collapsed")) {
    setRightCollapsed(false);
  }
  mainEl.classList.toggle("left-collapsed", collapsed);
  if ($("expandLeftBtn")) $("expandLeftBtn").classList.toggle("hidden", !collapsed);
  if ($("sBox").offsetWidth) {
    $("imgA").style.width = $("sBox").offsetWidth + "px";
  }
}

if ($("collapseLeftBtn")) $("collapseLeftBtn").onclick = () => setLeftCollapsed(true);
if ($("expandLeftBtn")) $("expandLeftBtn").onclick = () => setLeftCollapsed(false);

// Unified Left & Right Panel Collapse / Show Toggles
function updatePanelToggles() {
  const mainEl = document.querySelector("main");
  if (!mainEl) return;
  const leftHidden = mainEl.classList.contains("left-collapsed");
  const rightHidden = mainEl.classList.contains("right-collapsed");

  const lBtn = $("toggleLeftBtn");
  if (lBtn) {
    lBtn.textContent = leftHidden ? "▶ Show Map" : "⇤ Collapse Map";
    lBtn.classList.toggle("is-collapsed", leftHidden);
  }

  const rBtn = $("toggleRightBtn");
  if (rBtn) {
    rBtn.textContent = rightHidden ? "◀ Show Inspector" : "Collapse Inspector ⇥";
    rBtn.classList.toggle("is-collapsed", rightHidden);
  }

  if (!rightHidden && $("sBox").offsetWidth) {
    $("imgA").style.width = $("sBox").offsetWidth + "px";
  }
}

if ($("toggleLeftBtn")) {
  $("toggleLeftBtn").onclick = () => {
    const mainEl = document.querySelector("main");
    if (!mainEl) return;
    const willCollapse = !mainEl.classList.contains("left-collapsed");
    if (willCollapse) mainEl.classList.remove("right-collapsed");
    mainEl.classList.toggle("left-collapsed", willCollapse);
    updatePanelToggles();
  };
}

if ($("toggleRightBtn")) {
  $("toggleRightBtn").onclick = () => {
    const mainEl = document.querySelector("main");
    if (!mainEl) return;
    const willCollapse = !mainEl.classList.contains("right-collapsed");
    if (willCollapse) mainEl.classList.remove("left-collapsed");
    mainEl.classList.toggle("right-collapsed", willCollapse);
    updatePanelToggles();
  };
}

// 20-Symbol Preview & Auto-Expand on Focus/Input for Notes
function format20Preview(txt) {
  const clean = (txt || "").replace(/\s+/g, " ").trim();
  return clean.length > 20 ? clean.slice(0, 20) + "…" : clean;
}

function setNotePreview(el, fullText) {
  if (!el) return;
  el.dataset.fullNote = fullText || "";
  if (document.activeElement === el) {
    el.value = el.dataset.fullNote;
    autoResizeNote(el);
  } else {
    el.value = format20Preview(el.dataset.fullNote);
    el.style.height = "32px";
  }
}

function autoResizeNote(el) {
  if (!el) return;
  el.style.height = "32px";
  el.style.height = Math.max(32, el.scrollHeight) + "px";
}

function wireExpandableNote(el, selectEl) {
  if (!el) return;
  el.addEventListener("focus", () => {
    el.value = el.dataset.fullNote || "";
    autoResizeNote(el);
  });
  el.addEventListener("input", () => {
    el.dataset.fullNote = el.value;
    autoResizeNote(el);
    updateSelectedNote(selectEl, el.value);
  });
  el.addEventListener("blur", () => {
    el.value = format20Preview(el.dataset.fullNote || "");
    el.style.height = "32px";
  });
}

wireExpandableNote($("mA"), $("selA"));
wireExpandableNote($("mB"), $("selB"));

App.refreshTopDropdowns = function () {
  const activeDate = $("gDate") ? $("gDate").value : "";

  const pDrop = $("planDateDrop");
  if (pDrop) {
    const allDates = App.getAllRealDates ? App.getAllRealDates() : [];
    pDrop.innerHTML = "";
    if (!allDates.length) {
      pDrop.add(new Option("No survey dates", ""));
    } else {
      allDates.forEach(d => {
        let qCount = 0;
        (App.quadrats || []).forEach(q => {
          if ((App.records[q.id] || []).some(r => r.date === d)) qCount++;
        });
        pDrop.add(new Option(`${d} · ${qCount} quadrat${qCount === 1 ? "" : "s"}`, d));
      });
      if (activeDate && allDates.includes(activeDate)) pDrop.value = activeDate;
    }
    pDrop.onchange = () => {
      if ($("gDate")) $("gDate").value = pDrop.value;
      App.renderGrid();
      if (App.selId) App.pickQ(App.selId);
    };
  }

  const qDrop = $("qSelectDrop");
  if (qDrop) {
    qDrop.innerHTML = "";
    const quads = App.quadrats || [];
    if (!quads.length) {
      qDrop.add(new Option("No quadrats", ""));
    } else {
      const forDate = quads.filter(item =>
        activeDate && (App.records[item.id] || []).some(r => r.date === activeDate)
      );
      const listToShow = forDate.length ? forDate : quads;

      listToShow.forEach(item => {
        const lbl = item.label && item.label !== item.id ? `${item.id} (${item.label})` : item.id;
        qDrop.add(new Option(lbl, item.id));
      });

      if (App.selId && !listToShow.some(item => item.id === App.selId)) {
        const cur = quads.find(x => x.id === App.selId);
        if (cur) {
          const curLbl = cur.label && cur.label !== cur.id ? `${cur.id} (${cur.label})` : cur.id;
          qDrop.add(new Option(`${curLbl} (no photo on ${activeDate})`, cur.id));
        }
      }

      if (App.selId) qDrop.value = App.selId;
    }
    qDrop.onchange = () => {
      if (qDrop.value && qDrop.value !== App.selId) App.pickQ(qDrop.value);
    };
  }
};

App.refreshTopDropdowns();


// Guaranteed Comparison Photo Scaling & Sync/Independent Zoom Binding
(function bindComparisonZoom() {
  if (!window.viewState) {
    window.viewState = {
      slider: { z: 1, x: 0, y: 0 },
      left:   { z: 1, x: 0, y: 0 },
      right:  { z: 1, x: 0, y: 0 }
    };
  }
  if (typeof window.syncZoom === "undefined") window.syncZoom = true;

  function renderTransforms() {
    const s = window.viewState.slider, l = window.viewState.left, r = window.viewState.right;
    if ($("imgA")) { $("imgA").style.transformOrigin = "center center"; $("imgA").style.transform = `translate(${s.x}px, ${s.y}px) scale(${s.z})`; }
    if ($("imgB")) { $("imgB").style.transformOrigin = "center center"; $("imgB").style.transform = `translate(${s.x}px, ${s.y}px) scale(${s.z})`; }
    if ($("sImgA")) { $("sImgA").style.transformOrigin = "center center"; $("sImgA").style.transform = `translate(${l.x}px, ${l.y}px) scale(${l.z})`; }
    if ($("sImgB")) { $("sImgB").style.transformOrigin = "center center"; $("sImgB").style.transform = `translate(${r.x}px, ${r.y}px) scale(${r.z})`; }
    if ($("zResetBtn")) $("zResetBtn").textContent = Math.round(l.z * 100) + "%";
    if ($("zResL")) $("zResL").textContent = Math.round(l.z * 100) + "%";
    if ($("zResR")) $("zResR").textContent = Math.round(r.z * 100) + "%";
  }

  function zoomTarget(target, dir) {
    const applyOne = k => {
      const st = window.viewState[k];
      const step = dir > 0 ? (st.z < 1 ? 0.15 : 0.35) : (st.z <= 1 ? -0.15 : -0.35);
      st.z = Math.max(0.25, Math.min(6, +(st.z + step).toFixed(2)));
      if (st.z === 1) { st.x = 0; st.y = 0; }
    };
    if (window.syncZoom || target === "all") {
      applyOne("slider"); applyOne("left"); applyOne("right");
    } else {
      applyOne(target);
    }
    renderTransforms();
  }

  function resetTarget(target) {
    ((window.syncZoom || target === "all") ? ["slider", "left", "right"] : [target]).forEach(k => {
      window.viewState[k] = { z: 1, x: 0, y: 0 };
    });
    renderTransforms();
  }

  if ($("syncZoomBtn")) {
    $("syncZoomBtn").onclick = () => {
      window.syncZoom = !window.syncZoom;
      $("syncZoomBtn").textContent = window.syncZoom ? "🔗 Sync: ON" : "🔓 Sync: OFF";
      if (window.syncZoom) {
        window.viewState.right.z = window.viewState.slider.z = window.viewState.left.z;
        renderTransforms();
      }
    };
  }

  if ($("zInBtn")) $("zInBtn").onclick = () => zoomTarget("all", 1);
  if ($("zOutBtn")) $("zOutBtn").onclick = () => zoomTarget("all", -1);
  if ($("zResetBtn")) $("zResetBtn").onclick = () => resetTarget("all");

  if ($("zInL")) $("zInL").onclick = () => zoomTarget("left", 1);
  if ($("zOutL")) $("zOutL").onclick = () => zoomTarget("left", -1);
  if ($("zResL")) $("zResL").onclick = () => resetTarget("left");

  if ($("zInR")) $("zInR").onclick = () => zoomTarget("right", 1);
  if ($("zOutR")) $("zOutR").onclick = () => zoomTarget("right", -1);
  if ($("zResR")) $("zResR").onclick = () => resetTarget("right");
})();


// CSV Plant Catalog & Per-Quadrat/Date Plant Assignments
function parsePlantCsv(text) {
  const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);
  const catalog = [];
  lines.forEach((line, idx) => {
    // Split CSV respecting quoted values
    const cols = [];
    let cur = "", inQ = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') { inQ = !inQ; }
      else if (ch === ',' && !inQ) { cols.push(cur.trim()); cur = ""; }
      else { cur += ch; }
    }
    cols.push(cur.trim());

    const colA = (cols[0] || "").replace(/^"|"$/g, "").trim();
    const colB = cols.slice(1).map(c => c.replace(/^"|"$/g, "").trim()).filter(Boolean).join(" — ");
    if (!colA && !colB) return;
    // Skip obvious header row
    if (idx === 0 && /^(#|no|num|number|id|code)$/i.test(colA)) return;
    catalog.push({ id: colA || String(idx + 1), desc: colB || colA });
  });
  return catalog;
}

if ($("plantCsvInput")) {
  $("plantCsvInput").onchange = e => {
    const file = e.target.files.item(0);
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      const parsed = parsePlantCsv(ev.target.result || "");
      if (!parsed.length) return alert("No plant rows found in CSV.");
      App.plantCatalog = parsed;
      App.renderAssignedPlants();
      if (App.silentSaveProjects) App.silentSaveProjects();
      alert(`Loaded and saved ${parsed.length} plants from "${file.name}".`);
    };
    reader.readAsText(file);
  };
}

App.getAssignedPlantIds = function (quadratId, dateStr) {
  if (!quadratId || !dateStr) return [];
  return App.plantAssignments?.[quadratId]?.[dateStr] || [];
};

App.renderAssignedPlants = function () {
  const listEl = $("assignedPlantsList");
  const titleEl = $("plantDrawerTitle");
  const badgeEl = $("plantCountBadge");
  if (!listEl) return;

  const qId = App.selId;
  const activeDate = $("gDate") ? $("gDate").value : "";
  const assignedIds = App.getAssignedPlantIds(qId, activeDate);

  if (titleEl) {
    titleEl.textContent = qId && activeDate
      ? `Assigned Plants · ${qId} (${activeDate})`
      : "Assigned Plants";
  }
  if (badgeEl) {
    badgeEl.textContent = `${assignedIds.length} plant${assignedIds.length === 1 ? "" : "s"}`;
  }

  listEl.innerHTML = "";
  if (!qId || !activeDate) {
    listEl.innerHTML = '<div style="padding:10px;text-align:center;color:#64748b;font-style:italic;">Select a quadrat and survey date to view assigned plants.</div>';
    return;
  }
  if (assignedIds.length === 0) {
    listEl.innerHTML = '<div style="padding:10px;text-align:center;color:#64748b;font-style:italic;">No plants assigned for this date yet. Click <b>🌿 Assign Plants</b> above.</div>';
    return;
  }

  const table = document.createElement("table");
  table.className = "assigned-plant-table";
  table.innerHTML = `
    <thead>
      <tr>
        <th style="width:68px;">Plant #</th>
        <th>Description</th>
        <th style="width:36px;text-align:center;"></th>
      </tr>
    </thead>
    <tbody></tbody>
  `;
  const tbody = table.querySelector("tbody");

  assignedIds.forEach(pid => {
    const item = (App.plantCatalog || []).find(p => p.id === pid);
    const tr = document.createElement("tr");

    const tdId = document.createElement("td");
    tdId.className = "ap-id";
    tdId.textContent = `#${pid}`;

    const tdDesc = document.createElement("td");
    tdDesc.className = "ap-desc";
    tdDesc.textContent = item ? item.desc : "(Not in current CSV catalog)";

    const tdAct = document.createElement("td");
    tdAct.style.textAlign = "center";
    const rmBtn = document.createElement("button");
    rmBtn.type = "button";
    rmBtn.className = "ap-rm-btn";
    rmBtn.textContent = "✕";
    rmBtn.title = `Unassign #${pid}`;
    rmBtn.onclick = () => {
      const list = App.plantAssignments?.[qId]?.[activeDate];
      if (!list) return;
      App.plantAssignments[qId][activeDate] = list.filter(x => x !== pid);
      if (App.plantAssignments[qId][activeDate].length === 0) {
        delete App.plantAssignments[qId][activeDate];
      }
      if (App.silentSaveProjects) App.silentSaveProjects();
      App.renderAssignedPlants();
    };
    tdAct.appendChild(rmBtn);

    tr.append(tdId, tdDesc, tdAct);
    tbody.appendChild(tr);
  });

  listEl.appendChild(table);
};

let tempSelectedPlants = new Set();

function renderPlantModalList(filterText = "") {
  const container = $("plantCheckList");
  if (!container) return;
  container.innerHTML = "";
  const q = filterText.trim().toLowerCase();
  const catalog = App.plantCatalog || [];

  if (!catalog.length) {
    container.innerHTML = '<div class="p-3 text-center opacity-75">No plant CSV loaded yet. Click <b>🌱 Load Plants CSV</b> in the top bar first.</div>';
    return;
  }

  const filtered = catalog.filter(p =>
    !q || p.id.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q)
  );

  const table = document.createElement("table");
  table.id = "plantTable";
  table.innerHTML = `
    <thead>
      <tr>
        <th style="width:26px;text-align:center;">✓</th>
        <th style="width:46px;">#</th>
        <th>Description</th>
      </tr>
    </thead>
    <tbody></tbody>
  `;
  const tbody = table.querySelector("tbody");

  filtered.forEach(p => {
    const tr = document.createElement("tr");
    const tdCb = document.createElement("td");
    tdCb.style.textAlign = "center";

    const cb = document.createElement("input");
    cb.type = "checkbox";
    cb.checked = tempSelectedPlants.has(p.id);

    const toggleRow = checked => {
      cb.checked = checked;
      if (checked) tempSelectedPlants.add(p.id);
      else tempSelectedPlants.delete(p.id);
      if ($("pmSelectedCount")) $("pmSelectedCount").textContent = `${tempSelectedPlants.size} selected`;
    };

    cb.onclick = e => {
      e.stopPropagation();
      toggleRow(cb.checked);
    };
    tr.onclick = () => toggleRow(!cb.checked);

    tdCb.appendChild(cb);

    const tdId = document.createElement("td");
    tdId.style.fontWeight = "700";
    tdId.textContent = p.id;

    const tdDesc = document.createElement("td");
    tdDesc.textContent = p.desc;

    tr.append(tdCb, tdId, tdDesc);
    tbody.appendChild(tr);
  });

  container.appendChild(table);
  if ($("pmSelectedCount")) $("pmSelectedCount").textContent = `${tempSelectedPlants.size} selected`;
}

if ($("assignPlantsBtn")) {
  $("assignPlantsBtn").onclick = () => {
    if (!App.selId) return alert("Select a quadrat first.");
    const activeDate = $("gDate") ? $("gDate").value : "";
    if (!activeDate || activeDate === "No dates") return alert("Select or add a Survey Date first.");

    tempSelectedPlants = new Set(App.getAssignedPlantIds(App.selId, activeDate));
    if ($("pmContext")) $("pmContext").textContent = `${App.selId} · ${activeDate}`;
    if ($("plantSearchIn")) $("plantSearchIn").value = "";
    renderPlantModalList("");
    $("plantModal").classList.remove("hidden");
  };
}

if ($("plantSearchIn")) {
  $("plantSearchIn").oninput = e => renderPlantModalList(e.target.value);
}

if ($("plantClearAllBtn")) {
  $("plantClearAllBtn").onclick = () => {
    tempSelectedPlants.clear();
    renderPlantModalList($("plantSearchIn") ? $("plantSearchIn").value : "");
  };
}

if ($("cancelPlantBtn")) $("cancelPlantBtn").onclick = () => $("plantModal").classList.add("hidden");
if ($("closePlantModalBtn")) $("closePlantModalBtn").onclick = () => $("plantModal").classList.add("hidden");

if ($("savePlantBtn")) {
  $("savePlantBtn").onclick = () => {
    const qId = App.selId;
    const activeDate = $("gDate") ? $("gDate").value : "";
    if (!qId || !activeDate) return;

    if (!App.plantAssignments) App.plantAssignments = {};
    if (!App.plantAssignments[qId]) App.plantAssignments[qId] = {};

    const ordered = (App.plantCatalog || [])
      .map(p => p.id)
      .filter(id => tempSelectedPlants.has(id));
    // Also preserve any IDs not in catalog if previously saved
    tempSelectedPlants.forEach(id => { if (!ordered.includes(id)) ordered.push(id); });

    if (ordered.length > 0) {
      App.plantAssignments[qId][activeDate] = ordered;
    } else {
      delete App.plantAssignments[qId][activeDate];
      if (Object.keys(App.plantAssignments[qId]).length === 0) delete App.plantAssignments[qId];
    }

    $("plantModal").classList.add("hidden");
    App.renderAssignedPlants();

    // Commit into active project and save full multi-project structure to data.js
    if (App.silentSaveProjects) {
      App.silentSaveProjects();
    }
  };
}

App.renderAssignedPlants();

if ($("closePlantDrawerBtn")) {
  $("closePlantDrawerBtn").onclick = e => {
    e.preventDefault();
    e.stopPropagation();
    const drawer = $("plantDrawer");
    if (drawer) drawer.open = false;
  };
}
if ($("closePlantModalBtn")) {
  $("closePlantModalBtn").onclick = () => $("plantModal").classList.add("hidden");
}
window.addEventListener("keydown", e => {
  if (e.key === "Escape") {
    ["plantModal", "editPhotoModal", "editQuadratModal", "pModal", "qModal"].forEach(id => {
      if ($(id)) $(id).classList.add("hidden");
    });
  }
});


// Copy Assigned Plants List to Clipboard Buffer
if ($("copyPlantsBtn")) {
  $("copyPlantsBtn").onclick = async e => {
    e.preventDefault();
    e.stopPropagation();
    const qId = App.selId;
    const activeDate = $("gDate") ? $("gDate").value : "";
    const assignedIds = App.getAssignedPlantIds ? App.getAssignedPlantIds(qId, activeDate) : [];
    if (!assignedIds.length) {
      alert("No plants assigned for this quadrat & date to copy.");
      return;
    }

    const lines = assignedIds.map(pid => {
      const item = (App.plantCatalog || []).find(p => p.id === pid);
      return item ? `${pid}\t${item.desc}` : `${pid}`;
    });
    const textToCopy = lines.join("\n");

    try {
      await navigator.clipboard.writeText(textToCopy);
    } catch (_) {
      const ta = document.createElement("textarea");
      ta.value = textToCopy;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
    }

    const btn = $("copyPlantsBtn");
    const orig = btn.textContent;
    btn.textContent = "✓ Copied";
    setTimeout(() => { btn.textContent = orig; }, 1500);
  };
}

// Generate Print-Ready PDF Report for Active Landscape Project (Sorted by Date, then Quadrat Name)
App.generateProjectReport = function () {
  if (App.commitActiveProject) App.commitActiveProject();
  const proj = App.getActiveProject ? App.getActiveProject() : {
    name: "Landscape Project",
    planImg: $("planImg") ? $("planImg").src : "",
    quadrats: App.quadrats || [],
    records: App.records || {},
    customDates: App.customDates || [],
    plantAssignments: App.plantAssignments || {}
  };

  const catalog = App.plantCatalog || [];
  const quadrats = [...(proj.quadrats || [])].sort((a, b) =>
    a.id.localeCompare(b.id, undefined, { numeric: true, sensitivity: "base" })
  );

  const dateSet = new Set(proj.customDates || []);
  Object.values(proj.records || {}).forEach(list => {
    (list || []).forEach(r => { if (r && r.date) dateSet.add(r.date); });
  });
  Object.values(proj.plantAssignments || {}).forEach(byDate => {
    Object.keys(byDate || {}).forEach(d => { if (d) dateSet.add(d); });
  });
  const sortedDates = Array.from(dateSet).sort();

  const esc = s => String(s || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");

  let sectionsHtml = "";
  if (sortedDates.length === 0 || quadrats.length === 0) {
    sectionsHtml = `<p style="color:#64748b;font-style:italic;padding:20px 0;">No survey dates or quadrats recorded in this project yet.</p>`;
  } else {
    sortedDates.forEach(dateStr => {
      let quadratCardsHtml = "";
      quadrats.forEach(q => {
        const recsForDate = (proj.records?.[q.id] || []).filter(r => r.date === dateStr);
        const assignedIds = proj.plantAssignments?.[q.id]?.[dateStr] || [];
        if (recsForDate.length === 0 && assignedIds.length === 0) return;

        const qTitle = q.label && q.label !== q.id ? `${esc(q.id)} (${esc(q.label)})` : esc(q.id);
        const mediaHtml = recsForDate.length > 0
          ? recsForDate.map(rec => {
              const imgSrc = App.resolvePhotoUrl ? App.resolvePhotoUrl(rec, 0) : (rec.file || "");
              const noteText = rec.notes ? `<div class="obs-note"><b>Notes:</b> ${esc(rec.notes)}</div>` : "";
              const fileCap = rec.file ? `<div class="obs-cap">File: ${esc(rec.file)}</div>` : "";
              return `<div class="obs-photo-wrap"><img src="${esc(imgSrc)}" alt="${qTitle}" referrerpolicy="no-referrer" />${fileCap}${noteText}</div>`;
            }).join("")
          : `<div class="obs-empty-photo">No photo recorded on ${esc(dateStr)}</div>`;

        const plantTableHtml = assignedIds.length > 0
          ? `<table class="plant-tbl"><thead><tr><th style="width:76px;">Plant #</th><th>Assigned Species / Description</th></tr></thead><tbody>` +
            assignedIds.map(pid => {
              const found = catalog.find(p => p.id === pid);
              return `<tr><td class="col-num">#${esc(pid)}</td><td class="col-desc">${esc(found ? found.desc : "(Not in CSV catalog)")}</td></tr>`;
            }).join("") + `</tbody></table>`
          : `<div class="obs-empty-plants">No plants assigned for this date.</div>`;

        quadratCardsHtml += `
          <div class="quadrat-block">
            <div class="quadrat-hdr">
              <span class="q-name">${qTitle}</span>
              <span class="q-meta">Date: ${esc(dateStr)} · ${assignedIds.length} plant${assignedIds.length === 1 ? "" : "s"}</span>
            </div>
            <div class="quadrat-grid">
              <div class="quadrat-media">${mediaHtml}</div>
              <div class="quadrat-plants">${plantTableHtml}</div>
            </div>
          </div>`;
      });

      if (quadratCardsHtml) {
        sectionsHtml += `<section class="date-section"><div class="date-banner">Survey Date: ${esc(dateStr)}</div>${quadratCardsHtml}</section>`;
      }
    });
  }
  App._openReportWindow(proj, quadrats.length, sortedDates.length, sectionsHtml, esc);
};

App._openReportWindow = function (proj, qTotal, dTotal, sectionsHtml, esc) {
  const qOverlays = (proj.quadrats || []).map(q => {
    const rot = Number(q.rot) || 0;
    return `<div class="rpt-qbox" style="left:${q.x}%;top:${q.y}%;width:${q.w}%;height:${q.h}%;transform:rotate(${rot}deg);">${esc(q.id)}</div>`;
  }).join("");

  const planBlock = proj.planImg && !proj.planImg.includes("Click+%22")
    ? `<div class="plan-overview">
         <div class="sec-label">Landscape Site Plan (${(proj.quadrats || []).length} Quadrats Marked)</div>
         <div class="plan-stage-wrap">
           <div class="plan-stage">
             <img src="${esc(proj.planImg)}" alt="Landscape Plan" />
             <div class="plan-qlayer">${qOverlays}</div>
           </div>
         </div>
       </div>`
    : "";

  const reportDoc = `<!DOCTYPE html>
<html lang="en"><head><meta charset="UTF-8" /><title>${esc(proj.name)} — Observation Report</title>
<style>
  * { box-sizing: border-box; -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; }
  body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; color: #0f172a; background: #fff; margin: 0; padding: 24px 32px; font-size: 12px; line-height: 1.45; }
  .no-print-bar { display: flex; justify-content: space-between; align-items: center; background: #f1f5f9; border: 1px solid #cbd5e1; border-radius: 10px; padding: 10px 16px; margin-bottom: 20px; }
  .print-btn { background: #059669; color: #fff; border: none; border-radius: 8px; padding: 8px 16px; font-size: 13px; font-weight: 700; cursor: pointer; }
  .report-header { border-bottom: 2px solid #0f172a; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-end; }
  .report-header h1 { margin: 0 0 4px 0; font-size: 22px; }
  .report-sub { color: #475569; font-size: 12px; }
  .plan-overview { margin-bottom: 22px; border: 1px solid #cbd5e1; border-radius: 10px; padding: 12px; background: #f8fafc; page-break-inside: avoid; }
  .sec-label { font-weight: 700; font-size: 11px; text-transform: uppercase; letter-spacing: 0.04em; color: #475569; margin-bottom: 8px; }
  .plan-stage-wrap { text-align: center; }
  .plan-stage { position: relative; display: inline-block; max-width: 100%; line-height: 0; }
  .plan-stage img { max-width: 100%; max-height: 340px; width: auto; height: auto; display: block; border-radius: 6px; }
  .plan-qlayer { position: absolute; inset: 0; pointer-events: none; }
  .rpt-qbox {
    position: absolute;
    border: 2px solid #059669;
    background: rgba(16, 185, 129, 0.24);
    color: #064e3b;
    font-size: 9px;
    font-weight: 800;
    line-height: 1;
    display: flex;
    align-items: center;
    justify-content: center;
    text-shadow: 0 0 3px #ffffff, 0 0 3px #ffffff;
    transform-origin: center center;
    box-sizing: border-box;
  }
  .date-section { margin-bottom: 24px; }
  .date-banner { background: #0f172a; color: #fff; font-size: 14px; font-weight: 700; padding: 7px 14px; border-radius: 8px; margin-bottom: 12px; page-break-after: avoid; }
  .quadrat-block { border: 1px solid #cbd5e1; border-radius: 10px; margin-bottom: 14px; overflow: hidden; page-break-inside: avoid; }
  .quadrat-hdr { background: #ecfdf5; border-bottom: 1px solid #a7f3d0; padding: 7px 12px; display: flex; justify-content: space-between; align-items: center; }
  .q-name { font-weight: 800; font-size: 13px; color: #065f46; }
  .q-meta { font-size: 11px; font-weight: 600; color: #047857; }
  .quadrat-grid { display: grid; grid-template-columns: 240px 1fr; gap: 14px; padding: 12px; align-items: start; }
  .obs-photo-wrap img { width: 100%; max-height: 210px; object-fit: cover; border-radius: 6px; border: 1px solid #cbd5e1; display: block; }
  .obs-cap { font-size: 10px; color: #64748b; margin-top: 4px; word-break: break-all; }
  .obs-note { margin-top: 6px; padding: 6px 8px; background: #f8fafc; border-left: 3px solid #10b981; font-size: 11px; }
  .obs-empty-photo, .obs-empty-plants { padding: 16px; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 6px; color: #64748b; font-style: italic; text-align: center; }
  .plant-tbl { width: 100%; border-collapse: collapse; font-size: 11.5px; }
  .plant-tbl th { background: #f1f5f9; color: #334155; text-align: left; padding: 6px 10px; border-bottom: 1.5px solid #cbd5e1; font-size: 11px; text-transform: uppercase; }
  .plant-tbl td { padding: 5px 10px; border-bottom: 1px solid #e2e8f0; }
  .plant-tbl tr:nth-child(even) td { background: #f8fafc; }
  .col-num { font-weight: 700; color: #059669; white-space: nowrap; }
  @media print { .no-print-bar { display: none !important; } body { padding: 0; } }
</style></head><body>
  <div class="no-print-bar">
    <span><b>PDF Report Preview</b> — Sorted by Survey Date, then Quadrat Name</span>
    <button class="print-btn" onclick="window.print()">🖨️ Save as PDF / Print</button>
  </div>
  <div class="report-header">
    <div><h1>${esc(proj.name)}</h1><div class="report-sub">Quadrat Observation &amp; Vegetation Survey Report</div></div>
    <div class="report-sub" style="text-align:right;">
      <div><b>Total Quadrats:</b> ${qTotal}</div><div><b>Survey Dates:</b> ${dTotal}</div><div><b>Generated:</b> ${new Date().toLocaleDateString()}</div>
    </div>
  </div>
  ${planBlock}${sectionsHtml}
  <script>window.onload = () => setTimeout(() => window.print(), 450);</script>
</body></html>`;

  const win = window.open("", "_blank");
  if (!win) return alert("Pop-up blocked! Please allow pop-ups for localhost:8000 to generate the PDF report.");
  win.document.open();
  win.document.write(reportDoc);
  win.document.close();
};

if ($("genReportBtn")) $("genReportBtn").onclick = () => App.generateProjectReport();

// Phone Mode Toggle & Auto-Detection (Map Shown + Right Panel Hidden by Default & Expandable Downwards)
function expandPhoneInspector() {
  if (!document.body.classList.contains("phone-mode")) return;
  document.body.classList.remove("phone-inspector-hidden");
  updatePhoneInspectorBar();
  const rightSec = $("rightSection");
  if (rightSec) {
    setTimeout(() => rightSec.scrollIntoView({ behavior: "smooth", block: "start" }), 60);
  }
}

function updatePhoneInspectorBar() {
  const isHidden = document.body.classList.contains("phone-inspector-hidden");
  const lbl = $("phoneBarLabel");
  const qBadge = $("phoneBarQuadrat");
  if (lbl) {
    lbl.textContent = isHidden
      ? "▼ Expand Quadrat Inspector & Comparison"
      : "▲ Hide Quadrat Inspector";
  }
  if (qBadge) {
    qBadge.textContent = App.selId ? App.selId : "None selected";
  }
  if (!isHidden && $("sBox") && $("sBox").offsetWidth && $("imgA")) {
    $("imgA").style.width = $("sBox").offsetWidth + "px";
  }
}

function setPhoneMode(enabled) {
  document.body.classList.toggle("phone-mode", enabled);
  const btn = $("phoneModeBtn");
  if (btn) {
    btn.classList.toggle("is-active", enabled);
    btn.textContent = enabled ? "📱 Phone Mode: ON" : "📱 Phone Mode";
  }
  if (enabled) {
    // Hide right panel by default when entering Phone Mode & set map zoom to 125%
    document.body.classList.add("phone-inspector-hidden");
    if (typeof setMapZoom === "function") setMapZoom(1.25);
    const mainEl = document.querySelector("main");
    if (mainEl) {
      mainEl.classList.remove("left-collapsed", "right-collapsed");
      if (typeof updatePanelToggles === "function") updatePanelToggles();
    }
    if ($("panel")) $("panel").classList.remove("hidden");
  } else {
    document.body.classList.remove("phone-inspector-hidden");
  }
  updatePhoneInspectorBar();
}

if ($("phoneInspectorBar")) {
  $("phoneInspectorBar").onclick = () => {
    document.body.classList.toggle("phone-inspector-hidden");
    updatePhoneInspectorBar();
  };
}

if ($("phoneModeBtn")) {
  $("phoneModeBtn").onclick = () => {
    setPhoneMode(!document.body.classList.contains("phone-mode"));
  };
}

// Auto-enable Phone Mode (with right panel collapsed) on mobile/Android screens
if (window.innerWidth <= 640 || /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent) && window.innerWidth < 900) {
  setPhoneMode(true);
}

// Automatically expand inspector ONLY when user taps a quadrat (never on initial page load)
let appBootFinished = false;
window.addEventListener("load", () => {
  window.scrollTo(0, 0);
  setTimeout(() => { appBootFinished = true; }, 350);
});

(function wirePhoneAutoExpandOnPick() {
  const prevPickQ = App.pickQ;
  if (typeof prevPickQ === "function") {
    App.pickQ = function (id) {
      prevPickQ(id);
      if (appBootFinished && document.body.classList.contains("phone-mode")) {
        expandPhoneInspector();
      }
    };
  }
})();

// Native Touch Drag Support for Comparison Wipe Slider (#sBox & #hdl) on Android/iOS
(function enableTouchWipeSlider() {
  const sBox = $("sBox");
  const ovBox = $("ovBox");
  const hdl = $("hdl");
  if (!sBox || !ovBox || !hdl) return;

  let wiping = false;

  function moveWipeTo(clientX) {
    const rect = sBox.getBoundingClientRect();
    if (!rect.width) return;
    const pct = Math.max(0, Math.min(100, ((clientX - rect.left) / rect.width) * 100));
    ovBox.style.width = pct + "%";
    hdl.style.left = pct + "%";
  }

  sBox.addEventListener("touchstart", e => {
    if (e.touches.length !== 1) return;
    wiping = true;
    e.preventDefault();
    moveWipeTo(e.touches[0].clientX);
  }, { passive: false });

  window.addEventListener("touchmove", e => {
    if (!wiping || e.touches.length !== 1) return;
    e.preventDefault();
    moveWipeTo(e.touches[0].clientX);
  }, { passive: false });

  window.addEventListener("touchend", () => {
    wiping = false;
  });
})();


// Toggle top #addPhotoBtn between "+ Add Photo" and "✓ Photo added" banner
App.syncAddPhotoBanner = function () {
  const btn = $("addPhotoBtn");
  if (!btn || !App.selId) return;
  const activeDateVal = $("gDate") ? $("gDate").value : "";
  const hasPhoto = (App.records[App.selId] || []).some(r => r.date === activeDateVal);

  let badge = $("photoAddedBanner");
  if (!badge) {
    badge = document.createElement("span");
    badge.id = "photoAddedBanner";
    badge.style.cssText = "display:inline-flex;align-items:center;padding:4px 9px;border-radius:7px;font-size:11px;font-weight:700;background:#dcfce7;color:#15803d;border:1px solid #86efac;white-space:nowrap;";
    badge.textContent = "✓ Photo added";
    btn.parentNode.insertBefore(badge, btn);
  }

  btn.style.display = hasPhoto ? "none" : "inline-flex";
  badge.style.display = hasPhoto ? "inline-flex" : "none";
};


// Populate #pDate dropdown strictly from the active project's created survey dates
(function wireProjectDatesInAddPhotoModal() {
  const origOpenPhotoModal = App.openPhotoModal;
  App.openPhotoModal = function (prefillDate) {
    if (origOpenPhotoModal) origOpenPhotoModal(prefillDate);
    const pDateEl = $("pDate");
    if (!pDateEl) return;

    const projectDates = App.getAllRealDates ? App.getAllRealDates() : [];
    const activeD = prefillDate || ($("gDate") ? $("gDate").value : "");

    if (pDateEl.tagName === "SELECT") {
      pDateEl.innerHTML = "";
      if (!projectDates.length) {
        pDateEl.add(new Option("No project dates — add a date first", ""));
      } else {
        projectDates.forEach(d => {
          pDateEl.add(new Option(d, d));
        });
        if (activeD && projectDates.includes(activeD)) {
          pDateEl.value = activeD;
        }
      }
    }
  };
})();

// Persistent Photo Rotation (Saved Silently to data.js & Preserved During Drag/Pan/Zoom)
(function initPersistentPhotoRotation() {
  function getRecForSlot(slot) {
    const qId = App.selId;
    if (!qId) return null;
    const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId);
    const recs = (activeProj && activeProj.records?.[qId]) || App.records?.[qId] || [];
    const dateVal = slot === "B"
      ? ($("selB")?.value || $("cmpB")?.value || "")
      : ($("selA")?.value || $("cmpA")?.value || $("gDate")?.value || "");
    return recs.find(r => r.date === dateVal) || null;
  }

  function getRot(slot) {
    const rec = getRecForSlot(slot);
    return rec && typeof rec.rot === "number" ? rec.rot : 0;
  }

  function setRot(slot, deg) {
    const rec = getRecForSlot(slot);
    if (!rec) return;
    const norm = ((deg % 360) + 360) % 360;
    if (norm === 0) delete rec.rot;
    else rec.rot = norm;
    if (App.silentSaveProjects) App.silentSaveProjects();
  }

  // Ensure transform string on an image always includes its saved rotate(deg) without infinite observer loops
  function enforceRotationOnEl(el, deg) {
    if (!el) return;
    el.style.transformOrigin = "center center";
    const cur = el.style.transform || "";
    const withoutRot = cur.replace(/\s*rotate\([^)]*\)/g, "").trim();
    const target = `${withoutRot} rotate(${deg}deg)`.trim();
    if (cur !== target) {
      el.style.transform = target;
    }
  }

  App.applySavedPhotoRotations = function () {
    const rotA = getRot("A");
    const rotB = getRot("B");
    enforceRotationOnEl($("imgA"), rotA);
    enforceRotationOnEl($("sImgA"), rotA);
    enforceRotationOnEl($("imgB"), rotB);
    enforceRotationOnEl($("sImgB"), rotB);
  };

  // Watch style changes on all 4 viewer images so dragging/panning/zooming never strips rotate(deg)
  const obs = new MutationObserver(() => {
    App.applySavedPhotoRotations();
  });
  ["imgA", "imgB", "sImgA", "sImgB"].forEach(id => {
    if ($(id)) obs.observe($(id), { attributes: true, attributeFilter: ["style", "src"] });
  });

  function makeRotBtn(id, label, title, slot) {
    if ($(id)) return $(id);
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = id;
    btn.textContent = label;
    btn.title = title;
    btn.style.cssText = "padding:3px 7px;font-size:11px;font-weight:700;border-radius:6px;margin-left:4px;cursor:pointer;display:inline-flex;align-items:center;";
    btn.onclick = e => {
      e.stopPropagation();
      setRot(slot, getRot(slot) + 90);
      App.applySavedPhotoRotations();
    };
    return btn;
  }

  // Inject rotation buttons in Side-by-Side headers & Overlay Slider bar
  const targetL = $("zInL")?.parentElement || $("cmpA")?.parentElement;
  if (targetL) {
    targetL.appendChild(makeRotBtn("dynRotL", "↻ 90°", "Rotate Left Picture 90° (Auto-Saves)", "A"));
  }
  const targetR = $("zInR")?.parentElement || $("cmpB")?.parentElement;
  if (targetR) {
    targetR.appendChild(makeRotBtn("dynRotR", "↻ 90°", "Rotate Right Picture 90° (Auto-Saves)", "B"));
  }
  const sliderBar = $("popOutBtn")?.parentElement || $("zInBtn")?.parentElement?.parentElement;
  if (sliderBar) {
    sliderBar.appendChild(makeRotBtn("dynRotSlideA", "↻ A", "Rotate Base/Left Photo (A) 90°", "A"));
    sliderBar.appendChild(makeRotBtn("dynRotSlideB", "↻ B", "Rotate Overlay/Right Photo (B) 90°", "B"));
  }

  // Re-apply saved rotations whenever comparison view redraws or dates change
  const prevDrawCmp = App.drawCmp;
  if (typeof prevDrawCmp === "function") {
    App.drawCmp = function () {
      prevDrawCmp();
      App.applySavedPhotoRotations();
    };
  }
  if ($("cmpA")) $("cmpA").addEventListener("change", () => setTimeout(App.applySavedPhotoRotations, 20));
  if ($("cmpB")) $("cmpB").addEventListener("change", () => setTimeout(App.applySavedPhotoRotations, 20));

  App.applySavedPhotoRotations();
})();

// Independent Per-Picture Sizing & Auto-Saved Scale/Pan per Quadrat & Date
(function enforceSavedPerPictureZoom() {
  if (typeof syncZoom !== "undefined") syncZoom = false;
  window.syncZoom = false;

  const syncBtn = $("syncZoomBtn");
  if (syncBtn) {
    syncBtn.textContent = "🔓 Sync: OFF";
    syncBtn.classList.remove("bg-emerald-600", "text-white");
    syncBtn.onclick = () => {
      window.syncZoom = !window.syncZoom;
      if (typeof syncZoom !== "undefined") syncZoom = window.syncZoom;
      syncBtn.textContent = window.syncZoom ? "🔗 Sync: ON" : "🔓 Sync: OFF";
    };
  }

  if (!window.viewState) {
    window.viewState = {
      slider: { z: 1, x: 0, y: 0 },
      left: { z: 1, x: 0, y: 0 },
      right: { z: 1, x: 0, y: 0 }
    };
  }

  function getActivePhotoRec(side) {
    const qId = App.selId;
    if (!qId) return null;
    const recs = App.records?.[qId] || [];
    const dateVal = side === "right"
      ? ($("cmpB") ? $("cmpB").value : "")
      : ($("cmpA") && $("cmpA").value ? $("cmpA").value : ($("gDate") ? $("gDate").value : ""));
    return recs.find(r => r.date === dateVal) || null;
  }

  let saveZoomTimer = null;
  function scheduleSilentZoomSave() {
    clearTimeout(saveZoomTimer);
    saveZoomTimer = setTimeout(() => {
      if (App.silentSaveProjects) App.silentSaveProjects();
    }, 350);
  }

  function commitSideScaleToRecord(side) {
    const rec = getActivePhotoRec(side);
    const st = window.viewState[side];
    if (!rec || !st) return;
    if (st.z === 1 && st.x === 0 && st.y === 0) {
      delete rec.zoom;
      delete rec.panX;
      delete rec.panY;
    } else {
      rec.zoom = st.z;
      rec.panX = Math.round(st.x);
      rec.panY = Math.round(st.y);
    }
    scheduleSilentZoomSave();
  }

  function applyIndependentZooms() {
    const l = window.viewState.left;
    const r = window.viewState.right;

    if ($("imgA")) $("imgA").style.transform = `translate(${l.x}px, ${l.y}px) scale(${l.z})`;
    if ($("imgB")) $("imgB").style.transform = `translate(${r.x}px, ${r.y}px) scale(${r.z})`;
    if ($("sImgA")) $("sImgA").style.transform = `translate(${l.x}px, ${l.y}px) scale(${l.z})`;
    if ($("sImgB")) $("sImgB").style.transform = `translate(${r.x}px, ${r.y}px) scale(${r.z})`;

    if ($("zResL")) $("zResL").textContent = Math.round(l.z * 100) + "%";
    if ($("zResR")) $("zResR").textContent = Math.round(r.z * 100) + "%";
    if ($("zResetBtn")) $("zResetBtn").textContent = `${Math.round(l.z * 100)}% | ${Math.round(r.z * 100)}%`;

    if (App.applySavedPhotoRotations) App.applySavedPhotoRotations();
  }

  App.loadSavedPhotoScales = function () {
    ["left", "right"].forEach(side => {
      const rec = getActivePhotoRec(side);
      const st = window.viewState[side];
      const hasSaved = rec && typeof rec.zoom === "number" && rec.zoom > 0;
      st.z = hasSaved ? rec.zoom : 1;
      st.x = (hasSaved && typeof rec.panX === "number") ? rec.panX : 0;
      st.y = (hasSaved && typeof rec.panY === "number") ? rec.panY : 0;
    });
    window.viewState.slider = { ...window.viewState.left };
    if (App.applyAllUnifiedTransforms) App.applyAllUnifiedTransforms();
    else applyIndependentZooms();
  };

  function stepSideZoom(side, delta, reset = false) {
    const targets = window.syncZoom ? ["left", "right"] : [side];
    targets.forEach(k => {
      const st = window.viewState[k];
      if (reset) {
        st.z = 1;
        st.x = 0;
        st.y = 0;
      } else {
        st.z = Math.max(0.25, Math.min(6, +(st.z + delta).toFixed(2)));
      }
      commitSideScaleToRecord(k);
    });
    applyIndependentZooms();
  }

  // Bind Left-only and Right-only zoom buttons
  if ($("zOutL")) $("zOutL").onclick = e => { e.stopPropagation(); stepSideZoom("left", -0.2); };
  if ($("zInL")) $("zInL").onclick = e => { e.stopPropagation(); stepSideZoom("left", 0.2); };
  if ($("zResL")) $("zResL").onclick = e => { e.stopPropagation(); stepSideZoom("left", 0, true); };

  if ($("zOutR")) $("zOutR").onclick = e => { e.stopPropagation(); stepSideZoom("right", -0.2); };
  if ($("zInR")) $("zInR").onclick = e => { e.stopPropagation(); stepSideZoom("right", 0.2); };
  if ($("zResR")) $("zResR").onclick = e => { e.stopPropagation(); stepSideZoom("right", 0, true); };

  // Wheel zoom over Left (#sBoxL) or Right (#sBoxR) saves that picture's scale automatically
  if ($("sBoxL")) {
    $("sBoxL").onwheel = e => {
      e.preventDefault();
      stepSideZoom("left", e.deltaY < 0 ? 0.15 : -0.15);
    };
  }
  if ($("sBoxR")) {
    $("sBoxR").onwheel = e => {
      e.preventDefault();
      stepSideZoom("right", e.deltaY < 0 ? 0.15 : -0.15);
    };
  }

  // Independent drag-to-pan on Left (#sBoxL) & Right (#sBoxR) that preserves rotation and auto-saves panX/panY
  function wireSidePan(boxId, side) {
    const box = $(boxId);
    if (!box) return;
    box.onmousedown = e => {
      if (e.button !== 0) return;
      e.preventDefault();
      const st = window.viewState[side];
      const startX = e.clientX - st.x;
      const startY = e.clientY - st.y;
      window.onmousemove = ev => {
        st.x = ev.clientX - startX;
        st.y = ev.clientY - startY;
        applyIndependentZooms();
      };
      window.onmouseup = () => {
        window.onmousemove = null;
        window.onmouseup = null;
        commitSideScaleToRecord(side);
      };
    };
  }
  wireSidePan("sBoxL", "left");
  wireSidePan("sBoxR", "right");

  if ($("zOutBtn")) $("zOutBtn").onclick = () => stepSideZoom("left", -0.2);
  if ($("zInBtn")) $("zInBtn").onclick = () => stepSideZoom("left", 0.2);
  if ($("zResetBtn")) {
    $("zResetBtn").onclick = () => {
      stepSideZoom("left", 0, true);
      stepSideZoom("right", 0, true);
    };
  }

  // Reload saved scale & pan whenever switching quadrats or comparison dates
  const prevDrawCmpScale = App.drawCmp;
  if (typeof prevDrawCmpScale === "function") {
    App.drawCmp = function () {
      prevDrawCmpScale();
      App.loadSavedPhotoScales();
    };
  }
  if ($("cmpA")) $("cmpA").addEventListener("change", () => setTimeout(App.loadSavedPhotoScales, 20));
  if ($("cmpB")) $("cmpB").addEventListener("change", () => setTimeout(App.loadSavedPhotoScales, 20));

  App.loadSavedPhotoScales();
})();

// Re-apply saved per-picture scale, pan, and rotation after new image src finishes loading
(function preserveScaleAfterImageLoad() {
  ["imgA", "imgB", "sImgA", "sImgB"].forEach(id => {
    const img = $(id);
    if (!img) return;
    img.addEventListener("load", () => {
      if (App.loadSavedPhotoScales) App.loadSavedPhotoScales();
      if (App.applySavedPhotoRotations) App.applySavedPhotoRotations();
    });
  });

  // Also ensure switching between Slider and Side-by-Side tabs preserves the saved scales
  ["tabSlide", "tabSide"].forEach(tabId => {
    const tab = $(tabId);
    if (!tab) return;
    tab.addEventListener("click", () => {
      setTimeout(() => {
        if (App.loadSavedPhotoScales) App.loadSavedPhotoScales();
        if (App.applySavedPhotoRotations) App.applySavedPhotoRotations();
      }, 20);
    });
  });
})();

// Unify Side-by-Side Dragging so Old Pan Handlers Cannot Reset Picture Size
(function unifySideBySideDragAndScale() {
  function attachCleanDrag(boxId, imgId, side) {
    const oldBox = $(boxId);
    if (!oldBox) return;

    // Clone node to strip any legacy addEventListener("mousedown") handlers that overwrite scale
    const cleanBox = oldBox.cloneNode(true);
    oldBox.parentNode.replaceChild(cleanBox, oldBox);

    const img = $(imgId);
    if (img) {
      img.addEventListener("load", () => {
        if (App.loadSavedPhotoScales) App.loadSavedPhotoScales();
        if (App.applySavedPhotoRotations) App.applySavedPhotoRotations();
      });
    }

    cleanBox.onwheel = e => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.15 : -0.15;
      const targets = window.syncZoom ? ["left", "right"] : [side];
      targets.forEach(k => {
        const st = window.viewState[k];
        st.z = Math.max(0.25, Math.min(6, +(st.z + delta).toFixed(2)));
      });
      if (App.applyAllUnifiedTransforms) App.applyAllUnifiedTransforms();
      if (App.commitAllScales) App.commitAllScales();
    };

    cleanBox.onmousedown = e => {
      if (e.button !== 0) return;
      e.preventDefault();
      const st = window.viewState[side];
      const startX = e.clientX - st.x;
      const startY = e.clientY - st.y;

      const onMove = ev => {
        st.x = ev.clientX - startX;
        st.y = ev.clientY - startY;
        if (App.applyAllUnifiedTransforms) App.applyAllUnifiedTransforms();
      };

      const onUp = () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
        if (App.commitAllScales) App.commitAllScales();
      };

      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
    };
  }

  App.applyAllUnifiedTransforms = function () {
    const l = window.viewState.left;
    const r = window.viewState.right;

    if ($("sImgA")) $("sImgA").style.transform = `translate(${l.x}px, ${l.y}px) scale(${l.z})`;
    if ($("sImgB")) $("sImgB").style.transform = `translate(${r.x}px, ${r.y}px) scale(${r.z})`;
    if ($("imgA")) $("imgA").style.transform = `translate(${l.x}px, ${l.y}px) scale(${l.z})`;
    if ($("imgB")) $("imgB").style.transform = `translate(${r.x}px, ${r.y}px) scale(${r.z})`;

    if ($("zResL")) $("zResL").textContent = Math.round(l.z * 100) + "%";
    if ($("zResR")) $("zResR").textContent = Math.round(r.z * 100) + "%";
    if ($("zResetBtn")) $("zResetBtn").textContent = `${Math.round(l.z * 100)}% | ${Math.round(r.z * 100)}%`;

    if (App.applySavedPhotoRotations) App.applySavedPhotoRotations();
  };

  App.commitAllScales = function () {
    ["left", "right"].forEach(side => {
      const qId = App.selId;
      if (!qId) return;
      const recs = App.records?.[qId] || [];
      const dateVal = side === "right"
        ? ($("cmpB") ? $("cmpB").value : "")
        : ($("cmpA") && $("cmpA").value ? $("cmpA").value : ($("gDate") ? $("gDate").value : ""));
      const rec = recs.find(r => r.date === dateVal);
      const st = window.viewState[side];
      if (!rec || !st) return;

      if (st.z === 1 && st.x === 0 && st.y === 0) {
        delete rec.zoom;
        delete rec.panX;
        delete rec.panY;
      } else {
        rec.zoom = st.z;
        rec.panX = Math.round(st.x);
        rec.panY = Math.round(st.y);
      }
    });
    if (App.silentSaveProjects) App.silentSaveProjects();
  };

  attachCleanDrag("sBoxL", "sImgA", "left");
  attachCleanDrag("sBoxR", "sImgB", "right");
  if (App.loadSavedPhotoScales) App.loadSavedPhotoScales();
})();

// Direct Mouse & Touch Drag Handler for #sBoxL/#sImgA and #sBoxR/#sImgB (Preserves Scale & Rotation)
(function enableDirectSideDrag() {
  function bindBoxDrag(boxId, imgId, side) {
    const box = $(boxId);
    const img = $(imgId);
    if (!box) return;
    if (img) img.draggable = false;

    let dragging = false;
    let startX = 0, startY = 0;

    function startDrag(clientX, clientY) {
      dragging = true;
      const st = window.viewState[side];
      startX = clientX - st.x;
      startY = clientY - st.y;
    }

    function moveDrag(clientX, clientY) {
      if (!dragging) return;
      const st = window.viewState[side];
      st.x = clientX - startX;
      st.y = clientY - startY;
      if (App.applyAllUnifiedTransforms) App.applyAllUnifiedTransforms();
    }

    function endDrag() {
      if (!dragging) return;
      dragging = false;
      if (App.commitAllScales) App.commitAllScales();
    }

    box.addEventListener("mousedown", e => {
      if (e.button !== 0) return;
      e.preventDefault();
      startDrag(e.clientX, e.clientY);
    });
    window.addEventListener("mousemove", e => moveDrag(e.clientX, e.clientY));
    window.addEventListener("mouseup", endDrag);

    box.addEventListener("touchstart", e => {
      if (e.touches.length !== 1) return;
      e.preventDefault();
      startDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });
    window.addEventListener("touchmove", e => {
      if (!dragging || e.touches.length !== 1) return;
      e.preventDefault();
      moveDrag(e.touches[0].clientX, e.touches[0].clientY);
    }, { passive: false });
    window.addEventListener("touchend", endDrag);
  }

  bindBoxDrag("sBoxL", "sImgA", "left");
  bindBoxDrag("sBoxR", "sImgB", "right");
})();

// Guaranteed Direct Drag-to-Pan via #sImgA.parentElement & #sImgB.parentElement
(function bindDragDirectlyOnSideImages() {
  function attachToImgParent(imgId, side) {
    const img = $(imgId);
    if (!img || !img.parentElement) return;
    const box = img.parentElement;

    img.draggable = false;
    img.ondragstart = e => { e.preventDefault(); return false; };
    box.style.cursor = "grab";
    box.style.overflow = "hidden";
    box.style.touchAction = "none";

    let dragging = false;
    let startX = 0, startY = 0;

    box.addEventListener("mousedown", e => {
      if (e.button !== 0) return;
      e.preventDefault();
      e.stopPropagation();
      dragging = true;
      box.style.cursor = "grabbing";
      const st = window.viewState[side];
      startX = e.clientX - st.x;
      startY = e.clientY - st.y;
    });

    window.addEventListener("mousemove", e => {
      if (!dragging) return;
      const st = window.viewState[side];
      st.x = e.clientX - startX;
      st.y = e.clientY - startY;
      if (App.applyAllUnifiedTransforms) App.applyAllUnifiedTransforms();
    });

    window.addEventListener("mouseup", () => {
      if (!dragging) return;
      dragging = false;
      box.style.cursor = "grab";
      if (App.commitAllScales) App.commitAllScales();
    });

    box.addEventListener("touchstart", e => {
      if (e.touches.length !== 1) return;
      e.preventDefault();
      dragging = true;
      const st = window.viewState[side];
      startX = e.touches[0].clientX - st.x;
      startY = e.touches[0].clientY - st.y;
    }, { passive: false });

    window.addEventListener("touchmove", e => {
      if (!dragging || e.touches.length !== 1) return;
      e.preventDefault();
      const st = window.viewState[side];
      st.x = e.touches[0].clientX - startX;
      st.y = e.touches[0].clientY - startY;
      if (App.applyAllUnifiedTransforms) App.applyAllUnifiedTransforms();
    }, { passive: false });

    window.addEventListener("touchend", () => {
      if (!dragging) return;
      dragging = false;
      if (App.commitAllScales) App.commitAllScales();
    });

    box.addEventListener("wheel", e => {
      e.preventDefault();
      const delta = e.deltaY < 0 ? 0.15 : -0.15;
      const targets = window.syncZoom ? ["left", "right"] : [side];
      targets.forEach(k => {
        const st = window.viewState[k];
        st.z = Math.max(0.25, Math.min(6, +(st.z + delta).toFixed(2)));
      });
      if (App.applyAllUnifiedTransforms) App.applyAllUnifiedTransforms();
      if (App.commitAllScales) App.commitAllScales();
    }, { passive: false });
  }

  attachToImgParent("sImgA", "left");
  attachToImgParent("sImgB", "right");
})();

// Reliable Per-Date Photo Lookup Using #selA / #selB & dateFolders + Distinct Dates
(function initStrictDateComparison() {
  function resolveProjectPhotoUrl(rec) {
    if (!rec) return "";
    const val = (rec.file || rec.id || "").trim();
    if (!val) return "";
    if (val.startsWith("data:") || val.startsWith("http://") || val.startsWith("https://")) {
      return val;
    }
    if (/^[a-zA-Z0-9_-]{25,55}$/.test(val) && !val.includes(".")) {
      return `https://googleusercontent.com{val}=w1200`;
    }
    const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId) || {};
    const allDateFolders = Object.assign(
      {},
      (window.PROJECT_DATA && window.PROJECT_DATA.dateFolders) || {},
      activeProj.dateFolders || {},
      App.dateFolders || {}
    );
    const folder = (rec.folder || allDateFolders[rec.date] || "").replace(/^\.?\//, "").replace(/\/+$/, "");
    const cleanVal = val.replace(/^\.?\//, "");
    return cleanVal.includes("/") || !folder ? cleanVal : `${folder}/${cleanVal}`;
  }

  function applyImageToSlot(el, resolvedUrl) {
    if (!el) return;
    if (!resolvedUrl || resolvedUrl.startsWith("data:image/svg+xml")) {
      el.removeAttribute("src");
      el.classList.add("is-empty-frame");
      if (el.parentElement) el.parentElement.classList.add("empty-photo-box");
      return;
    }

    el.classList.remove("is-empty-frame");
    if (el.parentElement) el.parentElement.classList.remove("empty-photo-box");

    const cleanOrig = resolvedUrl.replace(/^\.?\//, "").replace(/^(web_photos\/)+/, "");
    const isRemoteOrData = cleanOrig.startsWith("http://") || cleanOrig.startsWith("https://") || cleanOrig.startsWith("data:");
    const preferredUrl = isRemoteOrData ? cleanOrig : ("web_photos/" + cleanOrig);

    el.dataset.origUrl = cleanOrig;
    el.dataset.triedFallback = "";
    el.src = preferredUrl;
  }

  ["imgA", "imgB", "sImgA", "sImgB"].forEach(id => {
    const el = $(id);
    if (!el) return;
    el.addEventListener("error", () => {
      const orig = el.dataset.origUrl || "";
      if (orig && !el.dataset.triedFallback) {
        el.dataset.triedFallback = "1";
        el.src = orig;
      } else {
        el.removeAttribute("src");
        el.classList.add("is-empty-frame");
        if (el.parentElement) el.parentElement.classList.add("empty-photo-box");
      }
    });
  });

  function populateDistinctProjectDates() {
    const selA = $("selA");
    const selB = $("selB");
    if (!selA || !selB) return;

    const allDates = App.getAllRealDates ? App.getAllRealDates() : [];
    const activeDate = ($("gDate") && $("gDate").value && $("gDate").value !== "No dates")
      ? $("gDate").value
      : (allDates[0] || "");

    const prevA = selA.value;
    const prevB = selB.value;

    selA.innerHTML = "";
    allDates.forEach(d => selA.add(new Option(d, d)));
    if (activeDate && allDates.includes(activeDate)) {
      selA.value = activeDate;
    } else if (prevA && allDates.includes(prevA)) {
      selA.value = prevA;
    }

    const chosenA = selA.value;
    const otherDates = allDates.filter(d => d !== chosenA);
    selB.innerHTML = "";
    if (otherDates.length === 0) {
      selB.add(new Option("— No other date —", ""));
      selB.value = "";
    } else {
      otherDates.forEach(d => selB.add(new Option(d, d)));
      if (prevB && otherDates.includes(prevB)) {
        selB.value = prevB;
      } else {
        selB.value = otherDates[otherDates.length - 1];
      }
    }
  }

  App.renderStrictComparisonSlots = function () {
    const qId = App.selId;
    const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId) || {};
    const pdProj = (window.PROJECT_DATA?.projects || []).find(p => p.id === App.activeProjectId) || window.PROJECT_DATA || {};
    // Merge all records across App.records, activeProj.records, and PROJECT_DATA.records so all survey dates are always present
    const byDate = {};
    [
      ...(window.PROJECT_DATA?.records?.[qId] || []),
      ...(pdProj.records?.[qId] || []),
      ...(activeProj.records?.[qId] || []),
      ...(App.records?.[qId] || [])
    ].forEach(r => {
      if (r && r.date) byDate[r.date] = Object.assign({}, byDate[r.date] || {}, r);
    });
    const recs = Object.values(byDate);
    const dateA = $("selA") ? $("selA").value : "";
    const dateB = $("selB") ? $("selB").value : "";

    const recA = dateA ? recs.find(r => r.date === dateA) : null;
    const recB = (dateB && dateB !== dateA) ? recs.find(r => r.date === dateB) : null;

    const urlA = resolveProjectPhotoUrl(recA);
    const urlB = resolveProjectPhotoUrl(recB);

    applyImageToSlot($("imgA"), urlA);
    applyImageToSlot($("sImgA"), urlA);
    applyImageToSlot($("imgB"), urlB);
    applyImageToSlot($("sImgB"), urlB);

    if ($("bA")) $("bA").textContent = dateA || "—";
    if ($("sDateA")) $("sDateA").textContent = dateA || "—";
    if ($("bB")) $("bB").textContent = dateB || "—";
    if ($("sDateB")) $("sDateB").textContent = dateB || "—";
    if ($("sNoteA")) $("sNoteA").textContent = recA ? (recA.notes || "") : "";
    if ($("sNoteB")) $("sNoteB").textContent = recB ? (recB.notes || "") : "";
    if ($("sBox") && $("sBox").offsetWidth && $("imgA")) {
      $("imgA").style.width = $("sBox").offsetWidth + "px";
    }

    if (App.loadSavedPhotoScales) App.loadSavedPhotoScales();
    if (App.applySavedPhotoRotations) App.applySavedPhotoRotations();
  };

  App.drawCmp = function () {
    populateDistinctProjectDates();
    App.renderStrictComparisonSlots();
  };

  if ($("selA")) {
    $("selA").onchange = () => {
      const selB = $("selB");
      const allDates = App.getAllRealDates ? App.getAllRealDates() : [];
      const chosenA = $("selA").value;
      const otherDates = allDates.filter(d => d !== chosenA);
      const prevB = selB ? selB.value : "";
      if (selB) {
        selB.innerHTML = "";
        if (otherDates.length === 0) {
          selB.add(new Option("— No other date —", ""));
          selB.value = "";
        } else {
          otherDates.forEach(d => selB.add(new Option(d, d)));
          selB.value = otherDates.includes(prevB) ? prevB : otherDates[otherDates.length - 1];
        }
      }
      App.renderStrictComparisonSlots();
    };
  }

  if ($("selB")) {
    $("selB").onchange = () => App.renderStrictComparisonSlots();
  }

  if (App.selId) App.drawCmp();
})();

// Keep #imgA width locked to #sBox.offsetWidth so rotated slider overlay aligns cleanly with #imgB
(function syncSliderOverlayBounds() {
  function syncSliderWidths() {
    const sBox = $("sBox");
    const imgA = $("imgA");
    if (sBox && imgA && sBox.offsetWidth > 0) {
      imgA.style.width = sBox.offsetWidth + "px";
    }
  }

  window.addEventListener("resize", syncSliderWidths);
  if ($("tabSlide")) {
    $("tabSlide").addEventListener("click", () => setTimeout(syncSliderWidths, 20));
  }
  syncSliderWidths();
})();

// Unified Pan & Wheel Zoom for Overlay Slider (#sBox) and Side-by-Side (.side-viewport)
(function bindAllViewportsDrag() {
  function attachPan(container, side, ignoreHandle) {
    if (!container || container.dataset.panBound === "1") return;
    container.dataset.panBound = "1";

    let dragging = false;
    let startX = 0, startY = 0;

    container.addEventListener("mousedown", e => {
      if (e.button !== 0) return;
      if (ignoreHandle && (e.target.id === "hdl" || e.target.closest("#hdl"))) return;
      e.preventDefault();
      dragging = true;
      const st = window.viewState[side];
      startX = e.clientX - st.x;
      startY = e.clientY - st.y;
    });

    window.addEventListener("mousemove", e => {
      if (!dragging) return;
      const st = window.viewState[side];
      st.x = e.clientX - startX;
      st.y = e.clientY - startY;
      if (window.syncZoom && side !== "slider") {
        const other = side === "left" ? "right" : "left";
        window.viewState[other].x = st.x;
        window.viewState[other].y = st.y;
      }
      if (App.applyAllUnifiedTransforms) App.applyAllUnifiedTransforms();
    });

    window.addEventListener("mouseup", () => {
      if (!dragging) return;
      dragging = false;
      if (App.commitAllScales) App.commitAllScales();
    });
  }

  // Bind Side-by-Side viewports (.side-viewport parents of #sImgA and #sImgB)
  if ($("sImgA") && $("sImgA").parentElement) attachPan($("sImgA").parentElement, "left", false);
  if ($("sImgB") && $("sImgB").parentElement) attachPan($("sImgB").parentElement, "right", false);

  // Bind Overlay Slider viewport (#sBox, ignoring the #hdl divider handle)
  if ($("sBox")) attachPan($("sBox"), "left", true);
})();

// Ensure Overlay Slider (#ovBox & #hdl) initializes at 50% and keeps #imgA width synced to #sBox
(function ensureSliderSplitVisible() {
  function initSplit() {
    const sBox = $("sBox");
    const ovBox = $("ovBox");
    const hdl = $("hdl");
    const imgA = $("imgA");
    if (!sBox || !ovBox) return;
    if (sBox.offsetWidth > 0 && imgA) {
      imgA.style.width = sBox.offsetWidth + "px";
    }
    if (!ovBox.style.width) {
      ovBox.style.width = "50%";
      if (hdl) hdl.style.left = "50%";
    }
  }

  if ($("tabSlide")) {
    $("tabSlide").addEventListener("click", () => setTimeout(initSplit, 25));
  }
  window.addEventListener("resize", initSplit);
  initSplit();
})();

// Enable Smooth Dragging on BOTH Left (#ovBox) and Right (#sBox) Halves of Overlay Slider
(function enableBothSidesSliderDrag() {
  const sBox = $("sBox");
  const ovBox = $("ovBox");
  if (!sBox) return;

  let sliderDragging = false;
  let startX = 0, startY = 0;

  function onSliderDown(e) {
    if (e.button !== 0) return;
    if (e.target.id === "hdl" || e.target.closest("#hdl")) return;
    e.preventDefault();
    e.stopPropagation();
    sliderDragging = true;
    const st = window.viewState.left;
    startX = e.clientX - st.x;
    startY = e.clientY - st.y;
  }

  // Capture phase on both #sBox and #ovBox so clicks on the left half (#ovBox) also start panning
  sBox.addEventListener("mousedown", onSliderDown, true);
  if (ovBox) ovBox.addEventListener("mousedown", onSliderDown, true);

  window.addEventListener("mousemove", e => {
    if (!sliderDragging) return;
    const nx = e.clientX - startX;
    const ny = e.clientY - startY;
    window.viewState.left.x = nx;
    window.viewState.left.y = ny;
    window.viewState.right.x = nx;
    window.viewState.right.y = ny;
    if (App.applyAllUnifiedTransforms) App.applyAllUnifiedTransforms();
  });

  window.addEventListener("mouseup", () => {
    if (!sliderDragging) return;
    sliderDragging = false;
    if (App.commitAllScales) App.commitAllScales();
  });
})();


// Default Comparison View to Side-by-Side
(function defaultToSideBySide() {
  if (typeof setMode === "function") {
    setMode(false);
  } else {
    if ($("vSlide")) $("vSlide").classList.add("hidden");
    if ($("vSide")) $("vSide").classList.remove("hidden");
  }
})();

// Add "↺ Reset Both 100%" Button on the Same Toolbar Line
(function addResetBothButtonOnSameLine() {
  const anchorBtn = $("zInBtn") || $("zResetBtn") || $("syncZoomBtn");
  const toolbar = anchorBtn ? (anchorBtn.parentElement?.id === "activeBanner" ? anchorBtn.parentElement : anchorBtn.parentElement?.parentElement) : $("activeBanner");
  if (!toolbar || $("resetBoth100Btn")) return;

  const btn = document.createElement("button");
  btn.type = "button";
  btn.id = "resetBoth100Btn";
  btn.textContent = "↺ Reset Both 100%";
  btn.title = "Reset both Left and Right pictures to 100% scale & centered position";
  btn.style.cssText = "height:26px;padding:0 8px;font-size:11px;font-weight:700;border-radius:6px;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap;cursor:pointer;line-height:1;";

  btn.onclick = e => {
    e.stopPropagation();
    ["left", "right", "slider"].forEach(k => {
      if (window.viewState && window.viewState[k]) {
        window.viewState[k].z = 1;
        window.viewState[k].x = 0;
        window.viewState[k].y = 0;
      }
    });
    if (App.applyAllUnifiedTransforms) App.applyAllUnifiedTransforms();
    if (App.commitAllScales) App.commitAllScales();
  };

  // Place directly after the zoom control group on the same toolbar line
  const zoomGroup = $("zInBtn")?.parentElement;
  if (zoomGroup && zoomGroup.parentElement === toolbar) {
    zoomGroup.insertAdjacentElement("afterend", btn);
  } else {
    toolbar.appendChild(btn);
  }
})();


// Pass active Left (#selA) and Right (#selB) dates to Pop-Out Comparison window
(function passDatesToPopOut() {
  const popBtn = $("popOutBtn");
  if (!popBtn) return;
  popBtn.onclick = e => {
    e.preventDefault();
    e.stopPropagation();
    const q = encodeURIComponent(App.selId || "");
    const dA = encodeURIComponent($("selA")?.value || "");
    const dB = encodeURIComponent($("selB")?.value || "");
    const isSlider = $("vSlide") && !$("vSlide").classList.contains("hidden") && $("vSlide").style.display !== "none";
    const mode = isSlider ? "slider" : "side";
    window.open(`compare.html?v=1797365037&q=${q}&dA=${dA}&dB=${dB}&mode=${mode}`, "_blank", "width=1280,height=800");
  };
})();

// Per-Date "🌿 Assign Plants" Beneath Left & Right Images with Guaranteed Automatic Persistence
(function initPerDateAssignPlants() {
  window._targetAssignDate = "";

  function syncAllPlantAssignmentRefs(pMap) {
    App.plantAssignments = pMap;
    const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId);
    if (activeProj) {
      activeProj.plantAssignments = pMap;
    }
    if (window.PROJECT_DATA) {
      window.PROJECT_DATA.plantAssignments = pMap;
      if (Array.isArray(window.PROJECT_DATA.projects)) {
        const pdProj = window.PROJECT_DATA.projects.find(p => p.id === App.activeProjectId);
        if (pdProj) pdProj.plantAssignments = pMap;
      }
    }
  }

  function getPlantMap() {
    const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId);
    const pMap = (activeProj && activeProj.plantAssignments)
      || App.plantAssignments
      || (window.PROJECT_DATA && window.PROJECT_DATA.plantAssignments)
      || {};
    syncAllPlantAssignmentRefs(pMap);
    return pMap;
  }

  function getCatalog() {
    const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId);
    return (activeProj && Array.isArray(activeProj.plantCatalog) && activeProj.plantCatalog.length)
      ? activeProj.plantCatalog
      : (Array.isArray(App.plantCatalog) ? App.plantCatalog : []);
  }

  function getIdsForQuadratAndDate(qId, dateStr) {
    if (!qId || !dateStr) return [];
    const pMap = getPlantMap();
    const raw = pMap[qId] && pMap[qId][dateStr];
    return Array.isArray(raw) ? [...raw] : [];
  }

  function renderChipsForDate(containerId, dateLblId, qId, dateStr) {
    if ($(dateLblId)) $(dateLblId).textContent = dateStr || "—";
    const box = $(containerId);
    if (!box) return;
    box.innerHTML = "";

    if (!qId || !dateStr) {
      box.innerHTML = '<span class="text-[11px] text-slate-400 italic">No date selected</span>';
      return;
    }

    const assignedIds = getIdsForQuadratAndDate(qId, dateStr);
    const catalog = getCatalog();

    if (assignedIds.length === 0) {
      box.innerHTML = '<span class="text-[11px] text-slate-400 italic">None assigned for this date</span>';
      return;
    }

    assignedIds.forEach(pid => {
      const item = catalog.find(c => c.id === pid);
      const label = item ? (item.commonName || item.name || item.scientificName || pid) : pid;
      const chip = document.createElement("span");
      chip.style.cssText = "display:inline-flex;align-items:center;gap:4px;padding:2px 7px;border-radius:9999px;font-size:11px;font-weight:600;background:#ecfdf5;color:#065f46;border:1px solid #6ee7b7;";
      chip.textContent = label;
      box.appendChild(chip);
    });
  }

  App.renderPerDatePlantLists = function () {
    const qId = App.selId || "";
    const dA = $("selA") ? $("selA").value : "";
    const dB = $("selB") ? $("selB").value : "";
    renderChipsForDate("assignedPlantsListA", "pDateLblA", qId, dA);
    renderChipsForDate("assignedPlantsListB", "pDateLblB", qId, dB);
  };

  function getPlantModalEl() {
    const ctx = $("pmContext") || $("plantSearchIn");
    return ctx ? ctx.closest(".fixed, [id*='Modal'], [id*='modal']") : ($("plantModal") || $("assignPlantModal"));
  }

  function persistCheckedPlantsImmediately() {
    const qId = App.selId;
    const dStr = window._targetAssignDate || ($("selA") ? $("selA").value : "");
    if (!qId || !dStr) return;

    const modal = getPlantModalEl();
    let selected = [];
    if (typeof tempSelectedPlants !== "undefined" && tempSelectedPlants instanceof Set) {
      selected = Array.from(tempSelectedPlants);
    } else if (modal) {
      selected = Array.from(modal.querySelectorAll('input[type="checkbox"]:checked'))
        .map(cb => cb.value || cb.dataset.id || cb.dataset.plantId)
        .filter(Boolean);
    }

    const pMap = getPlantMap();
    if (!pMap[qId]) pMap[qId] = {};
    if (selected.length > 0) {
      pMap[qId][dStr] = selected;
    } else {
      delete pMap[qId][dStr];
      if (Object.keys(pMap[qId]).length === 0) delete pMap[qId];
    }

    syncAllPlantAssignmentRefs(pMap);
    App.renderPerDatePlantLists();
    if (typeof App.renderAssignedPlants === "function") App.renderAssignedPlants();
    if (typeof App.silentSaveProjects === "function") App.silentSaveProjects();
  }

  function openPlantModalForDate(targetDate) {
    const qId = App.selId;
    if (!qId) return alert("Select a quadrat first.");
    if (!targetDate) return alert("Select a survey date first.");

    window._targetAssignDate = targetDate;

    const currentIds = getIdsForQuadratAndDate(qId, targetDate);
    if (typeof tempSelectedPlants !== "undefined") {
      tempSelectedPlants = new Set(currentIds);
    }
    if ($("pmContext")) $("pmContext").textContent = `${qId} · ${targetDate}`;
    if ($("plantSearchIn")) $("plantSearchIn").value = "";
    if (typeof renderPlantModalList === "function") {
      renderPlantModalList("");
    }

    const modal = getPlantModalEl();
    if (modal) {
      modal.classList.remove("hidden");
      modal.style.display = "flex";
    }
  }

  if ($("assignPlantsBtnA")) {
    $("assignPlantsBtnA").onclick = e => {
      e.preventDefault();
      e.stopPropagation();
      openPlantModalForDate($("selA") ? $("selA").value : "");
    };
  }
  if ($("assignPlantsBtnB")) {
    $("assignPlantsBtnB").onclick = e => {
      e.preventDefault();
      e.stopPropagation();
      openPlantModalForDate($("selB") ? $("selB").value : "");
    };
  }

  const modal = getPlantModalEl();
  if (modal && !modal.dataset.strictComboAutoSave) {
    modal.dataset.strictComboAutoSave = "1";

    // Auto-save immediately on every checkbox toggle (after original listener updates tempSelectedPlants)
    modal.addEventListener("change", e => {
      if (e.target && e.target.type === "checkbox") {
        setTimeout(persistCheckedPlantsImmediately, 15);
      }
    });

    // Replace modal Save/Done button handler in capture phase so legacy #gDate save handler cannot overwrite _targetAssignDate
    modal.querySelectorAll("button").forEach(btn => {
      const txt = (btn.textContent || "").trim();
      if (/save|apply|done/i.test(txt)) {
        btn.addEventListener("click", e => {
          e.preventDefault();
          e.stopImmediatePropagation();
          persistCheckedPlantsImmediately();
          modal.classList.add("hidden");
          modal.style.display = "none";
        }, true);
      } else if (/cancel|close|✕/i.test(txt)) {
        btn.addEventListener("click", e => {
          e.preventDefault();
          e.stopImmediatePropagation();
          modal.classList.add("hidden");
          modal.style.display = "none";
        }, true);
      }
    });
  }

  const prevStrictSlots = App.renderStrictComparisonSlots;
  if (typeof prevStrictSlots === "function") {
    App.renderStrictComparisonSlots = function () {
      prevStrictSlots();
      App.renderPerDatePlantLists();
    };
  }

  App.renderPerDatePlantLists();
})();

// Add New Plant (Name + Description) Permanently to Project Plant Catalog
(function enablePermanentAddPlantWithDesc() {
  function getPlantModalEl() {
    const ctx = $("pmContext") || $("plantSearchIn");
    return ctx ? ctx.closest(".fixed, [id*='Modal'], [id*='modal']") : ($("plantModal") || $("assignPlantModal"));
  }

  function syncCatalogRefs(newCatalog) {
    App.plantCatalog = newCatalog;
    const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId);
    if (activeProj) {
      activeProj.plantCatalog = newCatalog;
    }
    if (window.PROJECT_DATA) {
      window.PROJECT_DATA.plantCatalog = newCatalog;
      if (Array.isArray(window.PROJECT_DATA.projects)) {
        const pdProj = window.PROJECT_DATA.projects.find(p => p.id === App.activeProjectId);
        if (pdProj) pdProj.plantCatalog = newCatalog;
      }
    }
  }

  function getCatalog() {
    const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId);
    const list = (activeProj && Array.isArray(activeProj.plantCatalog) && activeProj.plantCatalog.length)
      ? activeProj.plantCatalog
      : (Array.isArray(App.plantCatalog) ? App.plantCatalog : (window.PROJECT_DATA?.plantCatalog || []));
    syncCatalogRefs(list);
    return list;
  }

  const modal = getPlantModalEl();
  const searchIn = $("plantSearchIn");
  if (!modal || !searchIn) return;

  if ($("newPlantCatalogBar")) $("newPlantCatalogBar").remove();

  const bar = document.createElement("div");
  bar.id = "newPlantCatalogBar";
  bar.style.cssText = "display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:8px;padding-top:8px;border-top:1px dashed #cbd5e1;";

  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.id = "newPlantNameIn";
  nameInput.placeholder = "Plant name (e.g. Pickleweed)";
  nameInput.style.cssText = "flex:1 1 150px;min-width:130px;height:30px;padding:0 10px;font-size:12px;border-radius:6px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;";

  const descInput = document.createElement("input");
  descInput.type = "text";
  descInput.id = "newPlantDescIn";
  descInput.placeholder = "Description (e.g. Salicornia pacifica — native marsh succulent)";
  descInput.style.cssText = "flex:2 1 220px;min-width:160px;height:30px;padding:0 10px;font-size:12px;border-radius:6px;border:1px solid #cbd5e1;background:#ffffff;color:#0f172a;";

  const addBtn = document.createElement("button");
  addBtn.type = "button";
  addBtn.id = "addNewPlantPermanentBtn";
  addBtn.textContent = "+ Add Plant";
  addBtn.title = "Save new plant permanently to catalog and assign to active quadrat & date";
  addBtn.style.cssText = "height:30px;padding:0 12px;font-size:12px;font-weight:700;border-radius:6px;background:#059669;color:#ffffff;border:none;cursor:pointer;white-space:nowrap;flex-shrink:0;";

  function handleAddNewPlant() {
    const rawName = (nameInput.value || "").trim();
    const rawDesc = (descInput.value || "").trim();
    if (!rawName && !rawDesc) {
      nameInput.focus();
      return;
    }

    const displayName = rawName || rawDesc;
    const displayDesc = rawDesc || rawName;
    const catalog = getCatalog();

    let existing = catalog.find(p =>
      (p.commonName || p.name || p.id || "").trim().toLowerCase() === displayName.toLowerCase()
    );

    let targetId = "";
    if (existing) {
      targetId = existing.id;
      existing.commonName = displayName;
      existing.name = displayName;
      existing.desc = displayDesc;
      existing.description = displayDesc;
    } else {
      // Use clean readable name as ID if available (falling back to unique suffix only on collision)
      const baseId = displayName;
      targetId = catalog.some(p => p.id === baseId)
        ? `${baseId} (${Date.now().toString(36).slice(-4)})`
        : baseId;

      catalog.push({
        id: targetId,
        commonName: displayName,
        name: displayName,
        label: displayName,
        desc: displayDesc,
        description: displayDesc
      });
      syncCatalogRefs(catalog);
    }

    if (typeof tempSelectedPlants !== "undefined" && tempSelectedPlants instanceof Set) {
      tempSelectedPlants.add(targetId);
    }

    const qId = App.selId;
    const dStr = window._targetAssignDate || ($("selA") ? $("selA").value : "");
    if (qId && dStr) {
      const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId);
      const pMap = (activeProj && activeProj.plantAssignments) || App.plantAssignments || {};
      if (!pMap[qId]) pMap[qId] = {};
      const curList = Array.isArray(pMap[qId][dStr]) ? pMap[qId][dStr] : [];
      if (!curList.includes(targetId)) curList.push(targetId);
      pMap[qId][dStr] = curList;
      App.plantAssignments = pMap;
      if (activeProj) activeProj.plantAssignments = pMap;
      if (window.PROJECT_DATA) window.PROJECT_DATA.plantAssignments = pMap;
    }

    nameInput.value = "";
    descInput.value = "";
    if (typeof renderPlantModalList === "function") {
      renderPlantModalList(searchIn.value || "");
    }
    if (typeof App.renderPerDatePlantLists === "function") App.renderPerDatePlantLists();
    if (typeof App.renderAssignedPlants === "function") App.renderAssignedPlants();
    if (typeof App.silentSaveProjects === "function") App.silentSaveProjects();
  }

  addBtn.onclick = e => {
    e.preventDefault();
    e.stopPropagation();
    handleAddNewPlant();
  };

  [nameInput, descInput].forEach(inp => {
    inp.addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        e.stopPropagation();
        handleAddNewPlant();
      }
    });
  });

  bar.append(nameInput, descInput, addBtn);
  searchIn.parentElement.insertAdjacentElement("afterend", bar);
})();

// Add Red "✕" Remove Button Next to Each Plant Row (Reads Exact Plant ID from Row Cell)
(function enablePermanentDeletePlantFromCatalog() {
  function syncCatalogAndAssignments(newCatalog, removedId) {
    App.plantCatalog = newCatalog;
    const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId);
    if (activeProj) activeProj.plantCatalog = newCatalog;

    const cleanAssignments = pMap => {
      if (!pMap || typeof pMap !== "object") return;
      Object.keys(pMap).forEach(qId => {
        Object.keys(pMap[qId] || {}).forEach(dStr => {
          if (Array.isArray(pMap[qId][dStr])) {
            pMap[qId][dStr] = pMap[qId][dStr].filter(id => id !== removedId);
            if (pMap[qId][dStr].length === 0) delete pMap[qId][dStr];
          }
        });
        if (Object.keys(pMap[qId]).length === 0) delete pMap[qId];
      });
    };

    cleanAssignments(App.plantAssignments);
    if (activeProj) cleanAssignments(activeProj.plantAssignments);

    if (window.PROJECT_DATA) {
      window.PROJECT_DATA.plantCatalog = newCatalog;
      cleanAssignments(window.PROJECT_DATA.plantAssignments);
      if (Array.isArray(window.PROJECT_DATA.projects)) {
        const pdProj = window.PROJECT_DATA.projects.find(p => p.id === App.activeProjectId);
        if (pdProj) {
          pdProj.plantCatalog = newCatalog;
          cleanAssignments(pdProj.plantAssignments);
        }
      }
    }
  }

  function injectRedDeleteButtons() {
    const ctx = $("pmContext") || $("plantSearchIn");
    const modal = ctx ? ctx.closest(".fixed, [id*='Modal'], [id*='modal']") : ($("plantModal") || $("assignPlantModal"));
    if (!modal) return;

    modal.querySelectorAll("tbody tr").forEach(tr => {
      if (tr.querySelector(".del-plant-catalog-btn")) return;
      const cb = tr.querySelector('input[type="checkbox"]');
      if (!cb) return;

      // Read exact plant ID from dataset or the 2nd table column (tdId)
      const cellId = tr.children[1] ? tr.children[1].textContent.trim() : "";
      const rawCbVal = (cb.value && cb.value !== "on") ? cb.value : "";
      const pid = cb.dataset.id || cb.dataset.plantId || rawCbVal || cellId;
      if (!pid) return;

      const tdDel = document.createElement("td");
      tdDel.style.cssText = "text-align:right;padding:4px 6px;width:28px;";

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "del-plant-catalog-btn";
      delBtn.textContent = "✕";
      delBtn.title = `Permanently remove "${pid}" from the plant catalog`;
      delBtn.style.cssText = "width:22px;height:22px;padding:0;border-radius:5px;border:1px solid #fecdd3;background:#fff1f2;color:#e11d48;font-size:11px;font-weight:800;line-height:1;display:inline-flex;align-items:center;justify-content:center;cursor:pointer;";
      delBtn.onmouseover = () => { delBtn.style.background = "#ffe4e6"; };
      delBtn.onmouseout = () => { delBtn.style.background = "#fff1f2"; };

      delBtn.onclick = e => {
        e.preventDefault();
        e.stopPropagation();
        if (!confirm(`Permanently remove "${pid}" from the plant catalog?`)) return;

        const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId);
        const curList = (activeProj && Array.isArray(activeProj.plantCatalog) && activeProj.plantCatalog.length)
          ? activeProj.plantCatalog
          : (Array.isArray(App.plantCatalog) ? App.plantCatalog : (window.PROJECT_DATA?.plantCatalog || []));

        const updatedList = curList.filter(item =>
          item.id !== pid && (item.commonName || item.name || "") !== pid
        );

        if (typeof tempSelectedPlants !== "undefined" && tempSelectedPlants instanceof Set) {
          tempSelectedPlants.delete(pid);
        }

        syncCatalogAndAssignments(updatedList, pid);

        if (typeof renderPlantModalList === "function") {
          renderPlantModalList($("plantSearchIn") ? $("plantSearchIn").value : "");
        }
        if (typeof App.renderPerDatePlantLists === "function") App.renderPerDatePlantLists();
        if (typeof App.renderAssignedPlants === "function") App.renderAssignedPlants();
        if (typeof App.silentSaveProjects === "function") App.silentSaveProjects();
      };

      tdDel.appendChild(delBtn);
      tr.appendChild(tdDel);
    });
  }

  if (typeof renderPlantModalList === "function") {
    const origRender = renderPlantModalList;
    renderPlantModalList = function (filterText) {
      origRender(filterText);
      injectRedDeleteButtons();
    };
  }

  const ctx = $("pmContext") || $("plantSearchIn");
  const modal = ctx ? ctx.closest(".fixed, [id*='Modal'], [id*='modal']") : ($("plantModal") || $("assignPlantModal"));
  if (modal) {
    new MutationObserver(() => injectRedDeleteButtons()).observe(modal, { childList: true, subtree: true });
    injectRedDeleteButtons();
  }
})();

// Automatically Bake Full "folder/filename" Paths Into Photo Records When Selecting a New Folder or Adding Photos
(function autoBakeFolderPathsOnSave() {
  function bakeAllRecordsInMemory() {
    const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId);
    const allDateFolders = Object.assign(
      {},
      (window.PROJECT_DATA && window.PROJECT_DATA.dateFolders) || {},
      (activeProj && activeProj.dateFolders) || {},
      App.dateFolders || {}
    );

    const bakeMap = recMap => {
      if (!recMap || typeof recMap !== "object") return;
      Object.values(recMap).forEach(recs => {
        (recs || []).forEach(r => {
          const val = (r.file || r.id || "").trim();
          if (!val || val.startsWith("http://") || val.startsWith("https://") || val.startsWith("data:")) return;
          const folder = (r.folder || allDateFolders[r.date] || "").replace(/^\.?\//, "").replace(/\/+$/, "");
          const cleanVal = val.replace(/^\.?\//, "");
          if (!cleanVal.includes("/") && folder) {
            r.file = `${folder}/${cleanVal}`;
            r.folder = folder;
          } else if (cleanVal.includes("/")) {
            r.folder = cleanVal.rsplit ? cleanVal.rsplit("/", 1)[0] : cleanVal.substring(0, cleanVal.lastIndexOf("/"));
          }
        });
      });
    };

    bakeMap(App.records);
    if (activeProj) bakeMap(activeProj.records);
    if (window.PROJECT_DATA) {
      bakeMap(window.PROJECT_DATA.records);
      (window.PROJECT_DATA.projects || []).forEach(p => bakeMap(p.records));
    }
  }

  // Wrap App.silentSaveProjects so any save (folder selection, adding photo, editing photo) bakes full paths first
  const origSilentSave = App.silentSaveProjects;
  if (typeof origSilentSave === "function") {
    App.silentSaveProjects = function () {
      bakeAllRecordsInMemory();
      return origSilentSave.apply(this, arguments);
    };
  }

  // Also trigger immediately when clicking Save in Add Photo (#pSaveBtn) or Photo Folder (#folderBtn)
  ["pSaveBtn", "editPSaveBtn", "saveBtn"].forEach(id => {
    const btn = $(id);
    if (btn) {
      btn.addEventListener("click", () => setTimeout(bakeAllRecordsInMemory, 10), true);
    }
  });
})();

// Strict Upload Guardrails: Max File Size (15 MB), 1 Photo per Quadrat/Date, Max 30 Photos per Survey Date
(function enforcePhotoLimitsAndSizeCheck() {
  const MAX_RAW_MB = 2;
  const MAX_PHOTOS_PER_SURVEY = 30;

  function getActiveRecordsMap() {
    const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId);
    return (activeProj && activeProj.records) || App.records || {};
  }

  function countPhotosForSurveyDate(dateStr) {
    if (!dateStr) return 0;
    const recMap = getActiveRecordsMap();
    let total = 0;
    Object.values(recMap).forEach(list => {
      if (Array.isArray(list)) {
        total += list.filter(r => r && r.date === dateStr).length;
      }
    });
    return total;
  }

  function quadratHasPhotoOnDate(qId, dateStr) {
    if (!qId || !dateStr) return false;
    const recMap = getActiveRecordsMap();
    const list = recMap[qId] || [];
    return list.some(r => r && r.date === dateStr);
  }

  // 1. File size check on #pFile (Add Photo) and #planFile (Load Plan)
  ["pFile", "planFile"].forEach(inputId => {
    const inp = $(inputId);
    if (!inp) return;
    inp.addEventListener("change", e => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const sizeMb = file.size / (1024 * 1024);
      if (sizeMb > MAX_RAW_MB) {
        e.preventDefault();
        e.stopImmediatePropagation();
        inp.value = "";
        alert(`File "${file.name}" is ${sizeMb.toFixed(1)} MB, which exceeds the ${MAX_RAW_MB} MB limit. Please choose a smaller image.`);
      }
    }, true);
  });

  // 2. Enforce "1 photo per quadrat per survey date" & "Max 30 photos per survey date" before saving a new photo (#pSaveBtn)
  const pSaveBtn = $("pSaveBtn");
  if (pSaveBtn) {
    pSaveBtn.addEventListener("click", e => {
      const qId = App.selId;
      const dateVal = ($("pDate") && $("pDate").value) ? $("pDate").value : ($("gDate") ? $("gDate").value : "");
      if (!qId || !dateVal || dateVal === "No dates") return;

      if (quadratHasPhotoOnDate(qId, dateVal)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        alert(`Quadrat ${qId} already has 1 photo for survey date ${dateVal} (limit: 1 photo per quadrat per survey). Use Edit on the existing photo to replace it.`);
        return;
      }

      const surveyCount = countPhotosForSurveyDate(dateVal);
      if (surveyCount >= MAX_PHOTOS_PER_SURVEY) {
        e.preventDefault();
        e.stopImmediatePropagation();
        alert(`Survey date ${dateVal} already has ${surveyCount} photos (maximum allowed: ${MAX_PHOTOS_PER_SURVEY} photos per survey).`);
      }
    }, true);
  }
})();

// Live Photo Counter Badge ("X / 30 photos") Next to Survey Date Selector (#gDate)
(function initSurveyPhotoCounterBadge() {
  const MAX_PHOTOS_PER_SURVEY = 30;
  const gDate = $("gDate");
  if (!gDate) return;

  let badge = $("surveyPhotoCountBadge");
  if (!badge) {
    badge = document.createElement("span");
    badge.id = "surveyPhotoCountBadge";
    badge.title = "Number of photos recorded for the active survey date (max 30)";
    badge.style.cssText = "display:inline-flex;align-items:center;height:24px;padding:0 8px;margin-left:6px;border-radius:9999px;font-size:11px;font-weight:700;background:#ecfdf5;color:#065f46;border:1px solid #6ee7b7;white-space:nowrap;";
    gDate.insertAdjacentElement("afterend", badge);
  }

  function getActiveRecordsMap() {
    const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId);
    return (activeProj && activeProj.records) || App.records || {};
  }

  App.updateSurveyPhotoCounter = function () {
    const dateVal = gDate.value;
    if (!dateVal || dateVal === "No dates") {
      badge.textContent = `0 / ${MAX_PHOTOS_PER_SURVEY} photos`;
      badge.style.background = "#f1f5f9";
      badge.style.color = "#475569";
      badge.style.borderColor = "#cbd5e1";
      return;
    }

    const recMap = getActiveRecordsMap();
    let count = 0;
    Object.values(recMap).forEach(list => {
      if (Array.isArray(list)) {
        count += list.filter(r => r && r.date === dateVal).length;
      }
    });

    badge.textContent = `${count} / ${MAX_PHOTOS_PER_SURVEY} photos`;
    if (count >= MAX_PHOTOS_PER_SURVEY) {
      badge.style.background = "#fff1f2";
      badge.style.color = "#be123c";
      badge.style.borderColor = "#fda4af";
    } else if (count >= 25) {
      badge.style.background = "#fefce8";
      badge.style.color = "#a16207";
      badge.style.borderColor = "#fde047";
    } else {
      badge.style.background = "#ecfdf5";
      badge.style.color = "#065f46";
      badge.style.borderColor = "#6ee7b7";
    }
  };

  gDate.addEventListener("change", () => setTimeout(App.updateSurveyPhotoCounter, 10));

  // Refresh badge automatically whenever grid, dates, or photo records change
  ["syncDates", "renderGrid", "pickQ", "deletePhoto", "silentSaveProjects"].forEach(fnName => {
    const orig = App[fnName];
    if (typeof orig === "function") {
      App[fnName] = function () {
        const res = orig.apply(this, arguments);
        App.updateSurveyPhotoCounter();
        return res;
      };
    }
  });

  App.updateSurveyPhotoCounter();
})();

// Shared Google Drive Photo Link Normalizer & Folder Importer (Max 30 Photos / 1 per Quadrat)
(function initGoogleDrivePhotoSupport() {
  function extractDriveId(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    const s = rawUrl.trim();
    const m1 = s.match(/\/file\/d\/([a-zA-Z0-9_-]{15,80})/);
    if (m1) return m1[1];
    const m2 = s.match(/[?&]id=([a-zA-Z0-9_-]{15,80})/);
    if (m2) return m2[1];
    const m3 = s.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]{15,80})/);
    if (m3) return m3[1];
    if (/^[a-zA-Z0-9_-]{25,60}$/.test(s) && !s.includes(".")) return s;
    return "";
  }

  function extractDriveFolderId(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    const s = rawUrl.trim();
    const m1 = s.match(/\/folders\/([a-zA-Z0-9_-]{15,80})/);
    if (m1) return m1[1];
    const m2 = s.match(/[?&]id=([a-zA-Z0-9_-]{15,80})/);
    if (m2) return m2[1];
    if (/^[a-zA-Z0-9_-]{20,80}$/.test(s)) return s;
    return "";
  }

  function toDirectDriveImgUrl(raw) {
    const id = extractDriveId(raw);
    return id ? `https://googleusercontent.com{id}=w1600` : raw;
  }

  // Normalize any Google Drive share link pasted into #pLink (Add Photo) or #editPLink (Edit Photo)
  ["pSaveBtn", "editPSaveBtn"].forEach(btnId => {
    const btn = $(btnId);
    if (!btn) return;
    btn.addEventListener("click", () => {
      const inp = btnId === "pSaveBtn" ? $("pLink") : $("editPLink");
      if (inp && inp.value) {
        inp.value = toDirectDriveImgUrl(inp.value);
      }
    }, true);
  });

  // Add "☁️ Drive Folder" button next to #folderBtn to import & auto-match up to 30 Drive images for the active date
  const folderBtn = $("folderBtn");
  if (folderBtn && !$("driveFolderImportBtn")) {
    const dBtn = document.createElement("button");
    dBtn.type = "button";
    dBtn.id = "driveFolderImportBtn";
    dBtn.textContent = "☁️ Drive Folder";
    dBtn.title = "Import shared Google Drive folder photos for the active Survey Date (max 30 photos)";
    dBtn.style.cssText = "height:26px;padding:0 8px;margin-left:4px;font-size:11px;font-weight:700;border-radius:6px;background:#eff6ff;color:#1d4ed8;border:1px solid #93c5fd;cursor:pointer;white-space:nowrap;";

    dBtn.onclick = async e => {
      e.preventDefault();
      e.stopPropagation();
      const activeDate = $("gDate") ? $("gDate").value : "";
      if (!activeDate || activeDate === "No dates") {
        return alert("Select or add a Survey Date first.");
      }

      const input = prompt(
        `Paste a shared Google Drive folder URL (set to "Anyone with the link -> Viewer") for survey date ${activeDate}:\n(Max 30 photos per survey, 1 photo per quadrat)`
      );
      if (!input) return;

      const folderId = extractDriveFolderId(input);
      if (!folderId) return alert("Could not find a valid Google Drive folder ID in that link.");

      dBtn.textContent = "⏳ Loading...";
      try {
        const res = await fetch("/api/gdrive-folder?folderId=" + encodeURIComponent(folderId));
        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || "Failed to list Google Drive folder");
        }

        const files = (data.files || []).slice(0, 30);
        if (files.length === 0) {
          return alert("No image files were found in that shared Google Drive folder.");
        }

        const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId);
        const recMap = (activeProj && activeProj.records) || App.records || {};
        const quadrats = (activeProj && activeProj.quadrats) || App.quadrats || [];

        let existingCount = 0;
        Object.values(recMap).forEach(list => {
          if (Array.isArray(list)) existingCount += list.filter(r => r && r.date === activeDate).length;
        });

        let matched = 0;
        let skipped = 0;

        for (const f of files) {
          if (existingCount + matched >= 30) { skipped++; continue; }
          // Match filename (e.g., "Q6,2.jpg", "WEST 6 2.jpg", "Q6_2.jpg") to quadrat ID
          const normName = f.name.replace(/\.[^.]+$/, "").toUpperCase().replace(/[^A-Z0-9]+/g, "_");
          const qMatch = quadrats.find(q => {
            const qNorm = q.id.toUpperCase().replace(/^Q/, "").replace(/[^A-Z0-9]+/g, "_");
            return new RegExp(`(^|_)${qNorm}($|_)`).test(normName);
          });

          if (!qMatch) { skipped++; continue; }
          if (!recMap[qMatch.id]) recMap[qMatch.id] = [];
          if (recMap[qMatch.id].some(r => r && r.date === activeDate)) { skipped++; continue; }

          recMap[qMatch.id].push({
            date: activeDate,
            file: `https://googleusercontent.com{f.id}=w1600`,
            notes: ""
          });
          recMap[qMatch.id].sort((a, b) => a.date.localeCompare(b.date));
          matched++;
        }

        App.records = recMap;
        if (activeProj) activeProj.records = recMap;
        if (window.PROJECT_DATA) window.PROJECT_DATA.records = recMap;

        if (typeof App.syncDates === "function") App.syncDates();
        if (typeof App.renderGrid === "function") App.renderGrid();
        if (App.selId && typeof App.pickQ === "function") App.pickQ(App.selId);
        if (typeof App.silentSaveProjects === "function") App.silentSaveProjects();

        alert(`Imported ${matched} Google Drive photo(s) for ${activeDate} (${skipped} skipped/unmatched).`);
      } catch (err) {
        alert("Google Drive import error: " + err.message);
      } finally {
        dBtn.textContent = "☁️ Drive Folder";
      }
    };

    folderBtn.insertAdjacentElement("afterend", dBtn);
  }
})();

// Display Survey Date Header Above Each Side-by-Side Comparison Image Frame (Not Below)
(function moveComparisonDatesAboveFrames() {
  function placeDateHeaderAbove(imgId, dateElId, labelPrefix, accentColor) {
    const imgEl = $(imgId);
    const dateEl = $(dateElId);
    if (!imgEl || !dateEl) return;

    const frame = imgEl.parentElement;
    const card = frame && frame.parentElement;
    if (!frame || !card) return;

    // Remove any duplicate date label below the image
    const oldBottomRow = dateEl.parentElement;
    if (oldBottomRow && oldBottomRow !== card && frame.compareDocumentPosition(oldBottomRow) & Node.DOCUMENT_POSITION_FOLLOWING) {
      dateEl.remove();
      if (oldBottomRow.textContent.trim() === "") oldBottomRow.remove();
    }

    if ($("topDateHdr_" + dateElId)) return;

    const topBar = document.createElement("div");
    topBar.id = "topDateHdr_" + dateElId;
    topBar.style.cssText = "display:flex;align-items:center;justify-content:space-between;padding:6px 10px;background:#f5f3ff;border-bottom:1px solid #ddd6fe;border-radius:8px 8px 0 0;font-size:12px;font-weight:700;";

    const titleSpan = document.createElement("span");
    titleSpan.style.color = "#5b21b6";
    titleSpan.textContent = labelPrefix + " ";

    const newDateEl = document.createElement("span");
    newDateEl.id = dateElId;
    newDateEl.style.color = "#1e1b4b";
    newDateEl.textContent = ($("sel" + (dateElId.endsWith("A") ? "A" : "B"))?.value) || "—";

    titleSpan.appendChild(newDateEl);
    topBar.appendChild(titleSpan);

    // Move per-image zoom/rotate toolbar into or directly alongside the top header if present
    card.insertBefore(topBar, frame);
  }

  placeDateHeaderAbove("sImgA", "sDateA", "📅 Survey Date (Left):", "#34d399");
  placeDateHeaderAbove("sImgB", "sDateB", "📅 Survey Date (Right):", "#38bdf8");

  if (typeof App.renderStrictComparisonSlots === "function") {
    App.renderStrictComparisonSlots();
  }
})();

// Per-Side "+ Add Photo" Inside Each Comparison Frame (Replaces Ambiguous Top-Bar "Photo added / + Add Photo")
(function initPerSideAddPhotoControls() {
  // Hide the ambiguous top-banner status text & top-bar "+ Add Photo" button when comparison frames are visible
  const topAddBtn = $("addPhotoBtn");
  if (topAddBtn) {
    const prevEl = topAddBtn.previousElementSibling;
    if (prevEl && /photo added|no photo/i.test(prevEl.textContent || "")) {
      prevEl.style.display = "none";
    }
    topAddBtn.style.display = "none";
  }

  function getActiveRecordsForQ(qId) {
    if (!qId) return [];
    const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId) || {};
    const pdProj = (window.PROJECT_DATA?.projects || []).find(p => p.id === App.activeProjectId) || window.PROJECT_DATA || {};
    const byDate = {};
    [
      ...(window.PROJECT_DATA?.records?.[qId] || []),
      ...(pdProj.records?.[qId] || []),
      ...(activeProj.records?.[qId] || []),
      ...(App.records?.[qId] || [])
    ].forEach(r => {
      if (r && r.date) byDate[r.date] = r;
    });
    return Object.values(byDate);
  }

  function openAddPhotoModalForDate(targetDate) {
    if (!App.selId) return alert("Select a quadrat first.");
    if (!targetDate) return alert("Select a survey date first.");

    // Align #gDate and #pDate so the Add Photo modal targets this exact side's date
    if ($("gDate") && Array.from($("gDate").options).some(o => o.value === targetDate)) {
      $("gDate").value = targetDate;
    }
    if ($("pDate")) {
      if (Array.from($("pDate").options || []).some(o => o.value === targetDate)) {
        $("pDate").value = targetDate;
      } else {
        $("pDate").value = targetDate;
      }
    }

    if (typeof App.openAddPhotoModal === "function") {
      App.openAddPhotoModal(targetDate);
    } else if ($("addPhotoModal")) {
      if ($("pLink")) $("pLink").value = "";
      if ($("pNote")) $("pNote").value = "";
      if ($("pFile")) $("pFile").value = "";
      if ($("pFileName")) $("pFileName").classList.add("hidden");
      $("addPhotoModal").classList.remove("hidden");
      $("addPhotoModal").style.display = "flex";
    }
  }

  function ensureFrameActionOverlay(imgId, sideKey, accentBg) {
    const imgEl = $(imgId);
    const frame = imgEl && imgEl.parentElement;
    if (!frame) return null;

    frame.style.position = "relative";
    const overlayId = "emptySlotAction_" + sideKey;
    let overlay = $(overlayId);
    if (!overlay) {
      overlay = document.createElement("div");
      overlay.id = overlayId;
      overlay.style.cssText = "position:absolute;inset:0;display:none;flex-direction:column;align-items:center;justify-content:center;gap:8px;pointer-events:auto;z-index:12;background:rgba(15,23,42,0.35);";

      const msg = document.createElement("span");
      msg.id = overlayId + "_msg";
      msg.style.cssText = "font-size:12px;font-weight:700;color:#e2e8f0;background:rgba(15,23,42,0.85);padding:4px 10px;border-radius:9999px;border:1px solid #334155;";

      const btn = document.createElement("button");
      btn.type = "button";
      btn.id = overlayId + "_btn";
      btn.style.cssText = `height:30px;padding:0 14px;font-size:12px;font-weight:700;border-radius:8px;background:${accentBg};color:#ffffff;border:none;cursor:pointer;box-shadow:0 2px 8px rgba(0,0,0,0.3);`;

      overlay.append(msg, btn);
      frame.appendChild(overlay);
    }
    return overlay;
  }

  App.updatePerSidePhotoActionOverlays = function () {
    const qId = App.selId;
    const recs = getActiveRecordsForQ(qId);

    [
      { side: "A", imgId: "sImgA", selId: "selA", hdrId: "topDateHdr_sDateA", bg: "#059669" },
      { side: "B", imgId: "sImgB", selId: "selB", hdrId: "topDateHdr_sDateB", bg: "#0284c7" }
    ].forEach(cfg => {
      const dateVal = $(cfg.selId) ? $(cfg.selId).value : "";
      const hasPhoto = Boolean(qId && dateVal && recs.some(r => r.date === dateVal && (r.file || r.id)));

      // Update status badge in the top header bar above each photo
      const hdr = $(cfg.hdrId);
      if (hdr) {
        let pill = $("slotStatusPill_" + cfg.side);
        if (!pill) {
          pill = document.createElement("span");
          pill.id = "slotStatusPill_" + cfg.side;
          pill.style.cssText = "font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:9999px;";
          hdr.appendChild(pill);
        }
        if (!dateVal) {
          pill.textContent = "No date";
          pill.style.background = "#ede9fe";
          pill.style.color = "#5b21b6";
        } else if (hasPhoto) {
          pill.textContent = "✓ Photo added";
          pill.style.background = "#dcfce7";
          pill.style.color = "#166534";
          pill.style.border = "1px solid #86efac";
        } else {
          pill.textContent = "Missing photo";
          pill.style.background = "#ffe4e6";
          pill.style.color = "#9f1239";
          pill.style.border = "1px solid #fda4af";
        }
      }

      // Show centered "+ Add Photo for <Date>" button directly inside the empty frame when missing
      const overlay = ensureFrameActionOverlay(cfg.imgId, cfg.side, cfg.bg);
      if (!overlay) return;

      if (qId && dateVal && !hasPhoto) {
        overlay.style.display = "flex";
        $(overlay.id + "_msg").textContent = `No photo for ${qId} on ${dateVal}`;
        const addBtn = $(overlay.id + "_btn");
        addBtn.textContent = `+ Add Photo (${dateVal})`;
        addBtn.onclick = e => {
          e.preventDefault();
          e.stopPropagation();
          openAddPhotoModalForDate(dateVal);
        };
      } else {
        overlay.style.display = "none";
      }
    });
  };

  // Refresh per-side overlays whenever comparison slots, dates, or quadrats update
  ["renderStrictComparisonSlots", "pickQ", "syncDates", "deletePhoto", "silentSaveProjects"].forEach(fnName => {
    const orig = App[fnName];
    if (typeof orig === "function") {
      App[fnName] = function () {
        const res = orig.apply(this, arguments);
        App.updatePerSidePhotoActionOverlays();
        return res;
      };
    }
  });

  ["selA", "selB"].forEach(id => {
    if ($(id)) $(id).addEventListener("change", () => setTimeout(App.updatePerSidePhotoActionOverlays, 15));
  });

  App.updatePerSidePhotoActionOverlays();
})();

// Permanently Hide Redundant Top-Banner "Photo added" Status & "+ Add Photo" Button in #activeBanner
(function hideTopBannerPhotoControls() {
  function hideInBanner() {
    const banner = $("activeBanner");
    if (!banner) return;

    if ($("addPhotoBtn")) {
      $("addPhotoBtn").style.setProperty("display", "none", "important");
    }
    if ($("activeStatus")) {
      $("activeStatus").style.setProperty("display", "none", "important");
    }

    banner.querySelectorAll("span, div, p, button").forEach(el => {
      if (el.id && (el.id.startsWith("slotStatusPill") || el.id.startsWith("emptySlotAction"))) return;
      const txt = (el.textContent || "").trim();
      if (/^(✓\s*)?(photo added|no photo|missing photo|\+\s*add photo)$/i.test(txt)) {
        el.style.setProperty("display", "none", "important");
      }
    });
  }

  hideInBanner();
  const banner = $("activeBanner");
  if (banner) {
    new MutationObserver(hideInBanner).observe(banner, { childList: true, subtree: true, characterData: true });
  }
})();

// Hide Top-Bar #addPhotoBtn & Sanitize Any Legacy file:/// URLs
(function fixTopBarAddPhotoAndFileUrls() {
  function hideGlobalAddPhoto() {
    const btn = $("addPhotoBtn");
    if (btn) {
      btn.style.setProperty("display", "none", "important");
      const prev = btn.previousElementSibling;
      if (prev && /photo added|no photo|missing photo/i.test(prev.textContent || "")) {
        prev.style.setProperty("display", "none", "important");
      }
    }
    document.querySelectorAll("button").forEach(b => {
      if (b.id && b.id.startsWith("emptySlotAction_")) return;
      if (/^\+\s*add photo$/i.test((b.textContent || "").trim())) {
        b.style.setProperty("display", "none", "important");
      }
    });
  }

  // Strip any file:/// URLs from images so HTTPS pages never trigger Firefox Security Error
  document.querySelectorAll("img").forEach(img => {
    if ((img.getAttribute("src") || "").startsWith("file:///")) {
      img.removeAttribute("src");
    }
  });

  hideGlobalAddPhoto();
  new MutationObserver(hideGlobalAddPhoto).observe(document.body, { childList: true, subtree: true });
})();

// Automatically Detect & Update Status When a Previously Added Photo Is Missing From Git
(function detectAndReplaceMissingGitPhotos() {
  function markRecordBrokenState(qId, dateVal, isBroken) {
    if (!qId || !dateVal) return;
    const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId);
    [
      App.records?.[qId],
      activeProj?.records?.[qId],
      window.PROJECT_DATA?.records?.[qId]
    ].forEach(list => {
      if (!Array.isArray(list)) return;
      list.forEach(r => {
        if (r && r.date === dateVal) {
          r._brokenFile = Boolean(isBroken);
        }
      });
    });
  }

  function isRecordBroken(qId, dateVal) {
    if (!qId || !dateVal) return false;
    const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId);
    const list = (activeProj && activeProj.records?.[qId]) || App.records?.[qId] || [];
    const rec = list.find(r => r && r.date === dateVal);
    return Boolean(rec && rec._brokenFile);
  }

  // 1. Hook #sImgA and #sImgB load/error events to update status & broken-file flag immediately
  [
    { side: "A", imgId: "sImgA", selId: "selA" },
    { side: "B", imgId: "sImgB", selId: "selB" }
  ].forEach(cfg => {
    const img = $(cfg.imgId);
    if (!img || img.dataset.gitMissingWatch === "1") return;
    img.dataset.gitMissingWatch = "1";

    img.addEventListener("load", () => {
      const dateVal = $(cfg.selId)?.value || "";
      if (img.naturalWidth > 0 && img.style.visibility !== "hidden") {
        markRecordBrokenState(App.selId, dateVal, false);
        const pill = $("slotStatusPill_" + cfg.side);
        if (pill) {
          pill.textContent = "✓ Photo added";
          pill.style.background = "#dcfce7";
          pill.style.color = "#166534";
          pill.style.border = "1px solid #86efac";
        }
        const overlay = $("emptySlotAction_" + cfg.side);
        if (overlay) overlay.style.display = "none";
      }
    });

    img.addEventListener("error", () => {
      const dateVal = $(cfg.selId)?.value || "";
      // Only mark missing from Git once primary URL (and fallback if any) have failed
      if (!img.dataset.origFallback || img.dataset.triedFallback === "1") {
        markRecordBrokenState(App.selId, dateVal, true);
        const pill = $("slotStatusPill_" + cfg.side);
        if (pill) {
          pill.textContent = "⚠ Missing from Git";
          pill.style.background = "#fef3c7";
          pill.style.color = "#92400e";
          pill.style.border = "1px solid #fcd34d";
        }
        const overlay = $("emptySlotAction_" + cfg.side);
        if (overlay && App.selId && dateVal) {
          overlay.style.display = "flex";
          const msgEl = $(overlay.id + "_msg");
          if (msgEl) msgEl.textContent = `Photo file missing from Git for ${App.selId} (${dateVal})`;
          const addBtn = $(overlay.id + "_btn");
          if (addBtn) addBtn.textContent = `+ Replace / Add Photo (${dateVal})`;
        }
      }
    });
  });

  // 2. Allow replacing a record whose file is missing from Git when clicking Save in Add Photo (#pSaveBtn)
  const pSaveBtn = $("pSaveBtn");
  if (pSaveBtn && !pSaveBtn.dataset.replaceBrokenBound) {
    pSaveBtn.dataset.replaceBrokenBound = "1";
    pSaveBtn.addEventListener("click", () => {
      const qId = App.selId;
      const dateVal = ($("pDate") && $("pDate").value) ? $("pDate").value : ($("gDate") ? $("gDate").value : "");
      if (qId && dateVal && isRecordBroken(qId, dateVal)) {
        const activeProj = (App.projects || []).find(p => p.id === App.activeProjectId);
        [App.records, activeProj?.records, window.PROJECT_DATA?.records].forEach(map => {
          if (map && Array.isArray(map[qId])) {
            map[qId] = map[qId].filter(r => r.date !== dateVal);
          }
        });
      }
    }, true);
  }
})();

// Multi-User Session Login & Write Protection (Verified Once Per Session Against Cloudflare AUTH_USERS)
(function initMultiUserSessionAuth() {
  const SESSION_KEY = "quadrat_auth_session_v1";

  function getSession() {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (e) {
      return null;
    }
  }

  function setSession(user, pass) {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify({ user, pass }));
    updateTopAuthBadge();
  }

  function clearSession() {
    sessionStorage.removeItem(SESSION_KEY);
    updateTopAuthBadge();
  }

  window.getQuadratAuthHeaders = function () {
    const s = getSession();
    return s ? { "X-Auth-User": s.user, "X-Auth-Pass": s.pass } : {};
  };

  // Build clean Login Modal
  let authModal = $("quadratLoginModal");
  if (!authModal) {
    authModal = document.createElement("div");
    authModal.id = "quadratLoginModal";
    authModal.style.cssText = "position:fixed;inset:0;z-index:9999;display:none;align-items:center;justify-content:center;background:rgba(15,23,42,0.55);padding:16px;";
    authModal.innerHTML = `
      <div style="width:100%;max-width:340px;background:#ffffff;border:1px solid #cbd5e1;border-radius:12px;padding:18px;box-shadow:0 20px 25px -5px rgba(0,0,0,0.2);color:#0f172a;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:10px;">
          <h3 style="margin:0;font-size:15px;font-weight:800;">🔒 Authorized User Login</h3>
          <button type="button" id="qLoginCloseBtn" style="border:none;background:transparent;font-size:16px;cursor:pointer;color:#64748b;">✕</button>
        </div>
        <p style="margin:0 0 12px;font-size:12px;color:#475569;">Sign in once per session to create projects, edit quadrats, assign plants, or add photos.</p>
        <div style="display:flex;flex-direction:column;gap:8px;">
          <input type="text" id="qLoginUser" placeholder="Username" autocomplete="username" style="height:34px;padding:0 10px;border:1px solid #cbd5e1;border-radius:7px;font-size:13px;" />
          <input type="password" id="qLoginPass" placeholder="Password" autocomplete="current-password" style="height:34px;padding:0 10px;border:1px solid #cbd5e1;border-radius:7px;font-size:13px;" />
          <div id="qLoginErr" style="display:none;font-size:12px;font-weight:600;color:#be123c;background:#fff1f2;padding:6px 8px;border-radius:6px;border:1px solid #fecdd3;"></div>
          <div style="display:flex;justify-content:flex-end;gap:8px;margin-top:4px;">
            <button type="button" id="qLoginCancelBtn" style="height:32px;padding:0 12px;border-radius:7px;border:1px solid #cbd5e1;background:#f8fafc;font-size:12px;font-weight:600;cursor:pointer;">Cancel</button>
            <button type="button" id="qLoginSubmitBtn" style="height:32px;padding:0 14px;border-radius:7px;border:none;background:#059669;color:#ffffff;font-size:12px;font-weight:700;cursor:pointer;">Sign In</button>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(authModal);
  }

  let pendingLoginResolve = null;

  function closeLoginModal(result) {
    authModal.style.display = "none";
    if (pendingLoginResolve) {
      const res = pendingLoginResolve;
      pendingLoginResolve = null;
      res(result);
    }
  }

  async function submitLoginForm() {
    const user = ($("qLoginUser").value || "").trim();
    const pass = $("qLoginPass").value || "";
    const errEl = $("qLoginErr");
    errEl.style.display = "none";

    if (!user || !pass) {
      errEl.textContent = "Please enter both username and password.";
      errEl.style.display = "block";
      return;
    }

    $("qLoginSubmitBtn").textContent = "Checking...";
    try {
      const res = await fetch("/api/login", {
        method: "POST",
        headers: { "X-Auth-User": user, "X-Auth-Pass": pass }
      });
      if (res.status === 404 || res.status === 405) {
        setSession(user, pass);
        closeLoginModal(true);
        return;
      }
      const data = await res.json();
      if (res.ok && data.ok) {
        setSession(data.user || user, pass);
        closeLoginModal(true);
      } else {
        errEl.textContent = data.error || "Invalid username or password.";
        errEl.style.display = "block";
      }
    } catch (e) {
      errEl.textContent = "Network error verifying credentials.";
      errEl.style.display = "block";
    } finally {
      $("qLoginSubmitBtn").textContent = "Sign In";
    }
  }

  $("qLoginCloseBtn").onclick = () => closeLoginModal(false);
  $("qLoginCancelBtn").onclick = () => closeLoginModal(false);
  $("qLoginSubmitBtn").onclick = submitLoginForm;
  $("qLoginPass").addEventListener("keydown", e => { if (e.key === "Enter") submitLoginForm(); });

  window.requireAuthorizedSession = function () {
    if (getSession()) return Promise.resolve(true);
    $("qLoginErr").style.display = "none";
    $("qLoginPass").value = "";
    authModal.style.display = "flex";
    setTimeout(() => $("qLoginUser").focus(), 20);
    return new Promise(resolve => { pendingLoginResolve = resolve; });
  };

  // Add Top-Bar "🔒 Login" / "👤 <user> · Logout" Pill next to Project controls
  function updateTopAuthBadge() {
    let pill = $("quadratAuthStatusBtn");
    const anchor = $("delProjBtn") || $("newProjBtn") || $("projSelect");
    if (!anchor) return;
    if (!pill) {
      pill = document.createElement("button");
      pill.type = "button";
      pill.id = "quadratAuthStatusBtn";
      pill.style.cssText = "height:26px;padding:0 10px;margin-left:8px;border-radius:9999px;font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap;";
      anchor.insertAdjacentElement("afterend", pill);
    }

    const sess = getSession();
    if (sess) {
      pill.textContent = `👤 ${sess.user} · Logout`;
      pill.title = "Signed in for this session. Click to lock/logout.";
      pill.style.background = "#dcfce7";
      pill.style.color = "#166534";
      pill.style.border = "1px solid #86efac";
      pill.onclick = () => {
        if (confirm(`Log out "${sess.user}" and lock editing for this tab?`)) {
          clearSession();
        }
      };
    } else {
      pill.textContent = "🔒 Login to Edit";
      pill.title = "View-only mode. Click to sign in with your username & password.";
      pill.style.background = "#f1f5f9";
      pill.style.color = "#334155";
      pill.style.border = "1px solid #cbd5e1";
      pill.onclick = () => window.requireAuthorizedSession();
    }
  }
  updateTopAuthBadge();

  // Gate all state-modifying buttons when not logged in for the current session
  const guardedButtonIds = [
    "newProjBtn", "renProjBtn", "delProjBtn",
    "loadPlanBtn", "markModeBtn", "clearQuadratsBtn",
    "addDateBtn", "folderBtn", "addPhotoBtn",
    "assignPlantsBtnA", "assignPlantsBtnB",
    "delQBtn", "renameQBtn", "saveBtn"
  ];

  guardedButtonIds.forEach(btnId => {
    const btn = $(btnId);
    if (!btn || btn.dataset.sessGated === "1") return;
    btn.dataset.sessGated = "1";

    btn.addEventListener("click", async e => {
      if (getSession()) return;
      e.preventDefault();
      e.stopImmediatePropagation();
      const ok = await window.requireAuthorizedSession();
      if (ok) btn.click();
    }, true);
  });

  // Also gate dynamically created empty-slot "+ Add Photo" buttons & quadrat drag/edit actions
  document.addEventListener("click", async e => {
    const targetBtn = e.target && e.target.closest("button");
    if (!targetBtn) return;
    const isDynamicEdit = (targetBtn.id && targetBtn.id.startsWith("emptySlotAction_"))
      || targetBtn.classList.contains("del-plant-catalog-btn");
    if (!isDynamicEdit || getSession()) return;

    e.preventDefault();
    e.stopImmediatePropagation();
    const ok = await window.requireAuthorizedSession();
    if (ok) targetBtn.click();
  }, true);
})();

// Make "Rename Quadrat" (#renameQBtn) Strictly Rename the Quadrat Only (Hide Photo Upload/Remove Controls)
(function makeRenameQuadratNameOnly() {
  const renameBtn = $("renameQBtn");
  if (!renameBtn) return;

  function hidePhotoSectionInEditQuadratModal(modal) {
    if (!modal) return;
    // Update modal heading to "Rename Quadrat"
    const heading = modal.querySelector("h3, h2");
    if (heading) heading.textContent = "✏ Rename Quadrat";

    // Hide any file input, photo preview, or "Choose / Replace Local Image" / "Remove Photo" controls inside this modal
    modal.querySelectorAll("input[type='file'], img").forEach(el => {
      const row = el.closest("div.space-y-1, div.flex, div.mt-2, div.mt-3, label") || el.parentElement;
      if (row && row !== modal) row.style.display = "none";
      el.style.display = "none";
    });

    modal.querySelectorAll("label, span, p, button, div").forEach(el => {
      if (el.children.length > 2) return;
      const txt = (el.textContent || "").trim();
      if (/^(photo|remove photo|choose\s*\/\s*replace local image|📁\s*choose.*)$/i.test(txt)) {
        const container = el.closest("div.space-y-1, div.mt-2, div.mt-3, div.border-t") || el;
        if (container && container !== modal) container.style.display = "none";
      }
    });
  }

  renameBtn.addEventListener("click", () => {
    setTimeout(() => {
      // Find whichever modal opened for editing/renaming the quadrat
      const modal = $("editQuadratModal") || $("renameQuadratModal")
        || Array.from(document.querySelectorAll(".fixed, [id*='Modal'], [id*='modal']"))
            .find(m => !m.classList.contains("hidden") && m.style.display !== "none" && /quadrat/i.test(m.textContent || ""));
      hidePhotoSectionInEditQuadratModal(modal);
    }, 10);
  });
})();



// Explicit Delete/Remove Button Labels ("Delete Quadrat" vs "Remove Photo (Date)")
(function clarifyRemoveButtonLabels() {
  function updateExplicitLabels() {
    // 1. Main quadrat delete button (#delQBtn)
    const delQ = $("delQBtn");
    if (delQ) {
      const qLabel = App.selId ? ` ${App.selId}` : "";
      delQ.textContent = `🗑 Delete Quadrat${qLabel}`;
      delQ.title = `Permanently delete quadrat${qLabel} and all its survey records`;
    }

    // 2. Per-photo delete buttons inside the Quadrat Inspector ("Photos for quadrat" list)
    document.querySelectorAll("button").forEach(btn => {
      if (btn.id === "delQBtn" || btn.classList.contains("del-plant-catalog-btn")) return;
      const txt = (btn.textContent || "").trim();
      if (/^(🗑|🗑️|remove|delete)$/i.test(txt)) {
        const row = btn.closest("li, tr, div.flex");
        const rowTxt = row ? (row.textContent || "") : "";
        const dateMatch = rowTxt.match(/\d{4}-\d{2}-\d{2}/);
        if (dateMatch) {
          btn.textContent = `🗑 Remove Photo (${dateMatch[0]})`;
          btn.title = `Remove photo recorded on ${dateMatch[0]}`;
        } else if (/photo/i.test(rowTxt)) {
          btn.textContent = "🗑 Remove Photo";
        }
      }
    });
  }

  updateExplicitLabels();
  new MutationObserver(updateExplicitLabels).observe(document.body, { childList: true, subtree: true });
})();

// Explicit Delete/Remove Button Labels Across Entire App
(function clarifyAllRemoveButtonLabels() {
  function updateExplicitLabels() {
    // 1. Top Project Delete Button (#delProjBtn)
    const delProj = $("delProjBtn");
    if (delProj) {
      delProj.textContent = "🗑 Delete Project";
      delProj.title = "Delete the currently selected project";
    }

    // 2. Main Quadrat Delete Button (#delQBtn)
    const delQ = $("delQBtn");
    if (delQ) {
      const qLabel = App.selId ? ` ${App.selId}` : "";
      delQ.textContent = `🗑 Delete Quadrat${qLabel}`;
      delQ.title = `Permanently delete quadrat${qLabel} and all its survey records`;
    }

    // 3. Clear All Quadrats Button (#clearQuadratsBtn or #clearBtn)
    ["clearQuadratsBtn", "clearBtn"].forEach(id => {
      const b = $(id);
      if (b && /^clear$/i.test((b.textContent || "").trim())) {
        b.textContent = "🗑 Clear All Quadrats";
      }
    });

    // 4. Every other Remove / Delete button in modals, lists, and inspector rows
    document.querySelectorAll("button").forEach(btn => {
      if (["delProjBtn", "delQBtn", "clearQuadratsBtn", "clearBtn"].includes(btn.id)) return;
      if (btn.classList.contains("del-plant-catalog-btn")) return;

      const rawTxt = (btn.textContent || "").replace(/\s+/g, " ").trim();
      if (!/^(🗑|🗑️)?\s*(remove|delete)(\s+photo)?$/i.test(rawTxt)) return;

      // Walk up parent containers to find context (date, photo, quadrat, or plant)
      let ctxText = "";
      let p = btn.parentElement;
      for (let i = 0; i < 4 && p; i++) {
        ctxText += " " + (p.textContent || "");
        p = p.parentElement;
      }

      const dateMatch = ctxText.match(/\d{4}-\d{2}-\d{2}/);
      if (dateMatch) {
        const target = `🗑 Remove Photo (${dateMatch[0]})`;
        if (rawTxt !== target) btn.textContent = target;
      } else if (/edit quadrat|quadrat id|location/i.test(ctxText)) {
        if (rawTxt !== "🗑 Remove Quadrat Photo") btn.textContent = "🗑 Remove Quadrat Photo";
      } else if (/photo/i.test(ctxText)) {
        if (rawTxt !== "🗑 Remove Photo") btn.textContent = "🗑 Remove Photo";
      } else if (/quadrat/i.test(ctxText)) {
        const qLbl = App.selId ? ` ${App.selId}` : " Quadrat";
        const target = `🗑 Delete${qLbl}`;
        if (rawTxt !== target) btn.textContent = target;
      }
    });
  }

  updateExplicitLabels();
  new MutationObserver(updateExplicitLabels).observe(document.body, { childList: true, subtree: true });
})();
