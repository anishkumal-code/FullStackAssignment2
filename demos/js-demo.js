/* ==========================================================================
   Demo 05: DevTrack — Vanilla ES6+ JavaScript Job Application Tracker
   CET138 Assignment 1 — Anish Kumal (250970552)
   Demonstrates:
     - Modular IIFE pattern & 'use strict' (offline file:// safe)
     - Single source of truth state + localStorage persistence (try/catch)
     - XSS-safe DOM rendering (document.createElement + textContent)
     - Event delegation on dynamic rows
     - Debounced live search, multi-filter, & sorting (.filter/.map/.reduce/.sort)
     - Real-time client-side form validation & URL parsing
     - Simulated async/await + Promise API with loading & error retry states
     - JSON export via Blob & URL.createObjectURL
     - Undo-delete timer toast & keyboard shortcuts ('/' and 'Escape')
     - Live JS Event Log panel showing internal state transitions
   ========================================================================== */
(function () {
  "use strict";

  const STORAGE_KEY = "cet138-devtrack-apps-v1";
  const THEME_KEY = "cet138-portfolio-theme";
  const STATUSES = ["Wishlist", "Applied", "Interview", "Offer", "Rejected"];

  const SEED_DATA = [
    {
      id: "app-101",
      company: "Himalaya Digital Labs",
      role: "Junior Full Stack Developer",
      location: "Kathmandu",
      mode: "Hybrid",
      salary: 40000,
      status: "Interview",
      date: "2026-12-08",
      url: "https://example.com/jobs/101",
      notes: "Technical chat scheduled covering HTML5 semantics, CSS Grid, and REST APIs.",
      starred: true
    },
    {
      id: "app-102",
      company: "Chitwan Cloud Works",
      role: "Frontend UI Intern",
      location: "Bharatpur",
      mode: "On-site",
      salary: 22000,
      status: "Applied",
      date: "2026-12-12",
      url: "",
      notes: "Submitted ePortfolio link highlighting responsive layouts and Bootstrap 5.",
      starred: true
    },
    {
      id: "app-103",
      company: "Sagarmatha FinTech",
      role: "Backend API Trainee",
      location: "Remote",
      mode: "Remote",
      salary: 35000,
      status: "Wishlist",
      date: "2026-12-15",
      url: "https://example.com/jobs/103",
      notes: "Review Express routing and SQL joins before applying.",
      starred: false
    },
    {
      id: "app-104",
      company: "Valley Pixel Studio",
      role: "Junior JavaScript Developer",
      location: "Lalitpur",
      mode: "Hybrid",
      salary: 34000,
      status: "Offer",
      date: "2026-11-29",
      url: "",
      notes: "Sample offer entry showing Offer KPI and green pipeline segment.",
      starred: false
    }
  ];

  const MOCK_REMOTE_BATCH = [
    {
      id: "api-201",
      company: "PeakView Education",
      role: "Graduate Web Engineer",
      location: "Remote",
      mode: "Remote",
      salary: 36000,
      status: "Wishlist",
      date: "2026-12-16",
      url: "https://example.com/jobs/201",
      notes: "Imported from simulated async API response (Promise + async/await).",
      starred: false
    },
    {
      id: "api-202",
      company: "Annapurna Travel Tech",
      role: "Associate Web Developer",
      location: "Pokhara",
      mode: "Hybrid",
      salary: 33000,
      status: "Wishlist",
      date: "2026-12-16",
      url: "https://example.com/jobs/202",
      notes: "Imported from simulated async API response.",
      starred: false
    }
  ];

  /* ---------- Application State ---------- */
  const state = {
    apps: [],
    search: "",
    statusFilter: "ALL",
    modeFilter: "ALL",
    sortBy: "date-desc",
    editingId: null,
    lastDeleted: null,
    undoTimer: null,
    lastTrigger: null
  };

  /* ---------- Formatting & Helpers ---------- */
  const nprFmt = (function () {
    try {
      return new Intl.NumberFormat("en-NP");
    } catch (_) {
      return { format: function (n) { return String(n); } };
    }
  })();

  function formatSalary(val) {
    if (!val || Number(val) <= 0) return "—";
    return "NPR " + nprFmt.format(Number(val));
  }

  function isValidHttpUrl(str) {
    if (!str) return true;
    try {
      const parsed = new URL(str);
      return parsed.protocol === "http:" || parsed.protocol === "https:";
    } catch (_) {
      return false;
    }
  }

  function debounce(fn, delay) {
    let timer = null;
    return function () {
      const args = arguments;
      clearTimeout(timer);
      timer = setTimeout(function () { fn.apply(null, args); }, delay);
    };
  }

  function logEvent(tag, message) {
    const ul = document.getElementById("eventLog");
    if (!ul) return;
    const now = new Date();
    const ts = [now.getHours(), now.getMinutes(), now.getSeconds()]
      .map(function (n) { return String(n).padStart(2, "0"); })
      .join(":");

    const li = document.createElement("li");
    const timeSpan = document.createElement("span");
    timeSpan.className = "ev-time";
    timeSpan.textContent = "[" + ts + "] ";

    const tagSpan = document.createElement("span");
    tagSpan.className = "ev-tag";
    tagSpan.textContent = tag;

    const msgNode = document.createTextNode(" — " + message);
    li.appendChild(timeSpan);
    li.appendChild(tagSpan);
    li.appendChild(msgNode);
    ul.prepend(li);

    while (ul.children.length > 35) {
      ul.removeChild(ul.lastChild);
    }
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          logEvent("STORAGE_LOAD", "Restored " + parsed.length + " applications from localStorage.");
          return parsed;
        }
      }
    } catch (_) {
      logEvent("STORAGE_WARN", "localStorage unavailable; running in memory.");
    }
    logEvent("STATE_SEED", "Loaded " + SEED_DATA.length + " sample applications.");
    return SEED_DATA.map(function (item) { return Object.assign({}, item); });
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state.apps));
      logEvent("STORAGE_SAVE", "Persisted " + state.apps.length + " records via JSON.stringify().");
    } catch (_) {
      /* Ignore storage quota/security errors */
    }
  }

  /* ---------- Derived Data (.filter, .sort, .reduce) ---------- */
  function getVisibleApps() {
    const q = state.search.trim().toLowerCase();

    return state.apps
      .filter(function (app) {
        if (state.statusFilter !== "ALL" && app.status !== state.statusFilter) return false;
        if (state.modeFilter !== "ALL" && app.mode !== state.modeFilter) return false;
        if (!q) return true;
        return (
          app.company.toLowerCase().includes(q) ||
          app.role.toLowerCase().includes(q) ||
          app.location.toLowerCase().includes(q) ||
          (app.notes || "").toLowerCase().includes(q)
        );
      })
      .sort(function (a, b) {
        if (state.sortBy === "starred") {
          return Number(Boolean(b.starred)) - Number(Boolean(a.starred)) || b.date.localeCompare(a.date);
        }
        if (state.sortBy === "company-asc") return a.company.localeCompare(b.company);
        if (state.sortBy === "salary-desc") return (Number(b.salary) || 0) - (Number(a.salary) || 0);
        return b.date.localeCompare(a.date);
      });
  }

  /* ---------- Rendering (100% XSS-safe DOM creation) ---------- */
  function renderMetrics() {
    const counts = state.apps.reduce(function (acc, app) {
      acc[app.status] = (acc[app.status] || 0) + 1;
      return acc;
    }, {});

    const total = state.apps.length;
    const active = (counts.Applied || 0) + (counts.Interview || 0);
    const interviews = counts.Interview || 0;
    const offers = counts.Offer || 0;

    document.getElementById("kpiTotal").textContent = String(total);
    document.getElementById("kpiActive").textContent = String(active);
    document.getElementById("kpiInterviews").textContent = String(interviews);
    document.getElementById("kpiOffers").textContent = String(offers);

    const segBar = document.getElementById("segBar");
    const segLegend = document.getElementById("segLegend");
    segBar.textContent = "";
    segLegend.textContent = "";

    STATUSES.forEach(function (st) {
      const c = counts[st] || 0;
      if (total > 0 && c > 0) {
        const seg = document.createElement("div");
        seg.className = "seg-" + st;
        seg.style.width = ((c / total) * 100).toFixed(2) + "%";
        seg.title = st + ": " + c;
        segBar.appendChild(seg);
      }

      const item = document.createElement("span");
      item.className = "leg-item";
      const dot = document.createElement("span");
      dot.className = "leg-dot seg-" + st;
      item.appendChild(dot);
      item.appendChild(document.createTextNode(st + " (" + c + ")"));
      segLegend.appendChild(item);
    });
  }

  function renderTable() {
    const visible = getVisibleApps();
    const tbody = document.getElementById("appTbody");
    const empty = document.getElementById("emptyState");
    const countLabel = document.getElementById("visibleCount");

    countLabel.textContent = "Showing " + visible.length + " of " + state.apps.length + " applications";
    tbody.textContent = "";

    if (visible.length === 0) {
      empty.hidden = false;
      return;
    }
    empty.hidden = true;

    const frag = document.createDocumentFragment();

    visible.forEach(function (app) {
      const tr = document.createElement("tr");
      tr.dataset.id = app.id;

      // Star cell
      const tdStar = document.createElement("td");
      const starBtn = document.createElement("button");
      starBtn.type = "button";
      starBtn.className = "star-btn" + (app.starred ? " is-starred" : "");
      starBtn.textContent = app.starred ? "\u2605" : "\u2606";
      starBtn.setAttribute("aria-label", (app.starred ? "Unstar " : "Star ") + app.role);
      starBtn.setAttribute("aria-pressed", String(Boolean(app.starred)));
      starBtn.dataset.action = "star";
      tdStar.appendChild(starBtn);
      tr.appendChild(tdStar);

      // Role & Company cell
      const tdRole = document.createElement("td");
      const title = document.createElement("div");
      title.className = "role-title";
      title.textContent = app.role;
      const sub = document.createElement("div");
      sub.className = "role-sub";
      sub.textContent = app.company + (app.location ? " · " + app.location : "");
      tdRole.appendChild(title);
      tdRole.appendChild(sub);
      if (app.url && isValidHttpUrl(app.url)) {
        const link = document.createElement("a");
        link.href = app.url;
        link.target = "_blank";
        link.rel = "noopener noreferrer";
        link.style.fontSize = "0.74rem";
        link.textContent = "View posting ↗";
        tdRole.appendChild(link);
      }
      if (app.notes) {
        const note = document.createElement("div");
        note.className = "role-note";
        note.textContent = app.notes;
        tdRole.appendChild(note);
      }
      tr.appendChild(tdRole);

      // Mode cell
      const tdMode = document.createElement("td");
      const chip = document.createElement("span");
      chip.className = "mode-chip";
      chip.textContent = app.mode;
      tdMode.appendChild(chip);
      tr.appendChild(tdMode);

      // Salary cell
      const tdSal = document.createElement("td");
      tdSal.style.fontFamily = "var(--font-mono)";
      tdSal.style.fontSize = "0.8rem";
      tdSal.textContent = formatSalary(app.salary);
      tr.appendChild(tdSal);

      // Date cell
      const tdDate = document.createElement("td");
      tdDate.style.fontFamily = "var(--font-mono)";
      tdDate.style.fontSize = "0.78rem";
      tdDate.textContent = app.date;
      tr.appendChild(tdDate);

      // Status select cell
      const tdStatus = document.createElement("td");
      const sel = document.createElement("select");
      sel.className = "status-select st-" + app.status;
      sel.setAttribute("aria-label", "Change status for " + app.role);
      sel.dataset.action = "status";
      STATUSES.forEach(function (st) {
        const opt = document.createElement("option");
        opt.value = st;
        opt.textContent = st;
        if (st === app.status) opt.selected = true;
        sel.appendChild(opt);
      });
      tdStatus.appendChild(sel);
      tr.appendChild(tdStatus);

      // Actions cell
      const tdAct = document.createElement("td");
      const actWrap = document.createElement("div");
      actWrap.className = "row-actions";
      const editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-xs";
      editBtn.textContent = "Edit";
      editBtn.dataset.action = "edit";

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-xs btn-danger";
      delBtn.textContent = "Delete";
      delBtn.dataset.action = "delete";

      actWrap.appendChild(editBtn);
      actWrap.appendChild(delBtn);
      tdAct.appendChild(actWrap);
      tr.appendChild(tdAct);

      frag.appendChild(tr);
    });

    tbody.appendChild(frag);
  }

  function renderAll() {
    renderMetrics();
    renderTable();
  }

  /* ---------- Modal & Real-Time Validation ---------- */
  const fields = {
    company: function () { return document.getElementById("fCompany"); },
    role: function () { return document.getElementById("fRole"); },
    location: function () { return document.getElementById("fLocation"); },
    mode: function () { return document.getElementById("fMode"); },
    salary: function () { return document.getElementById("fSalary"); },
    status: function () { return document.getElementById("fStatus"); },
    date: function () { return document.getElementById("fDate"); },
    url: function () { return document.getElementById("fUrl"); },
    notes: function () { return document.getElementById("fNotes"); }
  };

  function setFieldError(name, msg) {
    const input = fields[name]();
    const err = document.getElementById("err-" + name);
    if (input) input.classList.toggle("is-invalid", Boolean(msg));
    if (err) err.textContent = msg || "";
  }

  function validateForm() {
    let ok = true;
    const company = fields.company().value.trim();
    const role = fields.role().value.trim();
    const salaryRaw = fields.salary().value.trim();
    const url = fields.url().value.trim();
    const date = fields.date().value;

    if (company.length < 2) { setFieldError("company", "Company name must be at least 2 characters."); ok = false; }
    else setFieldError("company", "");

    if (role.length < 3) { setFieldError("role", "Role title must be at least 3 characters."); ok = false; }
    else setFieldError("role", "");

    if (salaryRaw !== "" && (Number.isNaN(Number(salaryRaw)) || Number(salaryRaw) < 0)) {
      setFieldError("salary", "Enter a valid non-negative number."); ok = false;
    } else setFieldError("salary", "");

    if (url !== "" && !isValidHttpUrl(url)) {
      setFieldError("url", "URL must start with http:// or https://"); ok = false;
    } else setFieldError("url", "");

    if (!date) { setFieldError("date", "Please select a date."); ok = false; }
    else setFieldError("date", "");

    return ok;
  }

  function updateCharCount() {
    const len = fields.notes().value.length;
    document.getElementById("charCount").textContent = len + " / 240";
  }

  function openModal(appToEdit, triggerEl) {
    state.lastTrigger = triggerEl || document.activeElement;
    state.editingId = appToEdit ? appToEdit.id : null;
    document.getElementById("modalTitle").textContent = appToEdit ? "Edit Application" : "Add Application";
    document.getElementById("modalSubmitBtn").textContent = appToEdit ? "Save Changes" : "Add Application";

    fields.company().value = appToEdit ? appToEdit.company : "";
    fields.role().value = appToEdit ? appToEdit.role : "";
    fields.location().value = appToEdit ? appToEdit.location : "";
    fields.mode().value = appToEdit ? appToEdit.mode : "Hybrid";
    fields.salary().value = appToEdit && appToEdit.salary ? String(appToEdit.salary) : "";
    fields.status().value = appToEdit ? appToEdit.status : "Applied";
    fields.date().value = appToEdit ? appToEdit.date : new Date().toISOString().slice(0, 10);
    fields.url().value = appToEdit ? appToEdit.url : "";
    fields.notes().value = appToEdit ? appToEdit.notes : "";

    ["company", "role", "salary", "url", "date"].forEach(function (k) { setFieldError(k, ""); });
    updateCharCount();

    document.getElementById("appModal").hidden = false;
    fields.company().focus();
  }

  function closeModal() {
    const modal = document.getElementById("appModal");
    if (modal.hidden) return;
    modal.hidden = true;
    state.editingId = null;
    if (state.lastTrigger && typeof state.lastTrigger.focus === "function") {
      state.lastTrigger.focus();
    }
  }

  /* ---------- Undo Delete Toast ---------- */
  function showUndoToast(label) {
    const toast = document.getElementById("undoToast");
    document.getElementById("undoText").textContent = "Deleted " + label;
    toast.hidden = false;
    clearTimeout(state.undoTimer);
    state.undoTimer = setTimeout(function () {
      toast.hidden = true;
      state.lastDeleted = null;
    }, 6000);
  }

  /* ---------- Simulated Async Fetch API ---------- */
  function mockFetchRemoteJobs(shouldFail) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        if (shouldFail) {
          reject(new Error("Simulated 503 Service Unavailable — network timeout."));
        } else {
          resolve(MOCK_REMOTE_BATCH.map(function (j) { return Object.assign({}, j); }));
        }
      }, 650);
    });
  }

  async function syncMockApi() {
    const banner = document.getElementById("apiBanner");
    const msg = document.getElementById("apiMsg");
    const retryBtn = document.getElementById("apiRetryBtn");
    const syncBtn = document.getElementById("btnSyncApi");
    const shouldFail = document.getElementById("simErrorChk").checked;

    syncBtn.disabled = true;
    retryBtn.hidden = true;
    banner.className = "api-banner is-show is-loading";
    msg.textContent = "Fetching new junior roles via simulated async API (Promise)...";
    logEvent("ASYNC_START", "Awaiting mockFetchRemoteJobs(shouldFail=" + shouldFail + ")...");

    try {
      const incoming = await mockFetchRemoteJobs(shouldFail);
      const existingIds = new Set(state.apps.map(function (a) { return a.id; }));
      const added = incoming.filter(function (item) { return !existingIds.has(item.id); });

      if (added.length > 0) {
        state.apps = added.concat(state.apps);
        saveState();
        renderAll();
        banner.className = "api-banner is-show is-ok";
        msg.textContent = "Synced successfully: added " + added.length + " new role(s) from mock API.";
        logEvent("ASYNC_OK", "Merged " + added.length + " new records via Set deduplication.");
      } else {
        banner.className = "api-banner is-show is-ok";
        msg.textContent = "Already up to date — all mock API roles are in your tracker.";
        logEvent("ASYNC_OK", "0 new records added (all duplicates filtered out).");
      }
    } catch (err) {
      banner.className = "api-banner is-show is-err";
      msg.textContent = "Sync failed: " + err.message;
      retryBtn.hidden = false;
      logEvent("ASYNC_ERR", "Caught rejection in try/catch: " + err.message);
    } finally {
      syncBtn.disabled = false;
    }
  }

  /* ---------- Export JSON via Blob ---------- */
  function exportJson() {
    const payload = JSON.stringify({ exportedAt: new Date().toISOString(), applications: state.apps }, null, 2);
    const blob = new Blob([payload], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "devtrack-applications.json";
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    logEvent("EXPORT_JSON", "Downloaded devtrack-applications.json (" + payload.length + " bytes).");
  }

  /* ---------- Theme Sync ---------- */
  function initTheme() {
    const root = document.documentElement;
    const btn = document.getElementById("themeBtn");
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "dark" || saved === "light") root.setAttribute("data-theme", saved);
    } catch (_) {}

    function sync() {
      const dark = root.getAttribute("data-theme") === "dark";
      btn.textContent = dark ? "Light Mode" : "Dark Mode";
      btn.setAttribute("aria-pressed", String(dark));
    }
    sync();

    btn.addEventListener("click", function () {
      const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
      sync();
      logEvent("THEME_CHANGE", "Switched theme to " + next + ".");
    });
  }

  /* ---------- Initialise & Event Wiring ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    state.apps = loadState();
    renderAll();

    // Debounced live search
    const onSearch = debounce(function (val) {
      state.search = val;
      renderTable();
      logEvent("SEARCH_DEBOUNCE", "Query=" + JSON.stringify(val));
    }, 180);

    document.getElementById("searchInput").addEventListener("input", function (e) {
      onSearch(e.target.value);
    });

    document.getElementById("filterStatus").addEventListener("change", function (e) {
      state.statusFilter = e.target.value;
      renderTable();
      logEvent("FILTER", "Status filter -> " + state.statusFilter);
    });

    document.getElementById("filterMode").addEventListener("change", function (e) {
      state.modeFilter = e.target.value;
      renderTable();
      logEvent("FILTER", "Work mode -> " + state.modeFilter);
    });

    document.getElementById("sortSelect").addEventListener("change", function (e) {
      state.sortBy = e.target.value;
      renderTable();
      logEvent("SORT", "Order -> " + state.sortBy);
    });

    // Event delegation for dynamic table rows
    const tbody = document.getElementById("appTbody");
    tbody.addEventListener("click", function (e) {
      const btn = e.target.closest("button[data-action]");
      if (!btn) return;
      const tr = btn.closest("tr[data-id]");
      const id = tr ? tr.dataset.id : null;
      const idx = state.apps.findIndex(function (a) { return a.id === id; });
      if (idx === -1) return;

      const action = btn.dataset.action;
      if (action === "star") {
        state.apps[idx].starred = !state.apps[idx].starred;
        saveState();
        renderTable();
        logEvent("DELEGATE_CLICK", "Toggled star on " + id);
      } else if (action === "edit") {
        openModal(state.apps[idx], btn);
      } else if (action === "delete") {
        const removed = state.apps.splice(idx, 1)[0];
        state.lastDeleted = { item: removed, index: idx };
        saveState();
        renderAll();
        showUndoToast(removed.role + " at " + removed.company);
        logEvent("DELETE", "Removed " + removed.id + " (undo available for 6s).");
      }
    });

    tbody.addEventListener("change", function (e) {
      const sel = e.target.closest('select[data-action="status"]');
      if (!sel) return;
      const tr = sel.closest("tr[data-id]");
      const app = state.apps.find(function (a) { return a.id === (tr && tr.dataset.id); });
      if (!app) return;
      app.status = sel.value;
      saveState();
      renderAll();
      logEvent("STATUS_UPDATE", app.company + " -> " + app.status);
    });

    // Modal triggers & form submission
    document.getElementById("btnAddApp").addEventListener("click", function () { openModal(null, this); });
    document.getElementById("modalCloseBtn").addEventListener("click", closeModal);
    document.getElementById("modalCancelBtn").addEventListener("click", closeModal);
    document.getElementById("appModal").addEventListener("click", function (e) {
      if (e.target === this) closeModal();
    });

    fields.notes().addEventListener("input", updateCharCount);
    ["company", "role", "salary", "url", "date"].forEach(function (k) {
      fields[k]().addEventListener("blur", validateForm);
    });

    document.getElementById("appForm").addEventListener("submit", function (e) {
      e.preventDefault();
      if (!validateForm()) {
        logEvent("VALIDATE_FAIL", "Blocked form submit due to invalid input(s).");
        return;
      }
      const record = {
        id: state.editingId || "app-" + Date.now(),
        company: fields.company().value.trim(),
        role: fields.role().value.trim(),
        location: fields.location().value.trim() || "—",
        mode: fields.mode().value,
        salary: fields.salary().value.trim() ? Number(fields.salary().value) : 0,
        status: fields.status().value,
        date: fields.date().value,
        url: fields.url().value.trim(),
        notes: fields.notes().value.trim(),
        starred: false
      };

      if (state.editingId) {
        const idx = state.apps.findIndex(function (a) { return a.id === state.editingId; });
        if (idx !== -1) {
          record.starred = state.apps[idx].starred;
          state.apps[idx] = record;
          logEvent("UPDATE", "Edited " + record.id + " (" + record.company + ").");
        }
      } else {
        state.apps.unshift(record);
        logEvent("CREATE", "Added " + record.id + " (" + record.company + ").");
      }

      saveState();
      closeModal();
      renderAll();
    });

    // Undo toast
    document.getElementById("undoBtn").addEventListener("click", function () {
      if (!state.lastDeleted) return;
      state.apps.splice(state.lastDeleted.index, 0, state.lastDeleted.item);
      logEvent("UNDO_DELETE", "Restored " + state.lastDeleted.item.id);
      state.lastDeleted = null;
      document.getElementById("undoToast").hidden = true;
      clearTimeout(state.undoTimer);
      saveState();
      renderAll();
    });

    // Toolbar extra buttons
    document.getElementById("btnSyncApi").addEventListener("click", syncMockApi);
    document.getElementById("apiRetryBtn").addEventListener("click", function () {
      document.getElementById("simErrorChk").checked = false;
      syncMockApi();
    });
    document.getElementById("btnExport").addEventListener("click", exportJson);
    document.getElementById("btnReset").addEventListener("click", function () {
      state.apps = SEED_DATA.map(function (i) { return Object.assign({}, i); });
      state.search = "";
      state.statusFilter = "ALL";
      state.modeFilter = "ALL";
      document.getElementById("searchInput").value = "";
      document.getElementById("filterStatus").value = "ALL";
      document.getElementById("filterMode").value = "ALL";
      saveState();
      renderAll();
      logEvent("STATE_RESET", "Restored initial sample dataset.");
    });

    // Keyboard shortcuts: '/' focuses search, 'Escape' closes modal
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        closeModal();
        return;
      }
      if (e.key === "/" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        const tag = (document.activeElement && document.activeElement.tagName) || "";
        if (!["INPUT", "TEXTAREA", "SELECT"].includes(tag)) {
          e.preventDefault();
          document.getElementById("searchInput").focus();
        }
      }
    });
  });
})();
