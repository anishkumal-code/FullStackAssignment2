/* ==========================================================================
   Demo 01: TaskFlow Interactive 3-Tier Full-Stack Simulator
   Simulates an asynchronous HTTP/JSON REST API and relational `tasks` table
   in browser memory + localStorage so the demo executes 100% offline.
   ========================================================================== */
(function () {
  "use strict";

  const DB_KEY = "cet138-taskflow-db-v1";
  const THEME_KEY = "cet138-portfolio-theme";

  const SEED_TASKS = [
    { id: 1, title: "Validate semantic HTML5 markup", priority: "High", completed: true, updated_at: "2026-12-14 10:15" },
    { id: 2, title: "Test responsive CSS Grid breakpoints", priority: "Medium", completed: false, updated_at: "2026-12-15 14:30" },
    { id: 3, title: "Connect frontend fetch() to REST API", priority: "High", completed: false, updated_at: "2026-12-16 09:00" }
  ];

  const LAYERS = {
    frontend: {
      title: "Frontend / Presentation Tier (Client)",
      desc: "Runs inside the user's web browser. Renders accessible structure, responsive styling, and interactive controls, then sends HTTP requests to fetch or update data.",
      items: {
        "Runs On": "User's browser (Chrome, Firefox, Safari, Edge)",
        "Core Tech": "HTML5, CSS3, Bootstrap 5, JavaScript (ES6+), React / Vue",
        "Responsibilities": "Layout, accessibility (WCAG), client-side validation UX, DOM state",
        "Communicates Via": "HTTP/HTTPS requests using fetch() or HTML forms (JSON)"
      }
    },
    api: {
      title: "API & HTTP Communication Layer",
      desc: "Acts as the structured contract between client and server. RESTful APIs map CRUD operations onto standard HTTP verbs and return predictable status codes.",
      items: {
        "Methods": "GET (read), POST (create), PUT/PATCH (update), DELETE (remove)",
        "Data Format": "JSON (JavaScript Object Notation) — lightweight & language-neutral",
        "Status Codes": "200 OK, 201 Created, 400 Bad Request, 401/403 Auth, 404 Not Found, 500 Error",
        "Security": "HTTPS/TLS encryption, CORS policies, auth tokens (JWT / sessions)"
      }
    },
    backend: {
      title: "Backend / Application Logic Tier (Server)",
      desc: "Executes on a remote server. Receives HTTP requests, enforces authentication and server-side validation, runs business logic, queries the database, and returns responses.",
      items: {
        "Runs On": "Cloud / Linux server, container, or serverless function",
        "Core Tech": "Node.js + Express, Python + Django/Flask, PHP + Laravel, Java + Spring",
        "Responsibilities": "Routing, validation, password hashing, authorisation, error handling",
        "Why Mandatory": "Client code can be inspected or bypassed; server enforces trusted rules"
      }
    },
    database: {
      title: "Database / Data Persistence Tier",
      desc: "Stores application records durably across sessions and users. Supports indexed queries, transactions, relationships, and backups.",
      items: {
        "Relational (SQL)": "PostgreSQL, MySQL, SQLite — fixed schemas, tables, joins, ACID",
        "NoSQL": "MongoDB (documents), Redis (in-memory key-value cache)",
        "Safety": "Parameterised queries / prepared statements prevent SQL injection",
        "Demo Note": "Simulated here using browser localStorage so the .zip runs offline"
      }
    },
    devops: {
      title: "Version Control, Testing & Deployment",
      desc: "Cross-cutting engineering practices that keep full-stack applications reliable, collaborative, and live for real users.",
      items: {
        "Version Control": "Git & GitHub / GitLab (branches, pull requests, commit history)",
        "Testing": "Unit tests, API integration tests, browser DevTools & W3C validation",
        "Hosting": "VPS / cloud (AWS, Render, Railway), static hosts (Netlify, GitHub Pages)",
        "Automation": "Environment variables (.env), Docker containers, CI/CD pipelines"
      }
    }
  };

  const STACKS = {
    MERN: {
      title: "MERN Stack",
      desc: "Popular JavaScript-everywhere stack using a flexible NoSQL document database.",
      items: {
        "Frontend": "React (component-based UI)",
        "Backend": "Express.js on Node.js runtime",
        "Database": "MongoDB (JSON-like BSON documents)",
        "Strength": "Single language (JavaScript) across client, server, and JSON payloads",
        "Trade-off": "Less strict schema enforcement by default than relational SQL"
      }
    },
    PERN: {
      title: "PERN Stack",
      desc: "Similar to MERN, replacing MongoDB with PostgreSQL for structured relational data.",
      items: {
        "Frontend": "React",
        "Backend": "Express.js on Node.js",
        "Database": "PostgreSQL (relational SQL)",
        "Strength": "Strong ACID transactions, complex joins, plus full-stack JavaScript",
        "Trade-off": "Requires upfront schema design and migration management"
      }
    },
    LAMP: {
      title: "LAMP Stack",
      desc: "Classic, battle-tested open-source stack powering a huge share of traditional web sites.",
      items: {
        "OS / Server": "Linux + Apache HTTP Server",
        "Backend": "PHP (often paired with Laravel)",
        "Database": "MySQL / MariaDB",
        "Strength": "Mature ecosystem, low-cost shared hosting, widely documented",
        "Trade-off": "Uses separate languages for frontend (JS) and backend (PHP)"
      }
    },
    DJANGO: {
      title: "Django + React / Bootstrap",
      desc: "Batteries-included Python backend paired with server templates or a JS frontend.",
      items: {
        "Frontend": "HTML/CSS/Bootstrap templates or React",
        "Backend": "Python + Django (built-in ORM, admin, auth)",
        "Database": "PostgreSQL / SQLite",
        "Strength": "Rapid secure development; pairs cleanly with Python data/AI tools",
        "Trade-off": "Opinionated conventions take time to customise for tiny microservices"
      }
    }
  };

  let db = loadDb();
  let reqHistory = [];
  let activeRecord = null;
  let activeTab = "request";
  let isBusy = false;

  /* ---------- Storage & Utility Helpers ---------- */
  function loadDb() {
    try {
      const raw = localStorage.getItem(DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch (_) {}
    return SEED_TASKS.map(function (t) { return Object.assign({}, t); });
  }

  function saveDb() {
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (_) {}
  }

  function nowStamp() {
    const d = new Date();
    const pad = function (n) { return String(n).padStart(2, "0"); };
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
  }

  function wait(ms) {
    return new Promise(function (resolve) { setTimeout(resolve, ms); });
  }

  /* ---------- Theme Toggle ---------- */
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
    });
  }

  /* ---------- Pipeline Highlighter ---------- */
  function setPipeline(state) {
    const ids = ["nodeClient", "nodeServer", "nodeDb", "linkHttp", "linkSql"];
    ids.forEach(function (id) {
      const el = document.getElementById(id);
      if (el) el.classList.remove("is-active", "is-ok", "is-err");
    });
    Object.keys(state.classes || {}).forEach(function (id) {
      const el = document.getElementById(id);
      if (el && state.classes[id]) el.classList.add(state.classes[id]);
    });
    const statusEl = document.getElementById("stepStatus");
    if (statusEl) statusEl.textContent = state.text || "";
  }

  /* ---------- Render Client UI & Database Table (XSS-safe textContent) ---------- */
  function renderClientAndDb(flash) {
    const list = document.getElementById("taskList");
    list.textContent = "";

    if (db.length === 0) {
      const li = document.createElement("li");
      li.className = "task-item";
      li.textContent = "No tasks stored yet. Create one above to send a POST request.";
      list.appendChild(li);
    } else {
      db.forEach(function (task) {
        const li = document.createElement("li");
        li.className = "task-item" + (task.completed ? " is-done" : "");

        const left = document.createElement("div");
        left.className = "task-left";

        const cb = document.createElement("input");
        cb.type = "checkbox";
        cb.checked = task.completed;
        cb.setAttribute("aria-label", "Toggle completion for " + task.title);
        cb.dataset.action = "toggle";
        cb.dataset.id = String(task.id);

        const title = document.createElement("span");
        title.className = "task-title";
        title.textContent = task.title;

        const prio = document.createElement("span");
        prio.className = "prio prio-" + task.priority;
        prio.textContent = task.priority;

        left.appendChild(cb);
        left.appendChild(title);
        left.appendChild(prio);

        const delBtn = document.createElement("button");
        delBtn.type = "button";
        delBtn.className = "btn btn-danger btn-xs";
        delBtn.textContent = "Delete";
        delBtn.dataset.action = "delete";
        delBtn.dataset.id = String(task.id);

        li.appendChild(left);
        li.appendChild(delBtn);
        list.appendChild(li);
      });
    }

    const tbody = document.getElementById("dbBody");
    tbody.textContent = "";
    document.getElementById("dbCount").textContent = db.length + (db.length === 1 ? " row" : " rows");

    db.forEach(function (task) {
      const tr = document.createElement("tr");
      if (flash && flash.id === task.id) {
        tr.className = flash.type === "insert" ? "flash-insert" : "flash-update";
      }
      [task.id, task.title, task.priority, String(task.completed), task.updated_at].forEach(function (val) {
        const td = document.createElement("td");
        td.textContent = String(val);
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
  }

  function showClientMessage(type, text) {
    const el = document.getElementById("clientMsg");
    el.className = "client-msg " + (type === "err" ? "is-err" : "is-ok");
    el.textContent = text;
  }

  /* ---------- Render Inspector ---------- */
  function renderInspector(rec) {
    activeRecord = rec;
    const mBadge = document.getElementById("inspMethod");
    mBadge.className = "method-badge m-" + rec.method;
    mBadge.textContent = rec.method;
    document.getElementById("inspPath").textContent = rec.path;

    const sBadge = document.getElementById("inspStatus");
    const isOk = rec.status >= 200 && rec.status < 300;
    sBadge.className = "status-badge " + (isOk ? "s-ok" : "s-err");
    sBadge.textContent = rec.status + " " + rec.statusText + " · " + rec.latency + "ms";

    const view = document.getElementById("inspCode");
    if (activeTab === "request") view.textContent = rec.httpRequest;
    else if (activeTab === "response") view.textContent = rec.httpResponse;
    else if (activeTab === "server") view.textContent = rec.expressCode;
    else view.textContent = rec.sqlCode;
  }

  function renderHistory() {
    const ul = document.getElementById("reqLog");
    ul.textContent = "";
    reqHistory.forEach(function (rec, idx) {
      const li = document.createElement("li");
      const btn = document.createElement("button");
      btn.type = "button";
      btn.dataset.logIdx = String(idx);

      const left = document.createElement("span");
      left.textContent = rec.method + " " + rec.path;
      const right = document.createElement("span");
      right.textContent = rec.status + " (" + rec.latency + "ms)";
      btn.appendChild(left);
      btn.appendChild(right);
      li.appendChild(btn);
      ul.appendChild(li);
    });
  }

  /* ---------- Core Simulated Full-Stack Request Runner ---------- */
  async function sendRequest(method, path, body) {
    if (isBusy) return;
    isBusy = true;

    const latency = 75 + Math.floor(Math.random() * 110);
    const reqJson = body ? JSON.stringify(body, null, 2) : null;
    const httpRequest =
      method + " " + path + " HTTP/1.1\n" +
      "Host: api.taskflow.local\n" +
      "Accept: application/json" +
      (reqJson ? "\nContent-Type: application/json\n\n" + reqJson : "\n\n// No request body");

    // Step 1: Client -> HTTP
    setPipeline({
      classes: { nodeClient: "is-active", linkHttp: "is-active" },
      text: "Step 1/4: Browser sends " + method + " " + path + " over HTTP..."
    });
    await wait(140);

    // Step 2: Server routing & validation
    setPipeline({
      classes: { nodeServer: "is-active" },
      text: "Step 2/4: REST API Server matches route & validates payload..."
    });
    await wait(140);

    let status = 200;
    let statusText = "OK";
    let resBody = null;
    let sqlCode = "-- No database query executed";
    let expressCode = "";
    let flash = null;
    let touchesDb = true;

    const idMatch = path.match(/^\/api\/tasks\/(\d+)$/);

    if (method === "GET" && path === "/api/tasks") {
      expressCode =
        "app.get('/api/tasks', async (req, res) => {\n" +
        "  const rows = await db.all(\n" +
        "    'SELECT id, title, priority, completed, updated_at FROM tasks ORDER BY id ASC'\n" +
        "  );\n" +
        "  res.status(200).json({ count: rows.length, data: rows });\n" +
        "});";
      sqlCode = "SELECT id, title, priority, completed, updated_at\nFROM tasks\nORDER BY id ASC;";
      resBody = { count: db.length, data: db };
    } else if (method === "POST" && path === "/api/tasks") {
      const title = body && typeof body.title === "string" ? body.title.trim() : "";
      const priority = body && ["High", "Medium", "Low"].includes(body.priority) ? body.priority : "Medium";
      expressCode =
        "app.post('/api/tasks', async (req, res) => {\n" +
        "  const title = (req.body.title || '').trim();\n" +
        "  if (title.length < 2) {\n" +
        "    return res.status(400).json({ error: 'Title must be at least 2 characters.' });\n" +
        "  }\n" +
        "  const created = await db.query(\n" +
        "    'INSERT INTO tasks (title, priority, completed, updated_at) VALUES ($1, $2, false, $3) RETURNING *',\n" +
        "    [title, req.body.priority, now()]\n" +
        "  );\n" +
        "  res.status(201).json({ data: created.rows[0] });\n" +
        "});";

      if (title.length < 2) {
        touchesDb = false;
        status = 400;
        statusText = "Bad Request";
        sqlCode = "-- Query skipped: server-side validation rejected empty/short title.\n-- Never rely solely on HTML/JS client validation!";
        resBody = { error: "Validation failed", message: "Field 'title' must contain at least 2 characters." };
      } else {
        const nextId = db.reduce(function (m, t) { return Math.max(m, t.id); }, 0) + 1;
        const created = { id: nextId, title: title, priority: priority, completed: false, updated_at: nowStamp() };
        db.push(created);
        saveDb();
        status = 201;
        statusText = "Created";
        sqlCode =
          "-- Parameterised query prevents SQL injection:\n" +
          "INSERT INTO tasks (title, priority, completed, updated_at)\n" +
          "VALUES ($1, $2, false, $3) RETURNING *;\n" +
          "-- Params: [" + JSON.stringify(title) + ", " + JSON.stringify(priority) + ", " + JSON.stringify(created.updated_at) + "]";
        resBody = { message: "Task created", data: created };
        flash = { id: created.id, type: "insert" };
      }
    } else if (method === "PATCH" && idMatch) {
      const id = Number(idMatch[1]);
      const found = db.find(function (t) { return t.id === id; });
      expressCode =
        "app.patch('/api/tasks/:id', async (req, res) => {\n" +
        "  const result = await db.query(\n" +
        "    'UPDATE tasks SET completed = $1, updated_at = $2 WHERE id = $3 RETURNING *',\n" +
        "    [Boolean(req.body.completed), now(), Number(req.params.id)]\n" +
        "  );\n" +
        "  if (!result.rows[0]) return res.status(404).json({ error: 'Task not found' });\n" +
        "  res.status(200).json({ data: result.rows[0] });\n" +
        "});";
      if (!found) {
        status = 404;
        statusText = "Not Found";
        sqlCode = "UPDATE tasks SET completed = $1 WHERE id = $2;\n-- Params: [true, " + id + "] -> 0 rows affected";
        resBody = { error: "Not Found", message: "No task exists with id " + id };
      } else {
        found.completed = Boolean(body && body.completed);
        found.updated_at = nowStamp();
        saveDb();
        sqlCode =
          "UPDATE tasks SET completed = $1, updated_at = $2\n" +
          "WHERE id = $3 RETURNING *;\n" +
          "-- Params: [" + found.completed + ", " + JSON.stringify(found.updated_at) + ", " + id + "]";
        resBody = { message: "Task updated", data: found };
        flash = { id: found.id, type: "update" };
      }
    } else if (method === "DELETE" && idMatch) {
      const id = Number(idMatch[1]);
      const idx = db.findIndex(function (t) { return t.id === id; });
      expressCode =
        "app.delete('/api/tasks/:id', async (req, res) => {\n" +
        "  const result = await db.query('DELETE FROM tasks WHERE id = $1 RETURNING id', [Number(req.params.id)]);\n" +
        "  if (!result.rowCount) return res.status(404).json({ error: 'Task not found' });\n" +
        "  res.status(200).json({ deletedId: result.rows[0].id });\n" +
        "});";
      if (idx === -1) {
        status = 404;
        statusText = "Not Found";
        sqlCode = "DELETE FROM tasks WHERE id = $1;\n-- Params: [" + id + "] -> 0 rows deleted";
        resBody = { error: "Not Found", message: "Cannot delete: task id " + id + " does not exist." };
      } else {
        db.splice(idx, 1);
        saveDb();
        sqlCode = "DELETE FROM tasks WHERE id = $1 RETURNING id;\n-- Params: [" + id + "] -> 1 row deleted";
        resBody = { message: "Task deleted", deletedId: id };
      }
    }

    // Step 3: Database (only if server validation passed)
    if (touchesDb) {
      setPipeline({
        classes: { linkSql: "is-active", nodeDb: status < 400 ? "is-active" : "is-err" },
        text: "Step 3/4: Server executes parameterised SQL against `tasks` table..."
      });
      await wait(140);
    }

    // Step 4: Response returns to Client
    const isOk = status >= 200 && status < 300;
    const httpResponse =
      "HTTP/1.1 " + status + " " + statusText + "\n" +
      "Content-Type: application/json; charset=utf-8\n" +
      "X-Simulated-Latency: " + latency + "ms\n\n" +
      JSON.stringify(resBody, null, 2);

    const record = {
      method: method,
      path: path,
      status: status,
      statusText: statusText,
      latency: latency,
      httpRequest: httpRequest,
      httpResponse: httpResponse,
      expressCode: expressCode,
      sqlCode: sqlCode
    };

    reqHistory.unshift(record);
    if (reqHistory.length > 12) reqHistory.pop();

    renderClientAndDb(flash);
    renderInspector(record);
    renderHistory();

    setPipeline({
      classes: { nodeClient: isOk ? "is-ok" : "is-err", nodeServer: isOk ? "is-ok" : "is-err", nodeDb: touchesDb && isOk ? "is-ok" : "" },
      text: "Step 4/4: " + status + " " + statusText + " JSON returned to browser — UI re-rendered (" + latency + "ms)."
    });

    if (isOk) {
      showClientMessage("ok", method + " " + path + " -> " + status + " " + statusText);
    } else {
      showClientMessage("err", method + " " + path + " -> " + status + " " + statusText + ": " + resBody.message);
    }

    isBusy = false;
  }

  /* ---------- Render Layer & Stack Explorers ---------- */
  function renderInfoCard(containerId, data) {
    const box = document.getElementById(containerId);
    box.textContent = "";
    const h3 = document.createElement("h3");
    h3.textContent = data.title;
    const p = document.createElement("p");
    p.textContent = data.desc;
    const dl = document.createElement("dl");
    dl.className = "info-dl";
    Object.keys(data.items).forEach(function (k) {
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.textContent = data.items[k];
      dl.appendChild(dt);
      dl.appendChild(dd);
    });
    box.appendChild(h3);
    box.appendChild(p);
    box.appendChild(dl);
  }

  function bindPillGroup(groupId, map, targetId, initialKey) {
    const group = document.getElementById(groupId);
    renderInfoCard(targetId, map[initialKey]);
    group.addEventListener("click", function (e) {
      const btn = e.target.closest("button[data-key]");
      if (!btn) return;
      const key = btn.getAttribute("data-key");
      if (!map[key]) return;
      group.querySelectorAll("button").forEach(function (b) {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      renderInfoCard(targetId, map[key]);
    });
  }

  /* ---------- Initialise ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    initTheme();
    renderClientAndDb();

    // Form submit -> POST /api/tasks
    document.getElementById("taskForm").addEventListener("submit", function (e) {
      e.preventDefault();
      const titleInput = document.getElementById("taskTitle");
      const prioSelect = document.getElementById("taskPriority");
      sendRequest("POST", "/api/tasks", { title: titleInput.value, priority: prioSelect.value }).then(function () {
        if (titleInput.value.trim().length >= 2) {
          titleInput.value = "";
        }
      });
    });

    // Event delegation on task list
    document.getElementById("taskList").addEventListener("click", function (e) {
      const del = e.target.closest('button[data-action="delete"]');
      if (del) {
        sendRequest("DELETE", "/api/tasks/" + del.dataset.id, null);
      }
    });

    document.getElementById("taskList").addEventListener("change", function (e) {
      const cb = e.target.closest('input[data-action="toggle"]');
      if (cb) {
        sendRequest("PATCH", "/api/tasks/" + cb.dataset.id, { completed: cb.checked });
      }
    });

    // Quick test buttons
    document.getElementById("btnGetAll").addEventListener("click", function () {
      sendRequest("GET", "/api/tasks", null);
    });
    document.getElementById("btnTest400").addEventListener("click", function () {
      sendRequest("POST", "/api/tasks", { title: "", priority: "High" });
    });
    document.getElementById("btnTest404").addEventListener("click", function () {
      sendRequest("DELETE", "/api/tasks/999", null);
    });
    document.getElementById("btnResetDb").addEventListener("click", function () {
      db = SEED_TASKS.map(function (t) { return Object.assign({}, t); });
      saveDb();
      sendRequest("GET", "/api/tasks", null);
    });

    // Inspector tabs
    document.getElementById("inspTabs").addEventListener("click", function (e) {
      const btn = e.target.closest("button[data-tab]");
      if (!btn) return;
      activeTab = btn.getAttribute("data-tab");
      this.querySelectorAll("button").forEach(function (b) {
        b.classList.toggle("is-active", b === btn);
        b.setAttribute("aria-selected", String(b === btn));
      });
      if (activeRecord) renderInspector(activeRecord);
    });

    // Request history re-inspect
    document.getElementById("reqLog").addEventListener("click", function (e) {
      const btn = e.target.closest("button[data-log-idx]");
      if (!btn) return;
      const rec = reqHistory[Number(btn.dataset.logIdx)];
      if (rec) renderInspector(rec);
    });

    // Lower interactive explorers
    bindPillGroup("layerPills", LAYERS, "layerInfo", "frontend");
    bindPillGroup("stackPills", STACKS, "stackInfo", "MERN");

    // Run initial GET so inspector starts populated with real response data
    sendRequest("GET", "/api/tasks", null);
  });
})();
