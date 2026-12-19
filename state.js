window.$ = id => document.getElementById(id);

const raw = window.PROJECT_DATA || { plan: "", quadrats: [], records: {}, dateFolders: {}, customDates: [] };

window.App = {
  planSrc: raw.plan || "",
  quadrats: raw.quadrats || [],
  records: raw.records || {},
  dateFolders: raw.dateFolders || {},
  customDates: raw.customDates || [],
  edit: (raw.quadrats || []).length === 0,
  selId: (raw.quadrats || []).length ? raw.quadrats.at(0).id : null,

  fallback: [
    { date: "2025-04-15", file: "", notes: "Sample baseline (click '+ Add Photo' to replace)" },
    { date: "2025-10-18", file: "", notes: "Sample follow-up (click '+ Add Photo' to replace)" }
  ],

  getRecs(id) {
    return App.records[id] || [];
  },

  resolvePhotoUrl(rec, idx = 0) {
    const fb = [
      "https://unsplash.com",
      "https://unsplash.com"
    ];
    if (!rec) return fb.at(idx % 2);
    const val = (rec.file || rec.id || "").trim();
    if (!val) return fb.at(idx % 2);

    if (val.startsWith("data:") || val.startsWith("http://") || val.startsWith("https://")) {
      if (val.includes("://google.com") || val.includes("://google.com")) {
        const m = val.match(/\/d\/([a-zA-Z0-9_-]+)/) || val.match(/id=([a-zA-Z0-9_-]+)/);
        return m ? `https://://google.com/thumbnail?id=${m.at(1)}&sz=w1200` : val;
      }
      return val;
    }

    // Recognize bare Google Drive File IDs (25-50 alphanumeric/_/- chars with no file extension)
    if (/^[a-zA-Z0-9_-]{25,55}$/.test(val) && !val.includes(".")) {
      return `https://google.com{val}&sz=w1200`;
    }
    const folder = (App.dateFolders[rec.date] || "").replace(/\/+$/, "");
    if (val.includes("/")) return val;
    return folder ? `${folder}/${val}` : val;
  },

  syncDates() {
    const cur = $("gDate").value;
    const s = new Set(App.customDates);
    App.quadrats.forEach(q => App.getRecs(q.id).forEach(r => { if (r.date) s.add(r.date); }));
    const d = Array.from(s).sort();
    $("gDate").innerHTML = "";
    if (!d.length) return $("gDate").add(new Option("No dates", ""));
    d.forEach(x => $("gDate").add(new Option(x, x)));
    $("gDate").value = d.includes(cur) ? cur : d.at(-1);
  }
};

const placeholderSvg = "data:image/svg+xml;utf8," + encodeURIComponent(
  '<svg xmlns="http://w3.org" width="900" height="500">' +
  '<rect width="900" height="500" fill="#1e293b"/>' +
  '<text x="450" y="250" fill="#cbd5e1" font-family="sans-serif" font-size="20" text-anchor="middle">' +
  'Click "Load Plan" above, then draw your quadrats' +
  '</text></svg>'
);

$("planImg").src = App.planSrc || placeholderSvg;

$("planInput").addEventListener("change", e => {
  const file = e.target.files.item(0);
  if (!file) return;
  const reader = new FileReader();
  reader.onload = ev => {
    const tmp = new Image();
    tmp.onload = () => {
      const maxW = 1800;
      const scale = tmp.width > maxW ? maxW / tmp.width : 1;
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(tmp.width * scale);
      canvas.height = Math.round(tmp.height * scale);
      canvas.getContext("2d").drawImage(tmp, 0, 0, canvas.width, canvas.height);
      App.planSrc = canvas.toDataURL("image/jpeg", 0.88);
      $("planImg").src = App.planSrc;
      const curProj = App.projects && App.projects.find(pr => pr.id === App.activeProjectId);
      if (curProj) curProj.planImg = App.planSrc;
      if (window.PROJECT_DATA) window.PROJECT_DATA.planImg = App.planSrc;
      if (App.silentSaveProjects) App.silentSaveProjects();
    };
    tmp.src = ev.target.result;
  };
  reader.readAsDataURL(file);
});

$("saveBtn").textContent = "💾 Save Project";
$("saveBtn").addEventListener("click", async () => {
  const data = {
    plan: App.planSrc,
    quadrats: App.quadrats,
    records: App.records,
    dateFolders: App.dateFolders,
    customDates: App.customDates
  };
  const payload = "window.PROJECT_DATA = " + JSON.stringify(data, null, 2) + ";\n";
  const res = await fetch("/save", { method: "POST", body: payload });
  if (res.ok) {
    $("saveBtn").textContent = "✅ Saved to data.js!";
    setTimeout(() => { $("saveBtn").textContent = "💾 Save Project"; }, 2000);
  }
});

let editingQuadratId = null;

App.deleteQuadrat = function (qid) {
  const q = App.quadrats.find(x => x.id === qid);
  if (!q) return;
  const recCount = (App.records[qid] || []).length;
  const msg = recCount > 0
    ? `Remove quadrat "${qid}" and delete its ${recCount} saved photo record(s)?`
    : `Remove quadrat "${qid}" from the plan?`;
  if (!confirm(msg)) return;

  App.quadrats = App.quadrats.filter(x => x.id !== qid);
  if (App.records[qid]) delete App.records[qid];

  if (App.selId === qid) {
    App.selId = App.quadrats.length ? App.quadrats.at(0).id : null;
  }

  App.syncDates();
  if (App.selId && App.pickQ) {
    App.pickQ(App.selId);
  } else {
    if (App.showPanel) App.showPanel();
    if (App.renderGrid) App.renderGrid();
  }
};

App.renameQuadrat = function (oldId) {
  const q = App.quadrats.find(x => x.id === oldId);
  if (!q) return;

  if (!$("editQuadratModal")) {
    return;
  }

  editingQuadratId = oldId;
  $("eqHeaderId").textContent = q.id;
  $("eqIdIn").value = q.id;
  $("eqLblIn").value = q.label || q.id;
  if ($("eqPickFileBtn") && $("eqPhotoFile")) {
    $("eqPickFileBtn").onclick = () => $("eqPhotoFile").click();
    $("eqPhotoFile").onchange = e => {
      const file = e.target.files && e.target.files.item(0);
      if (file && $("eqPhotoLink")) {
        $("eqPhotoLink").value = file.name;
        if ($("eqRemovePhotoBtn")) $("eqRemovePhotoBtn").classList.remove("hidden");
      }
    };
  }
  if ($("eqRemovePhotoBtn")) {
    $("eqRemovePhotoBtn").onclick = () => {
      if ($("eqPhotoLink")) $("eqPhotoLink").value = "";
      if ($("eqPhotoFile")) $("eqPhotoFile").value = "";
      $("eqRemovePhotoBtn").classList.add("hidden");
    };
  }
  $("editQuadratModal").classList.remove("hidden");
  $("eqIdIn").focus();
};

if ($("cancelEqBtn")) $("cancelEqBtn").onclick = () => { editingQuadratId = null; $("editQuadratModal").classList.add("hidden"); };
if ($("closeEqBtn")) $("closeEqBtn").onclick = () => { editingQuadratId = null; $("editQuadratModal").classList.add("hidden"); };

if ($("deleteEqBtn")) {
  $("deleteEqBtn").onclick = () => {
    if (!editingQuadratId) return;
    const targetId = editingQuadratId;
    editingQuadratId = null;
    $("editQuadratModal").classList.add("hidden");
    App.deleteQuadrat(targetId);
  };
}

if ($("saveEqBtn")) {
  $("saveEqBtn").onclick = () => {
    if (!editingQuadratId) return;
    const oldId = editingQuadratId;
    const q = App.quadrats.find(x => x.id === oldId);
    if (!q) return;

    const newId = $("eqIdIn").value.trim();
    if (!newId) return alert("Quadrat ID cannot be empty.");
    if (newId !== oldId && App.quadrats.some(x => x.id === newId)) {
      return alert(`A quadrat with ID "${newId}" already exists.`);
    }

    const newLabel = $("eqLblIn").value.trim() || newId;

    if (newId !== oldId) {
      if (App.records[oldId]) {
        App.records[newId] = App.records[oldId];
        delete App.records[oldId];
      }
      if (App.selId === oldId) App.selId = newId;
    }

    q.id = newId;
    q.label = newLabel;
    editingQuadratId = null;
    $("editQuadratModal").classList.add("hidden");

    App.syncDates();
    if (App.pickQ) App.pickQ(newId);
    else if (App.renderGrid) App.renderGrid();
  };
}

// Multi-Landscape Project Separation, Auto-Save & Active Project Selector
(function initMultiProjectSupport() {
  const defaultPlanSvg = "data:image/svg+xml;utf8," + encodeURIComponent(
    '<svg xmlns="http://w3.org" width="1000" height="650">' +
    '<rect width="1000" height="650" fill="#f8fafc"/>' +
    '<rect x="20" y="20" width="960" height="610" fill="none" stroke="#94a3b8" stroke-width="3" stroke-dasharray="10,6"/>' +
    '<text x="500" y="315" fill="#475569" font-family="sans-serif" font-size="22" font-weight="bold" text-anchor="middle">' +
    'Click "📁 Load Plan" to upload your Landscape Site Plan image</text>' +
    '<text x="500" y="350" fill="#64748b" font-family="sans-serif" font-size="14" text-anchor="middle">' +
    'Then toggle "✏️ Mark Quadrats: ON" to draw, resize, and rotate quadrats</text></svg>'
  );

  const saved = window.PROJECT_DATA || {};

  if (!Array.isArray(saved.projects) || saved.projects.length === 0) {
    const validPlan = saved.planImg && !saved.planImg.endsWith("undefined") ? saved.planImg : defaultPlanSvg;
    const initialProj = {
      id: "proj-1",
      name: saved.projectName || "Landscape Project 1",
      planImg: validPlan,
      quadrats: saved.quadrats || [],
      records: saved.records || {},
      dateFolders: saved.dateFolders || {},
      customDates: saved.customDates || [],
      plantAssignments: saved.plantAssignments || {}
    };
    App.projects = [initialProj];
    App.activeProjectId = initialProj.id;
  } else {
    App.projects = saved.projects;
    App.activeProjectId = saved.activeProjectId || saved.projects[0].id;
  }

  App.plantCatalog = saved.plantCatalog || App.plantCatalog || [];

  App.getActiveProject = function () {
    let p = App.projects.find(x => x.id === App.activeProjectId);
    if (!p && App.projects.length) {
      p = App.projects[0];
      App.activeProjectId = p.id;
    }
    return p;
  };

  App.commitActiveProject = function () {
    const p = App.getActiveProject();
    if (!p) return;
    const imgEl = $("planImg");
    const src = imgEl ? imgEl.getAttribute("src") : "";
    if (src && !src.endsWith("undefined")) {
      p.planImg = src;
    }
    p.quadrats = App.quadrats || [];
    p.records = App.records || {};
    p.dateFolders = App.dateFolders || {};
    p.customDates = App.customDates || [];
    p.plantAssignments = App.plantAssignments || {};
  };

  App.buildProjectPayload = function () {
    App.commitActiveProject();
    const activeProj = App.getActiveProject();
    return "window.PROJECT_DATA = " + JSON.stringify({
      activeProjectId: App.activeProjectId,
      projects: App.projects,
      plantCatalog: App.plantCatalog || [],
      planImg: activeProj?.planImg || "",
      quadrats: App.quadrats || [],
      records: App.records || {},
      dateFolders: App.dateFolders || {},
      customDates: App.customDates || [],
      plantAssignments: App.plantAssignments || {}
    }, null, 2) + ";\n";
  };

  // Silent background save to data.js
  App.silentSaveProjects = function () {
    try {
      const code = App.buildProjectPayload();
      fetch("/save", {
        method: "POST",
        headers: { "Content-Type": "application/javascript" },
        body: code
      }).catch(() => {});
    } catch (_) {}
  };

  // Explicit Save Project button
  App.saveProject = async function () {
    const code = App.buildProjectPayload();
    try {
      const res = await fetch("/save", {
        method: "POST",
        headers: { "Content-Type": "application/javascript" },
        body: code
      });
      if (!res.ok) throw new Error("Save failed");
      alert(`Saved project "${App.getActiveProject()?.name || ""}" (${App.projects.length} total) to data.js!`);
    } catch (e) {
      const blob = new Blob([code], { type: "application/javascript" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "data.js";
      a.click();
    }
  };

  App.renderProjectSelector = function () {
    const sel = $("projectSelect");
    if (!sel) return;
    sel.innerHTML = "";
    App.projects.forEach(p => {
      const qCount = (p.quadrats || []).length;
      sel.add(new Option(`${p.name} (${qCount} quadrat${qCount === 1 ? "" : "s"})`, p.id));
    });
    if (App.activeProjectId) sel.value = App.activeProjectId;
    if ($("delProjBtn")) {
      $("delProjBtn").style.display = App.projects.length > 1 ? "inline-flex" : "none";
    }
  };

  App.loadProject = function (projId, shouldPersistActive = false) {
    const p = App.projects.find(x => x.id === projId);
    if (!p) return;
    App.activeProjectId = p.id;

    App.quadrats = p.quadrats || [];
    App.records = p.records || {};
    App.dateFolders = p.dateFolders || {};
    App.customDates = p.customDates || [];
    App.plantAssignments = p.plantAssignments || {};
    App.selId = App.quadrats.length ? App.quadrats[0].id : null;

    const imgEl = $("planImg");
    if (imgEl) {
      imgEl.onerror = () => { imgEl.src = defaultPlanSvg; };
      let cleanPlan = (p.planImg || defaultPlanSvg).replace(/^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?\//, "");
      if (cleanPlan && !cleanPlan.startsWith("data:image/svg+xml")) {
        imgEl.src = cleanPlan;
      } else if (!imgEl.src || imgEl.src.startsWith("data:image/svg+xml")) {
        imgEl.src = cleanPlan;
      }
    }

    App.renderProjectSelector();
    if (App.syncDates) App.syncDates();
    if (App.selId && App.pickQ) {
      App.pickQ(App.selId);
    } else {
      if (App.showPanel) App.showPanel();
      if (App.renderGrid) App.renderGrid();
      if (App.renderAssignedPlants) App.renderAssignedPlants();
    }

    if (shouldPersistActive) App.silentSaveProjects();
  };

  if ($("saveBtn")) $("saveBtn").onclick = () => App.saveProject();

  if ($("projectSelect")) {
    $("projectSelect").onchange = () => {
      App.commitActiveProject();
      App.loadProject($("projectSelect").value, true);
    };
  }

  if ($("renameProjBtn")) {
    $("renameProjBtn").onclick = () => {
      const p = App.getActiveProject();
      if (!p) return;
      const next = prompt("Enter Landscape Project Name:", p.name);
      if (next && next.trim()) {
        p.name = next.trim();
        App.renderProjectSelector();
        App.silentSaveProjects();
      }
    };
  }

  if ($("newProjBtn")) {
    $("newProjBtn").onclick = () => {
      const name = prompt("New Landscape Project Name:", `Landscape Project ${App.projects.length + 1}`);
      if (!name || !name.trim()) return;
      App.commitActiveProject();
      const newProj = {
        id: "proj-" + Date.now(),
        name: name.trim(),
        planImg: defaultPlanSvg,
        quadrats: [],
        records: {},
        dateFolders: {},
        customDates: [],
        plantAssignments: {}
      };
      App.projects.push(newProj);
      App.loadProject(newProj.id, true);
    };
  }

  if ($("delProjBtn")) {
    $("delProjBtn").onclick = () => {
      if (App.projects.length <= 1) return;
      const p = App.getActiveProject();
      if (!p || !confirm(`Delete project "${p.name}" and all its quadrats/photos?`)) return;
      App.projects = App.projects.filter(x => x.id !== p.id);
      App.loadProject(App.projects[0].id, true);
    };
  }

  // Also ensure loading a new plan image commits and saves immediately to active project
  if ($("planInput")) {
    const origPlanChange = $("planInput").onchange;
    $("planInput").onchange = e => {
      if (origPlanChange) origPlanChange(e);
      setTimeout(() => {
        App.commitActiveProject();
        App.renderProjectSelector();
        App.silentSaveProjects();
      }, 150);
    };
  }

  window.addEventListener("DOMContentLoaded", () => {
    App.loadProject(App.activeProjectId, false);
  });
  if (document.readyState !== "loading") {
    App.loadProject(App.activeProjectId, false);
  }
})();


// Always keep baked file/folder paths from data.js authoritative over stale localStorage records
(function syncBakedPathsFromProjectData() {
  const pd = window.PROJECT_DATA;
  if (!pd) return;
  const pdDateFolders = pd.dateFolders || {};
  const pdRecs = pd.records || {};
  (pd.projects || []).forEach(p => Object.assign(pdDateFolders, p.dateFolders || {}));

  const patchRecords = recMap => {
    if (!recMap) return;
    Object.keys(recMap).forEach(qId => {
      const freshList = pdRecs[qId] || (pd.projects?.[0]?.records?.[qId]) || [];
      (recMap[qId] || []).forEach(r => {
        const freshMatch = freshList.find(fr => fr.date === r.date);
        if (freshMatch && freshMatch.file && freshMatch.file.includes("/")) {
          r.file = freshMatch.file;
          r.folder = freshMatch.folder || freshMatch.file.substring(0, freshMatch.file.lastIndexOf("/"));
        } else if (r.file && !r.file.includes("/") && pdDateFolders[r.date]) {
          r.folder = pdDateFolders[r.date];
          r.file = `${r.folder}/${r.file}`;
        }
      });
    });
  };

  patchRecords(App.records);
  (App.projects || []).forEach(p => {
    p.dateFolders = Object.assign({}, pdDateFolders, p.dateFolders || {});
    patchRecords(p.records);
  });
  App.dateFolders = Object.assign({}, pdDateFolders, App.dateFolders || {});
})();

// Cloudflare KV Database Integration (/api/data) — Automatic Cloud Load & Save
(function initCloudflareKVSync() {
  async function loadFromCloudKV() {
    try {
      const res = await fetch("/api/data?t=" + Date.now());
      if (!res.ok) return; // Falls back to static data.js if KV is not populated yet
      const kvData = await res.json();
      if (!kvData || kvData.empty) return;

      window.PROJECT_DATA = kvData;
      if (Array.isArray(kvData.projects) && kvData.projects.length) {
        App.projects = kvData.projects;
        App.activeProjectId = kvData.activeProjectId || kvData.projects[0].id;
        if (typeof App.switchProject === "function") {
          App.switchProject(App.activeProjectId);
        }
      }
      if (typeof App.renderGrid === "function") App.renderGrid();
      if (App.selId && typeof App.pickQ === "function") App.pickQ(App.selId);
    } catch (e) {
      // Static data.js remains active offline or before KV binding is added
    }
  }

  async function saveToCloudKV(payloadObj, interactive = false) {
    const headers = { "Content-Type": "application/json" };
    const savedToken = localStorage.getItem("quadrat_save_token") || "";
    if (savedToken) headers["X-Save-Token"] = savedToken;

    let res = await fetch("/api/data", {
      method: "POST",
      headers,
      body: JSON.stringify(payloadObj)
    });

    if (res.status === 401) {
      const entered = prompt("Enter Save Password (SAVE_TOKEN) to save changes to Cloudflare KV:");
      if (!entered) return false;
      localStorage.setItem("quadrat_save_token", entered);
      headers["X-Save-Token"] = entered;
      res = await fetch("/api/data", {
        method: "POST",
        headers,
        body: JSON.stringify(payloadObj)
      });
    }

    if (res.ok) {
      if (interactive && $("saveStatus")) {
        $("saveStatus").textContent = "✓ Saved to Cloudflare KV";
      }
      return true;
    }
    return false;
  }

  // Wrap App.silentSaveProjects so every automatic save writes straight to Cloudflare KV (falling back to local /save)
  const prevSilentSave = App.silentSaveProjects;
  App.silentSaveProjects = async function () {
    if (typeof App.syncActiveProjectToGlobal === "function") {
      App.syncActiveProjectToGlobal();
    }
    const payload = window.PROJECT_DATA || {};
    const ok = await saveToCloudKV(payload, false);
    if (!ok && typeof prevSilentSave === "function") {
      return prevSilentSave.apply(this, arguments);
    }
  };

  // Also wire manual Save Project button (#saveBtn) to save directly to Cloudflare KV without downloading a file
  if ($("saveBtn")) {
    const origSaveClick = $("saveBtn").onclick;
    $("saveBtn").onclick = async e => {
      if (typeof App.syncActiveProjectToGlobal === "function") {
        App.syncActiveProjectToGlobal();
      }
      const ok = await saveToCloudKV(window.PROJECT_DATA || {}, true);
      if (!ok && typeof origSaveClick === "function") {
        origSaveClick(e);
      }
    };
  }

  loadFromCloudKV();
})();
