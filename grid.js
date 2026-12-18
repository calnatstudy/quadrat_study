let drag = null, draw = false, sx = 0, sy = 0, pending = null;

App.customDates = App.customDates || [];

App.getAllRealDates = function () {
  const s = new Set(App.customDates);
  Object.values(App.records || {}).forEach(list => {
    (list || []).forEach(r => { if (r && r.date) s.add(r.date); });
  });
  return Array.from(s).sort();
};

App.renderGrid = function () {
  const qLayer = $("qLayer");
  const stage = $("stage");
  if (qLayer) qLayer.innerHTML = "";
  const qList = $("qList");
  if (qList) qList.innerHTML = "";
  let cnt = 0;

  if (qLayer) {
    App.quadrats.forEach(q => {
      const recs = App.records[q.id] || [];
      const has = recs.some(r => r.date === $("gDate").value);
      if (has) cnt++;

      const box = document.createElement("div");
      box.className = "q-box" + (q.id === App.selId ? " sel" : "") + (has ? "" : " miss");
      box.style.left = q.x + "%";
      box.style.top = q.y + "%";
      box.style.width = q.w + "%";
      box.style.height = q.h + "%";
      box.style.transform = `rotate(${Number(q.rot) || 0}deg)`;
      const sideLbl = document.createElement("span");
      sideLbl.className = "q-side-label";
      sideLbl.textContent = q.id;
      box.appendChild(sideLbl);

      box.dataset.qid = q.id;
      box.onmousedown = e => {
        if (e.target.tagName === "BUTTON" || e.target.classList.contains("grip") || e.target.classList.contains("rot-handle")) return;
        e.stopPropagation();
        e.preventDefault();
        if (App.selId !== q.id) App.pickQ(q.id);
        if (!App.edit) return;

        const liveBox = qLayer.querySelector(`.q-box[data-qid="${q.id}"]`) || box;
        liveBox.classList.add("is-transforming");
        const sx = e.clientX, sy = e.clientY, ox = q.x, oy = q.y;
        const r = stage.getBoundingClientRect();

        window.onmousemove = ev => {
          q.x = Math.max(0, Math.min(100 - q.w, ox + ((ev.clientX - sx) / r.width) * 100));
          q.y = Math.max(0, Math.min(100 - q.h, oy + ((ev.clientY - sy) / r.height) * 100));
          liveBox.style.left = q.x + "%";
          liveBox.style.top = q.y + "%";
        };
        window.onmouseup = () => {
          liveBox.classList.remove("is-transforming");
          window.onmousemove = null;
          window.onmouseup = null;
          if (App.silentSaveProjects) App.silentSaveProjects();
        };
      };

      if (App.edit) {
        const centerMark = document.createElement("div");
        centerMark.className = "q-center-mark";
        centerMark.title = "Quadrat Center";
        box.appendChild(centerMark);

        const rotH = document.createElement("div");
        rotH.className = "rot-handle";
        rotH.textContent = "↻";
        rotH.title = "Drag to rotate quadrat";
        rotH.onmousedown = e => {
          e.stopPropagation();
          e.preventDefault();
          box.classList.add("is-transforming");
          const bRect = box.getBoundingClientRect();
          const cx = bRect.left + bRect.width / 2;
          const cy = bRect.top + bRect.height / 2;
          window.onmousemove = ev => {
            const deg = Math.round(Math.atan2(ev.clientY - cy, ev.clientX - cx) * (180 / Math.PI) + 90);
            q.rot = deg;
            box.style.transform = `rotate(${deg}deg)`;
          };
          window.onmouseup = () => { box.classList.remove("is-transforming"); window.onmousemove = null; window.onmouseup = null; if (App.silentSaveProjects) App.silentSaveProjects(); };
        };

        const del = document.createElement("button");
        del.textContent = "×";
        del.onclick = e => {
          e.stopPropagation();
          if (App.deleteQuadrat) App.deleteQuadrat(q.id);
        };

        const grip = document.createElement("div");
        grip.className = "grip";
        grip.onmousedown = e => {
          e.stopPropagation();
          box.classList.add("is-transforming");
          const sx = e.clientX, sy = e.clientY, ow = q.w, oh = q.h;
          const r = stage.getBoundingClientRect();
          window.onmousemove = ev => {
            q.w = Math.max(2, Math.min(100 - q.x, ow + ((ev.clientX - sx) / r.width) * 100));
            q.h = Math.max(2, Math.min(100 - q.y, oh + ((ev.clientY - sy) / r.height) * 100));
            box.style.width = q.w + "%";
            box.style.height = q.h + "%";
          };
          window.onmouseup = () => { box.classList.remove("is-transforming"); window.onmousemove = null; window.onmouseup = null; if (App.silentSaveProjects) App.silentSaveProjects(); };
        };
        box.append(rotH, del, grip);
      }
      qLayer.appendChild(box);
    });
  }

  const allDates = App.getAllRealDates();
  const gBar = $("globalDatesBar");
  if (gBar) {
    gBar.innerHTML = '<span class="text-[11px] text-slate-600 font-bold mb-1 block">Survey date:</span>';
    if (allDates.length === 0) {
      gBar.innerHTML += '<span class="text-[11px] text-slate-500 italic">No dates added yet</span>';
    } else {
      allDates.forEach(d => {
        const isCurrent = $("gDate") && $("gDate").value === d;
        const pill = document.createElement("span");
        pill.className = "flex items-center justify-between w-full rounded text-xs overflow-hidden";
        if (isCurrent) {
          pill.style.cssText = "background:#ecfdf5;border:1.5px solid #10b981;";
        }
        const lbl = document.createElement("button");
        lbl.type = "button";
        lbl.className = "px-2.5 py-1 text-left flex-1 font-semibold";
        lbl.textContent = d;
        lbl.title = `View collection for ${d}`;
        lbl.onclick = () => {
          $("gDate").value = d;
          App.renderGrid();
          if (App.selId) App.pickQ(App.selId);
        };

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "px-2.5 py-1 text-rose-600 hover:bg-rose-600 hover:text-white border-l border-slate-300 font-bold";
        delBtn.textContent = "✕";
        delBtn.title = `Delete date ${d} from experiment`;
        delBtn.onclick = () => {
          if (App.deleteSurveyDate) App.deleteSurveyDate(d);
        };

        pill.append(lbl, delBtn);
        gBar.appendChild(pill);
      });
    }
  }

  App.quadrats.forEach(q => {
      const isSelected = q.id === App.selId;
      const row = document.createElement("div");
      if (isSelected) row.id = "activeQRow";
      row.className = isSelected
        ? "flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg"
        : "flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg";

      const leftGroup = document.createElement("div");
      leftGroup.className = "flex items-center gap-2 min-w-0";

      const titleBtn = document.createElement("button");
      titleBtn.type = "button";
      titleBtn.title = `Select ${q.id}`;
      titleBtn.className = "text-xs font-bold text-left truncate";
      titleBtn.textContent = q.label && q.label !== q.id ? `${q.id} (${q.label})` : q.id;
      titleBtn.onclick = () => App.pickQ(q.id);
      leftGroup.appendChild(titleBtn);

      const editNameBtn = document.createElement("button");
      editNameBtn.type = "button";
      editNameBtn.className = "px-1.5 py-0.5 rounded text-[11px]";
      editNameBtn.textContent = "✏️";
      editNameBtn.title = `Edit ${q.id}`;
      editNameBtn.onclick = () => App.renameQuadrat(q.id);
      leftGroup.appendChild(editNameBtn);

      const activeDateVal = $("gDate") ? $("gDate").value : "";
      const hasPhotoForDate = (App.records[q.id] || []).some(r => r.date === activeDateVal);

      if (hasPhotoForDate) {
        const addedBadge = document.createElement("span");
        addedBadge.style.cssText = "padding:3px 9px;border-radius:7px;font-size:11px;font-weight:700;background:#dcfce7;color:#15803d;border:1px solid #86efac;white-space:nowrap;flex-shrink:0;";
        addedBadge.textContent = "✓ Photo added";
        row.append(leftGroup, addedBadge);
      } else {
        const addBtn = document.createElement("button");
        addBtn.type = "button";
        addBtn.className = "px-2 py-0.5 rounded text-[11px] font-semibold bg-sky-600 text-white shrink-0";
        addBtn.textContent = "+ Add Photo";
        addBtn.onclick = () => {
          App.selId = q.id;
          App.openPhotoModal(activeDateVal);
        };
        row.append(leftGroup, addBtn);
      }
      qList.appendChild(row);
    });

  const activeEl = $("activeQRow");
  if (activeEl && qList) {
    const topPos = activeEl.offsetTop - qList.offsetTop;
    const bottomPos = topPos + activeEl.offsetHeight;
    if (topPos < qList.scrollTop) {
      qList.scrollTop = topPos;
    } else if (bottomPos > qList.scrollTop + qList.clientHeight) {
      qList.scrollTop = bottomPos - qList.clientHeight;
    }
  }
  if (App.refreshTopDropdowns) App.refreshTopDropdowns();
  if (App.renderAssignedPlants) App.renderAssignedPlants();
  if ($("covBadge")) $("covBadge").textContent = $("gDate").value || "No date selected";
};

if ($("addDateBtn")) {
  $("addDateBtn").onclick = () => {
    const d = prompt("Enter Survey / Observation Date (YYYY-MM-DD):", new Date().toISOString().split("T").at(0));
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d.trim())) {
      if (!App.customDates.includes(d.trim())) App.customDates.push(d.trim());
      App.syncDates();
      App.renderGrid();
    }
  };
}

$("editBtn").onclick = () => {
  App.edit = !App.edit;
  $("editBtn").textContent = App.edit ? "✏️ Mark Quadrats: ON" : "✏️ Mark Quadrats: OFF";
  $("editTip").classList.toggle("hidden", !App.edit);
  App.renderGrid();
};

$("clearBtn").onclick = () => {
  App.quadrats = [];
  App.selId = null;
  App.syncDates();
  App.renderGrid();
  App.showPanel();
};

$("stage").onmousedown = e => {
  if (!App.edit || drag) return;
  e.preventDefault();
  const r = $("planImg").getBoundingClientRect();
  sx = ((e.clientX - r.left) / r.width) * 100;
  sy = ((e.clientY - r.top) / r.height) * 100;
  draw = true;
  $("preview").style.left = sx + "%";
  $("preview").style.top = sy + "%";
  $("preview").style.width = "0%";
  $("preview").style.height = "0%";
  $("preview").classList.remove("hidden");
};

window.addEventListener("mousemove", e => {
  const r = $("planImg").getBoundingClientRect();
  if (drag) {
    const q = drag.q;
    if (drag.t === 2) {
      const rad = Math.atan2(e.clientY - drag.cy, e.clientX - drag.cx);
      let deg = Math.round((rad * 180) / Math.PI + 90);
      if (deg < 0) deg += 360;
      if (e.shiftKey) deg = Math.round(deg / 15) * 15 % 360;
      q.rot = deg;
      return App.renderGrid();
    }
    const dx = ((e.clientX - drag.sx) / r.width) * 100;
    const dy = ((e.clientY - drag.sy) / r.height) * 100;
    if (drag.t === 0) {
      q.x = Math.max(0, Math.min(100 - q.w, +(drag.ox + dx).toFixed(1)));
      q.y = Math.max(0, Math.min(100 - q.h, +(drag.oy + dy).toFixed(1)));
    } else {
      q.w = Math.max(2, Math.min(100 - q.x, +(drag.ow + dx).toFixed(1)));
      q.h = Math.max(2, Math.min(100 - q.y, +(drag.oh + dy).toFixed(1)));
    }
    return App.renderGrid();
  }
  if (!draw) return;
  const cx = Math.max(0, Math.min(100, ((e.clientX - r.left) / r.width) * 100));
  const cy = Math.max(0, Math.min(100, ((e.clientY - r.top) / r.height) * 100));
  $("preview").style.left = Math.min(sx, cx) + "%";
  $("preview").style.top = Math.min(sy, cy) + "%";
  $("preview").style.width = Math.abs(cx - sx) + "%";
  $("preview").style.height = Math.abs(cy - sy) + "%";
});

window.addEventListener("mouseup", () => {
  if (drag) {
    const movedQ = drag.q;
    drag = null;
    App.pickQ(movedQ.id);
    return;
  }
  if (!draw) return;
  draw = false;
  $("preview").classList.add("hidden");
  let x = parseFloat($("preview").style.left) || sx;
  let y = parseFloat($("preview").style.top) || sy;
  let w = parseFloat($("preview").style.width) || 0;
  let h = parseFloat($("preview").style.height) || 0;
  if (w < 1.5 && h < 1.5) {
    w = 5.0; h = 7.0;
    x = Math.max(0, Math.min(100 - w, sx - w / 2));
    y = Math.max(0, Math.min(100 - h, sy - h / 2));
  }
  pending = { x: +x.toFixed(1), y: +y.toFixed(1), w: +w.toFixed(1), h: +h.toFixed(1), rot: 0 };
  const n = String(App.quadrats.length + 1).padStart(2, "0");
  $("qIdIn").value = "Q-" + n;
  $("qLblIn").value = "Q-" + n;
  $("qModal").classList.remove("hidden");
  $("qIdIn").focus();
});

$("cancelQBtn").onclick = () => { pending = null; $("qModal").classList.add("hidden"); };
$("confirmQBtn").onclick = () => {
  if (!pending || !$("qIdIn").value.trim()) return;
  const id = $("qIdIn").value.trim();
  App.quadrats.push({ id, label: $("qLblIn").value.trim() || id, ...pending });
  pending = null;
  $("qModal").classList.add("hidden");
  App.syncDates();
  App.pickQ(id);
};

// Landscape Plan + Quadrats Synchronized Zoom
let mapZoom = 1.25;
function setMapZoom(next) {
  mapZoom = Math.max(0.25, Math.min(4, +next.toFixed(2)));
  const st = $("stage");
  if (st) st.style.setProperty("width", (mapZoom * 100) + "%", "important");
  if ($("mapZRes")) $("mapZRes").textContent = Math.round(mapZoom * 100) + "%";
}

if ($("mapZIn")) $("mapZIn").onclick = () => setMapZoom(mapZoom + (mapZoom < 1 ? 0.15 : 0.25));
if ($("mapZOut")) $("mapZOut").onclick = () => setMapZoom(mapZoom - (mapZoom <= 1 ? 0.15 : 0.25));
if ($("mapZRes")) $("mapZRes").onclick = () => setMapZoom(1.25);

// Delete an entire survey date across all quadrats
App.deleteSurveyDate = function (targetDate) {
  if (!targetDate || targetDate === "No dates") return;

  let affectedCount = 0;
  Object.values(App.records || {}).forEach(list => {
    (list || []).forEach(r => { if (r.date === targetDate) affectedCount++; });
  });

  const msg = affectedCount > 0
    ? `Delete survey date "${targetDate}" and remove ${affectedCount} saved photo record(s) across all quadrats?`
    : `Remove survey date "${targetDate}" from the project?`;

  if (!confirm(msg)) return;

  App.customDates = (App.customDates || []).filter(d => d !== targetDate);

  Object.keys(App.records || {}).forEach(qid => {
    App.records[qid] = App.records[qid].filter(r => r.date !== targetDate);
    if (App.records[qid].length === 0) delete App.records[qid];
  });

  if (App.dateFolders && App.dateFolders[targetDate] !== undefined) {
    delete App.dateFolders[targetDate];
  }

  App.syncDates();
  if (App.selId) App.pickQ(App.selId);
  else App.renderGrid();
};

if ($("delDateBtn")) {
  $("delDateBtn").onclick = () => {
    const dates = App.getAllRealDates();
    if (!dates.length) return alert("No survey dates to remove.");
    const current = $("gDate").value;
    const choice = prompt(
      `Enter the survey date to delete completely:\nAvailable dates: ${dates.join(", ")}`,
      current
    );
    if (choice && dates.includes(choice.trim())) {
      App.deleteSurveyDate(choice.trim());
    } else if (choice !== null) {
      alert(`Date "${choice}" not found in: ${dates.join(", ")}`);
    }
  };
}

if ($("planAddDateBtn")) {
  $("planAddDateBtn").onclick = () => {
    const d = prompt("Enter Survey / Observation Date (YYYY-MM-DD):", new Date().toISOString().split("T").at(0));
    if (d && /^\d{4}-\d{2}-\d{2}$/.test(d.trim())) {
      if (!App.customDates.includes(d.trim())) App.customDates.push(d.trim());
      App.syncDates();
      App.renderGrid();
    } else if (d !== null) {
      alert("Please use YYYY-MM-DD format (for example: 2026-12-01).");
    }
  };
}
