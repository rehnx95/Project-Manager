// ---------------------------------------------------------------------
// Endpoint catalog for the API routes mounted by app.js.
// Requests use this client origin; Vite proxies them during development.
// ---------------------------------------------------------------------
const ENDPOINTS = [
  {
    group: "Users",
    name: "Logout",
    method: "POST",
    path: "/users/logout",
    auth: true,
  },
  {
    group: "Users",
    name: "Signup",
    method: "POST",
    path: "/users/signup",
    auth: false,
    body: { email: "test@example.com", password: "secret123" },
  },
  {
    group: "Users",
    name: "Login",
    method: "POST",
    path: "/users/login",
    auth: false,
    body: { email: "test@example.com", password: "secret123" },
  },
  {
    group: "Users",
    name: "Create profile",
    method: "POST",
    path: "/users/profile",
    auth: true,
    body: { name: "Rehan", bio: "Backend dev", username: "rehan_dev" },
  },
  {
    group: "Users",
    name: "Update profile",
    method: "PATCH",
    path: "/users/profile",
    auth: true,
    body: { name: "Rehan", bio: "Updated bio" },
  },
  {
    group: "Users",
    name: "Get my profile",
    method: "GET",
    path: "/users/profile",
    auth: true,
  },
  {
    group: "Users",
    name: "Get projects I'm involved in",
    method: "GET",
    path: "/projects",
    auth: true,
  },
  {
    group: "Users",
    name: "Get my tasks (paginated)",
    method: "GET",
    path: "/tasks",
    auth: true,
    query: [
      { name: "page", value: "1" },
      { name: "limit", value: "10" },
      { name: "search", value: "design" },
      { name: "priority", value: "high" },
      { name: "completed", value: "false" },
      { name: "sort", value: "created_at" },
      { name: "order", value: "desc" },
    ],
  },
  {
    group: "Users",
    name: "Get my comments",
    method: "GET",
    path: "/users/comments",
    auth: true,
  },
  {
    group: "Dashboard",
    name: "Get dashboard summary",
    method: "GET",
    path: "/dashboard/summary",
    auth: true,
  },
  {
    group: "Users",
    name: "Delete my comment",
    method: "DELETE",
    path: "/users/comments/:comment_id",
    auth: true,
    params: [{ name: "comment_id", type: "number" }],
  },
  {
    group: "Users",
    name: "Delete my account",
    method: "DELETE",
    path: "/users",
    auth: true,
  },
  {
    group: "Users",
    name: "Update my email",
    method: "PATCH",
    path: "/users",
    auth: true,
    body: { email: "new@example.com" },
  },
  {
    group: "Admin",
    name: "Update other user's email(admin)",
    method: "PATCH",
    path: "/users/:target_id",
    auth: true,
    params: [
      { name: "target_id", type: "uuid", placeholder: "target user's id" },
    ],
    body: { email: "new@example.com" },
  },
  {
    group: "Admin",
    name: "Get all users (admin)",
    method: "GET",
    path: "/users",
    auth: true,
  },
  {
    group: "Admin",
    name: "Get user by id (admin)",
    method: "GET",
    path: "/users/:target_id",
    auth: true,
    params: [{ name: "target_id", type: "uuid" }],
  },
  {
    group: "Notes",
    name: "Create note",
    method: "POST",
    path: "/users/notes",
    auth: true,
    body: { title: "New note", body: "Note contents" },
  },
  {
    group: "Notes",
    name: "Get my notes",
    method: "GET",
    path: "/users/notes",
    auth: true,
  },
  {
    group: "Notes",
    name: "Get one note",
    method: "GET",
    path: "/users/notes/:note_id",
    auth: true,
    params: [{ name: "note_id", type: "number" }],
  },
  {
    group: "Notes",
    name: "Update note",
    method: "PATCH",
    path: "/users/notes/:note_id",
    auth: true,
    params: [{ name: "note_id", type: "number" }],
    body: { title: "Updated note", body: "Updated contents" },
  },
  {
    group: "Notes",
    name: "Delete note",
    method: "DELETE",
    path: "/users/notes/:note_id",
    auth: true,
    params: [{ name: "note_id", type: "number" }],
  },
  {
    group: "Notes",
    name: "Delete all my notes",
    method: "DELETE",
    path: "/users/notes",
    auth: true,
  },

  {
    group: "Projects",
    name: "Create project",
    method: "POST",
    path: "/projects",
    auth: true,
    body: {
      name: "New Project",
      description: "A test project",
      status: "active",
    },
  },
  {
    group: "Projects",
    name: "Get one project",
    method: "GET",
    path: "/projects/:project_id",
    auth: true,
    params: [{ name: "project_id", type: "uuid" }],
  },
  {
    group: "Projects",
    name: "Get projects I created",
    method: "GET",
    path: "/projects/created",
    auth: true,
  },
  {
    group: "Projects",
    name: "Get tasks by project",
    method: "GET",
    path: "/projects/:project_id/tasks",
    auth: true,
    params: [{ name: "project_id", type: "uuid" }],
  },
  {
    group: "Projects",
    name: "Get project activity",
    method: "GET",
    path: "/projects/:project_id/activity",
    auth: true,
    params: [{ name: "project_id", type: "uuid" }],
    query: [{ name: "limit", value: "50" }],
  },
  {
    group: "Projects",
    name: "Update project",
    method: "PATCH",
    path: "/projects/:project_id",
    auth: true,
    params: [{ name: "project_id", type: "uuid" }],
    body: {
      name: "Renamed Project",
      description: "Updated desc",
      status: "active",
    },
  },
  {
    group: "Projects",
    name: "Delete project",
    method: "DELETE",
    path: "/projects/:project_id",
    auth: true,
    params: [{ name: "project_id", type: "uuid" }],
  },

  {
    group: "Project Members",
    name: "Get my membership",
    method: "GET",
    path: "/projects/:project_id/membership",
    auth: true,
    params: [{ name: "project_id", type: "uuid" }],
  },
  {
    group: "Project Members",
    name: "Leave project",
    method: "DELETE",
    path: "/projects/:project_id/membership",
    auth: true,
    params: [{ name: "project_id", type: "uuid" }],
  },
  {
    group: "Project Members",
    name: "Add member",
    method: "POST",
    path: "/projects/:project_id/users/:target_user_id",
    auth: true,
    params: [
      { name: "project_id", type: "uuid" },
      { name: "target_user_id", type: "uuid" },
    ],
    body: { role: "member" },
  },
  {
    group: "Project Members",
    name: "Get all members",
    method: "GET",
    path: "/projects/:project_id/members",
    auth: true,
    params: [{ name: "project_id", type: "uuid" }],
  },
  {
    group: "Project Members",
    name: "Remove member",
    method: "DELETE",
    path: "/projects/:project_id/users/:target_user_id",
    auth: true,
    params: [
      { name: "project_id", type: "uuid" },
      { name: "target_user_id", type: "uuid" },
    ],
  },
  {
    group: "Project Members",
    name: "Change member role",
    method: "PATCH",
    path: "/projects/:project_id/users/:target_user_id",
    auth: true,
    params: [
      { name: "project_id", type: "uuid" },
      { name: "target_user_id", type: "uuid" },
    ],
    body: { role: "owner" },
  },

  {
    group: "Tasks",
    name: "Create task",
    method: "POST",
    path: "/projects/:project_id/tasks",
    auth: true,
    params: [{ name: "project_id", type: "uuid" }],
    body: {
      title: "New task",
      priority: "medium",
      due_date: "2030-01-15T00:00:00.000Z",
    },
  },

  {
    group: "Tasks",
    name: "Get one task",
    method: "GET",
    path: "/tasks/:task_id",
    auth: true,
    params: [{ name: "task_id", type: "number" }],
  },
  {
    group: "Tasks",
    name: "Update task",
    method: "PATCH",
    path: "/tasks/:task_id",
    auth: true,
    params: [{ name: "task_id", type: "number" }],
    body: {
      title: "Updated task",
      priority: "high",
      due_date: "2030-01-20T00:00:00.000Z",
    },
  },
  {
    group: "Tasks",
    name: "Toggle complete",
    method: "PATCH",
    path: "/tasks/:task_id/complete",
    auth: true,
    params: [{ name: "task_id", type: "number" }],
  },
  {
    group: "Tasks",
    name: "Delete task (owner only)",
    method: "DELETE",
    path: "/tasks/:task_id",
    auth: true,
    params: [{ name: "task_id", type: "number" }],
  },

  {
    group: "Tags",
    name: "Create project tag (owner only)",
    method: "POST",
    path: "/projects/:project_id/tags",
    auth: true,
    params: [{ name: "project_id", type: "uuid" }],
    body: { tag_name: "urgent" },
  },
  {
    group: "Tags",
    name: "Get project tags",
    method: "GET",
    path: "/projects/:project_id/tags",
    auth: true,
    params: [{ name: "project_id", type: "uuid" }],
  },
  {
    group: "Tags",
    name: "Add tag to task",
    method: "POST",
    path: "/tasks/:task_id/tags/:tag_id",
    auth: true,
    params: [
      { name: "task_id", type: "number" },
      { name: "tag_id", type: "number" },
    ],
  },
  {
    group: "Tags",
    name: "Get tags on task",
    method: "GET",
    path: "/tasks/:task_id/tags",
    auth: true,
    params: [{ name: "task_id", type: "number" }],
  },
  {
    group: "Tags",
    name: "Remove tag from task",
    method: "DELETE",
    path: "/tasks/:task_id/tags/:tag_id",
    auth: true,
    params: [
      { name: "task_id", type: "number" },
      { name: "tag_id", type: "number" },
    ],
  },

  {
    group: "Comments",
    name: "Create comment",
    method: "POST",
    path: "/tasks/:task_id/comments",
    auth: true,
    params: [{ name: "task_id", type: "number" }],
    body: { new_body: "This is a comment" },
  },
  {
    group: "Comments",
    name: "Get comments on task",
    method: "GET",
    path: "/tasks/:task_id/comments",
    auth: true,
    params: [{ name: "task_id", type: "number" }],
  },
  {
    group: "Comments",
    name: "Delete all comments on task (owner only)",
    method: "DELETE",
    path: "/tasks/:task_id/comments",
    auth: true,
    params: [{ name: "task_id", type: "number" }],
  },
  {
    group: "Tasks",
    name: "Get task assignees",
    method: "GET",
    path: "/tasks/:task_id/assignees",
    auth: true,
    params: [{ name: "task_id", type: "number" }],
  },
  {
    group: "Tasks",
    name: "Assign task member (owner only)",
    method: "POST",
    path: "/tasks/:task_id/assignees/:target_user_id",
    auth: true,
    params: [
      { name: "task_id", type: "number" },
      { name: "target_user_id", type: "uuid" },
    ],
  },
  {
    group: "Tasks",
    name: "Unassign task member (owner only)",
    method: "DELETE",
    path: "/tasks/:task_id/assignees/:target_user_id",
    auth: true,
    params: [
      { name: "task_id", type: "number" },
      { name: "target_user_id", type: "uuid" },
    ],
  },

  {
    group: "Testing",
    name: "Exchange owner key for access cookie",
    method: "POST",
    path: "/testing/access",
    auth: false,
    authDescription:
      "Requires the owner key in the JSON body and sets a short-lived access cookie.",
    body: { key: "" },
  },
  {
    group: "Database (owner only)",
    name: "List saved SQL queries",
    method: "GET",
    path: "/database/queries",
    auth: false,
    ownerOnly: true,
  },
  {
    group: "Database (owner only)",
    name: "Run SQL query",
    method: "POST",
    path: "/database",
    auth: false,
    ownerOnly: true,
    rawSqlBody: true,
  },
];

let activeIndex = null;
let historyLog = [];
let searchTerm = "";
let latestRequestId = 0;

const sidebar = document.getElementById("sidebar");
const sidebarList = document.getElementById("sidebarList");
const requestPanel = document.getElementById("requestPanel");
const responsePanel = document.getElementById("responsePanel");
const tokenInput = document.getElementById("tokenInput");
const tokenDot = document.getElementById("tokenDot");
const tokenStatus = document.getElementById("tokenStatus");
const scrim = document.getElementById("scrim");
const menuBtn = document.getElementById("menuBtn");
const endpointSearch = document.getElementById("endpointSearch");
const mobileTabs = document.getElementById("mobileTabs");
const originNote = document.getElementById("originNote");

// Show where requests are actually going, for sanity — no input needed,
// it's always wherever this page itself was loaded from.
originNote.textContent = window.location.origin;

// ---------------------------------------------------------------------
// Sidebar
// ---------------------------------------------------------------------
function matchesSearch(ep, term) {
  if (!term) return true;
  const hay = (
    ep.name +
    " " +
    ep.method +
    " " +
    ep.path +
    " " +
    ep.group
  ).toLowerCase();
  return hay.includes(term.toLowerCase());
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildSidebar() {
  const groups = {};
  ENDPOINTS.forEach((ep, i) => {
    if (!matchesSearch(ep, searchTerm)) return;
    groups[ep.group] = groups[ep.group] || [];
    groups[ep.group].push(i);
  });

  sidebarList.innerHTML = "";
  const groupNames = Object.keys(groups);

  if (!groupNames.length) {
    sidebarList.innerHTML = `<div class="sidebar-empty">No endpoints match "${escapeHtml(searchTerm)}".</div>`;
    return;
  }

  groupNames.forEach((groupName) => {
    const title = document.createElement("div");
    title.className = "group-title";
    title.innerHTML = `<span>${escapeHtml(groupName)}</span><span class="group-count">${groups[groupName].length}</span>`;
    sidebarList.appendChild(title);
    groups[groupName].forEach((i) => {
      const ep = ENDPOINTS[i];
      const row = document.createElement("div");
      row.className = "endpoint" + (ep.notWired ? " disabled" : "");
      row.dataset.index = i;
      row.setAttribute("role", "button");
      row.setAttribute("aria-pressed", String(i === activeIndex));
      row.setAttribute("aria-disabled", String(Boolean(ep.notWired)));
      row.tabIndex = ep.notWired ? -1 : 0;
      if (i === activeIndex) row.classList.add("active");
      row.innerHTML = `<span class="method-tag m-${ep.method}">${ep.method}</span><span class="endpoint-name">${escapeHtml(ep.name)}</span>${ep.notWired ? '<span class="not-wired-badge">no route</span>' : ""}`;
      if (ep.notWired) {
        sidebarList.appendChild(row);
        return;
      }
      row.addEventListener("click", () => {
        selectEndpoint(i);
        closeDrawer();
      });
      row.addEventListener("keydown", (e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          selectEndpoint(i);
          closeDrawer();
        }
      });
      sidebarList.appendChild(row);
    });
  });
}

function selectEndpoint(i) {
  activeIndex = i;
  persistActiveEndpoint(i);
  document.querySelectorAll(".endpoint").forEach((el) => {
    const isActive = Number(el.dataset.index) === i;
    el.classList.toggle("active", isActive);
    el.setAttribute("aria-pressed", String(isActive));
    if (isActive) el.scrollIntoView({ block: "nearest" });
  });
  renderRequestPanel(ENDPOINTS[i]);
  setMobileTab("request");
}
// ---------------------------------------------------------------------
// Mobile drawer + tabs
// ---------------------------------------------------------------------
function openDrawer() {
  sidebar.classList.add("open");
  scrim.classList.add("show");
}
function closeDrawer() {
  sidebar.classList.remove("open");
  scrim.classList.remove("show");
}
menuBtn.addEventListener("click", () => {
  sidebar.classList.contains("open") ? closeDrawer() : openDrawer();
});
scrim.addEventListener("click", closeDrawer);

function setMobileTab(tab) {
  requestPanel.classList.toggle("mobile-active", tab === "request");
  responsePanel.classList.toggle("mobile-active", tab === "response");
  document.querySelectorAll(".mobile-tabs button").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tab);
  });
}
mobileTabs.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-tab]");
  if (btn) setMobileTab(btn.dataset.tab);
});

// ---------------------------------------------------------------------
// Request panel rendering
// ---------------------------------------------------------------------
function renderRequestPanel(ep) {
  let html = `
    <div class="req-head">
      <span class="method-tag m-${ep.method}">${ep.method}</span>
      <span class="req-path">${escapeHtml(ep.path)}</span>
    </div>
    <p class="req-desc">${escapeHtml(ep.authDescription || (ep.auth ? "Requires Authorization: Bearer <token>." : ep.ownerOnly ? "Requires the owner-access cookie; no bearer token is needed." : "No auth required."))}</p>
  `;

  if (ep.notWired) {
    html += `<div class="warn-banner">This controller/service exists in code, but no route is registered for it in <code>app.js</code> yet. Sending this will return <code>404 Route not found</code>.</div>`;
  }

  const savedFields = loadFieldValues(ep);

  if (ep.params && ep.params.length) {
    html += `<div class="section-label">Path params</div>`;
    ep.params.forEach((p) => {
      const saved = savedFields["param:" + p.name];
      html += `
        <div class="param-row">
          <span class="param-name">${escapeHtml(p.name)}</span>
          <input data-param="${escapeHtml(p.name)}" value="${escapeHtml(saved || "")}" placeholder="${escapeHtml(p.placeholder || (p.type === "uuid" ? "uuid…" : "numeric id…"))}" spellcheck="false" autocapitalize="off">
        </div>`;
    });
  }

  if (ep.query && ep.query.length) {
    html += `<div class="section-label">Query params</div>`;
    ep.query.forEach((q) => {
      const saved = savedFields["query:" + q.name];
      html += `
        <div class="param-row">
          <span class="param-name">${escapeHtml(q.name)}</span>
          <input data-query="${escapeHtml(q.name)}" value="${escapeHtml(saved !== undefined ? saved : q.value || "")}" spellcheck="false" autocapitalize="off">
        </div>`;
    });
  }

  if (ep.rawSqlBody) {
    const savedSql = savedFields["body"];
    html += `
    <div class="section-label">Load a saved query</div>
    <div class="param-row">
      <select id="sqlQuerySelect" style="flex:1">
        <option value="">-- Select a demo query --</option>
      </select>
      <button type="button" class="format-btn" id="loadQueriesBtn">Load list</button>
    </div>
    <div class="json-error" id="queriesLoadError"></div>
    <div class="section-label">SQL query (paste raw SQL — no JSON needed)</div>
    <textarea class="body-editor" id="bodyEditor" spellcheck="false" placeholder="SELECT * FROM users LIMIT 10;">${escapeHtml(savedSql || "")}</textarea>
  `;
  } else if (ep.body) {
    const savedBody = savedFields["body"];
    let bodyValue =
      savedBody !== undefined
        ? savedBody
        : JSON.stringify(ep.body, null, 2);
    if (
      ep.method === "POST" &&
      ep.path === "/users/profile" &&
      savedBody !== undefined
    ) {
      try {
        const parsedBody = JSON.parse(savedBody);
        if (
          parsedBody &&
          typeof parsedBody === "object" &&
          !Array.isArray(parsedBody) &&
          !Object.prototype.hasOwnProperty.call(parsedBody, "username")
        ) {
          parsedBody.username = ep.body.username;
          bodyValue = JSON.stringify(parsedBody, null, 2);
          saveFieldValue(ep, "body", bodyValue);
        }
      } catch {
        // Keep malformed saved input visible so the user can repair it.
      }
    }
    html += `<div class="section-label">Body <button type="button" class="format-btn" id="formatBtn">format</button></div>`;
    html += `<textarea class="body-editor" id="bodyEditor" spellcheck="false">${escapeHtml(bodyValue)}</textarea>`;
    html += `<div class="json-error" id="jsonError"></div>`;
  } else {
    html += `<div class="section-label">Body (none)</div>`;
    html += `<div class="empty-note">This request has no body.</div>`;
  }

  html += `
    <div class="send-row">
      <button class="send-btn" id="sendBtn">Send request</button>
      ${ep.auth ? '<span class="auth-note"><span class="lock-icon">🔒</span> uses token above</span>' : ""}
      <span class="shortcut-hint">⌘/Ctrl + Enter to send</span>
    </div>
  `;

  requestPanel.innerHTML = html;

  // Persist any param/query/body input as the person types.
  requestPanel.querySelectorAll("[data-param]").forEach((inp) => {
    inp.addEventListener("input", () => {
      saveFieldValue(ep, "param:" + inp.dataset.param, inp.value);
      if (inp.value.trim()) {
        inp.classList.remove("invalid-field");
        inp.removeAttribute("aria-invalid");
      }
    });
  });
  requestPanel.querySelectorAll("[data-query]").forEach((inp) => {
    inp.addEventListener("input", () =>
      saveFieldValue(ep, "query:" + inp.dataset.query, inp.value),
    );
  });
  const bodyEditorEl = document.getElementById("bodyEditor");
  if (bodyEditorEl) {
    bodyEditorEl.addEventListener("input", () =>
      saveFieldValue(ep, "body", bodyEditorEl.value),
    );
  }
  if (ep.rawSqlBody) {
    let loadedQueries = [];
    const loadBtn = document.getElementById("loadQueriesBtn");
    const select = document.getElementById("sqlQuerySelect");
    const errEl = document.getElementById("queriesLoadError");

    loadBtn.addEventListener("click", async () => {
      errEl.textContent = "";
      if (window.location.protocol === "file:") {
        errEl.textContent =
          "Open /testing.html from the client app's HTTP(S) origin; local file pages cannot send same-origin API requests.";
        return;
      }
      loadBtn.disabled = true;
      loadBtn.textContent = "Loading…";
      try {
        const res = await fetch("/database/queries", {
          credentials: "same-origin",
        });
        const data = await res.json();
        if (!res.ok || !data.success) {
          throw new Error(responseErrorMessage(data, "Failed to load queries"));
        }
        loadedQueries = data.data || [];
        select.innerHTML =
          '<option value="">-- Select a demo query --</option>' +
          loadedQueries
            .map(
              (q, i) =>
                `<option value="${i}">${q.id}. ${escapeHtml(q.label)}</option>`,
            )
            .join("");
      } catch (e) {
        errEl.textContent = e.message;
      } finally {
        loadBtn.disabled = false;
        loadBtn.textContent = "Load list";
      }
    });

    select.addEventListener("change", () => {
      if (select.value === "") return;
      const q = loadedQueries[select.value];
      if (q) {
        const editor = document.getElementById("bodyEditor");
        editor.value = q.query.trim();
        editor.dispatchEvent(new Event("input", { bubbles: true }));
      }
    });
  }
  document
    .getElementById("sendBtn")
    .addEventListener("click", () => sendRequest(ep));

  const editor = document.getElementById("bodyEditor");
  if (editor) {
    editor.addEventListener("input", () => validateJsonLive());
    editor.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        sendRequest(ep);
      }
      if (e.key === "Tab") {
        e.preventDefault();
        const start = editor.selectionStart,
          end = editor.selectionEnd;
        editor.value =
          editor.value.slice(0, start) + "  " + editor.value.slice(end);
        editor.selectionStart = editor.selectionEnd = start + 2;
      }
    });
  }
  const formatBtn = document.getElementById("formatBtn");
  if (formatBtn) {
    formatBtn.addEventListener("click", () => {
      try {
        const parsed = JSON.parse(editor.value);
        editor.value = JSON.stringify(parsed, null, 2);
        validateJsonLive();
      } catch (e) {
        /* leave as-is, error already shown */
      }
    });
  }

  requestPanel.querySelectorAll("[data-param], [data-query]").forEach((inp) => {
    inp.addEventListener("keydown", (e) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        sendRequest(ep);
      }
    });
  });
}

function validateJsonLive() {
  const editor = document.getElementById("bodyEditor");
  const errEl = document.getElementById("jsonError");
  if (!editor || !errEl) return;
  try {
    JSON.parse(editor.value);
    errEl.textContent = "";
  } catch (e) {
    errEl.textContent = "Invalid JSON — " + e.message;
  }
}

// ---------------------------------------------------------------------
// JSON syntax highlight
// ---------------------------------------------------------------------
function highlightJson(obj) {
  const json = JSON.stringify(obj, null, 2);
  return json
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(
      /("(\\u[a-zA-Z0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g,
      (match) => {
        let cls = "json-num";
        if (/^"/.test(match)) {
          cls = /:$/.test(match) ? "json-key" : "json-str";
        } else if (/true|false/.test(match)) {
          cls = "json-bool";
        } else if (/null/.test(match)) {
          cls = "json-null";
        }
        return `<span class="${cls}">${match}</span>`;
      },
    );
}

// ---------------------------------------------------------------------
// Send requests through the client origin so its proxy can forward them.
// ---------------------------------------------------------------------
async function sendRequest(ep) {
  const requestId = ++latestRequestId;
  if (window.location.protocol === "file:") {
    renderResponse({
      error: true,
      status: null,
      statusText: "Open the console through the app",
      body: "This console is opened as a local file. Open /testing.html from the client app so requests and the owner-access cookie use the correct origin.",
      ms: 0,
      method: ep.method,
      path: ep.path,
    });
    setMobileTab("response");
    return;
  }
  let path = ep.path;
  let missingParam = false;

  if (ep.params) {
    for (const p of ep.params) {
      const el = document.querySelector(`[data-param="${cssEscape(p.name)}"]`);
      const val = el ? el.value.trim() : "";
      if (!val) {
        missingParam = true;
        if (el) {
          el.classList.add("invalid-field");
          el.setAttribute("aria-invalid", "true");
        }
      } else if (el) {
        el.classList.remove("invalid-field");
        el.removeAttribute("aria-invalid");
      }
      path = path.replace(
        `:${p.name}`,
        encodeURIComponent(val || `:${p.name}`),
      );
    }
  }

  if (missingParam) {
    renderResponse({
      error: true,
      status: null,
      statusText: "Missing required path param(s)",
      body: "Fill in every path param highlighted in red before sending.",
      ms: 0,
      method: ep.method,
      path,
    });
    setMobileTab("response");
    return;
  }

  let query = "";
  if (ep.query) {
    const parts = [];
    ep.query.forEach((q) => {
      const el = document.querySelector(`[data-query="${cssEscape(q.name)}"]`);
      const val = el ? el.value.trim() : "";
      if (val)
        parts.push(`${encodeURIComponent(q.name)}=${encodeURIComponent(val)}`);
    });
    if (parts.length) query = "?" + parts.join("&");
  }

  const url = path + query; // relative — resolves against window.location.origin automatically
  const requestSnapshot = captureRequestSnapshot(ep);

  const headers = { "Content-Type": "application/json" };
  const token = tokenInput.value.trim();
  if (ep.auth && token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  let bodyStr = undefined;
  if (ep.rawSqlBody) {
    const editor = document.getElementById("bodyEditor");
    const sqlQuery = editor.value.trim();
    if (!sqlQuery) {
      renderResponse({
        error: true,
        status: null,
        statusText: "Empty query",
        body: "Type or paste a SQL query first.",
        ms: 0,
        method: ep.method,
        path,
      });
      setMobileTab("response");
      return;
    }
    bodyStr = JSON.stringify({ sqlQuery }); // JS builds valid JSON + escaping for you
  } else if (ep.body) {
    const editor = document.getElementById("bodyEditor");
    try {
      const parsed = JSON.parse(editor.value);
      bodyStr = JSON.stringify(parsed);
    } catch (e) {
      renderResponse({
        error: true,
        status: null,
        statusText: "Invalid JSON in request body",
        body: e.message,
        ms: 0,
        method: ep.method,
        path,
      });
      setMobileTab("response");
      return;
    }
  }

  const sendBtn = document.getElementById("sendBtn");
  if (sendBtn) {
    sendBtn.disabled = true;
    sendBtn.textContent = "Sending…";
  }
  renderPending(ep.method, url);
  setMobileTab("response");

  const started = performance.now();
  try {
    const res = await fetch(url, {
      method: ep.method,
      headers,
      body: ep.method !== "GET" && bodyStr !== undefined ? bodyStr : undefined,
      credentials: "same-origin",
    });
    const ms = Math.round(performance.now() - started);
    const text = await res.text();
    let parsedBody = text;
    const contentType = (res.headers.get("content-type") || "").toLowerCase();
    if (contentType.includes("application/json") && text) {
      try {
        parsedBody = JSON.parse(text);
      } catch (e) {
        /* leave as text */
      }
    }
    const result = {
      error: false,
      status: res.status,
      statusText: res.statusText,
      body: parsedBody,
      ms,
      method: ep.method,
      path: url,
    };
    if (requestId === latestRequestId) {
      logHistory(result, requestSnapshot);
      renderResponse(result);
    }
  } catch (err) {
    const ms = Math.round(performance.now() - started);
    const result = {
      error: true,
      status: null,
      statusText: "Network error",
      body: err.message,
      ms,
      method: ep.method,
      path: url,
    };
    if (requestId === latestRequestId) {
      logHistory(result, requestSnapshot);
      renderResponse(result);
    }
  } finally {
    if (sendBtn && sendBtn.isConnected) {
      sendBtn.disabled = false;
      sendBtn.textContent = "Send request";
    }
  }
}

function cssEscape(str) {
  return String(str).replace(/(["\\])/g, "\\$1");
}

function responseErrorMessage(data, fallback) {
  const message = data?.error?.message;
  return typeof message === "string" && message ? message : fallback;
}

function statusClass(status, isError) {
  if (isError || status === null) return "status-err";
  if (status >= 200 && status < 400) return "status-2xx";
  if (status >= 400 && status < 500) return "status-4xx";
  return "status-5xx";
}

function renderPending(method, path) {
  responsePanel.innerHTML = `
    <div class="section-label">Response</div>
    <div class="response-request">
      <span class="method-tag m-${escapeHtml(method)}">${escapeHtml(method)}</span>
      <code>${escapeHtml(path)}</code>
    </div>
    <div class="resp-meta">
      <span class="status-badge status-pending">…</span>
    </div>
    <pre class="resp-body">waiting…</pre>
  `;
}

let lastResultRaw = "";

function renderResponse(result) {
  const cls = statusClass(result.status, result.error);
  const label = result.error ? result.status || "ERR" : result.status;
  let bodyHtml;
  if (typeof result.body === "object" && result.body !== null) {
    bodyHtml = highlightJson(result.body);
    lastResultRaw = JSON.stringify(result.body, null, 2);
  } else {
    const raw = String(result.body ?? "(empty response)");
    lastResultRaw = raw;
    bodyHtml = raw
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");
  }

  responsePanel.innerHTML = `
    <div class="section-label">Response</div>
    <div class="response-request">
      <span class="method-tag m-${escapeHtml(result.method)}">${escapeHtml(result.method)}</span>
      <code>${escapeHtml(result.path)}</code>
    </div>
    <div class="resp-meta">
      <span class="status-badge ${cls}">${escapeHtml(label)} ${escapeHtml(result.statusText || "")}</span>
      <span class="timing">${result.ms}ms</span>
      <button class="copy-btn" id="copyRespBtn">Copy</button>
    </div>
    <pre class="resp-body">${bodyHtml}</pre>
    <div class="history" id="historyWrap" style="${historyLog.length ? "" : "display:none;"}">
      <div class="history-head">
        <div class="section-label" style="margin:0;">History (this session)</div>
        <button class="history-clear" id="historyClearBtn">clear</button>
      </div>
      <div id="historyList"></div>
    </div>
  `;
  renderHistoryList();

  const copyBtn = document.getElementById("copyRespBtn");
  if (copyBtn) {
    copyBtn.addEventListener("click", () =>
      copyToClipboard(lastResultRaw, copyBtn),
    );
  }
  const clearBtn = document.getElementById("historyClearBtn");
  if (clearBtn) {
    clearBtn.addEventListener("click", () => {
      historyLog = [];
      renderHistoryList();
    });
  }
}

function copyToClipboard(text, btn) {
  const done = () => {
    const original = btn.textContent;
    btn.textContent = "Copied";
    btn.classList.add("copied");
    setTimeout(() => {
      btn.textContent = original;
      btn.classList.remove("copied");
    }, 1200);
  };
  const failed = () => {
    const original = btn.textContent;
    btn.textContent = "Copy failed";
    setTimeout(() => {
      btn.textContent = original;
    }, 1200);
  };
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard
      .writeText(text)
      .then(done)
      .catch(() => fallbackCopy(text, done, failed));
  } else {
    fallbackCopy(text, done, failed);
  }
}
function fallbackCopy(text, done, failed) {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.style.position = "fixed";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  ta.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch (e) {}
  ta.remove();
  (copied ? done : failed)();
}

function captureRequestSnapshot(ep) {
  const fields = {};
  requestPanel.querySelectorAll("[data-param]").forEach((input) => {
    fields["param:" + input.dataset.param] = input.value;
  });
  requestPanel.querySelectorAll("[data-query]").forEach((input) => {
    fields["query:" + input.dataset.query] = input.value;
  });
  const editor = document.getElementById("bodyEditor");
  if (editor) fields.body = editor.value;
  return { endpoint: ep.method + " " + ep.path, fields };
}

function logHistory(result, requestSnapshot) {
  historyLog.unshift({ ...result, requestSnapshot });
  if (historyLog.length > 25) historyLog.pop();
}

function loadHistoryRequest(index) {
  const result = historyLog[index];
  if (!result || !result.requestSnapshot) return;

  const endpointIndex = ENDPOINTS.findIndex(
    (ep) =>
      ep.method + " " + ep.path === result.requestSnapshot.endpoint,
  );
  if (endpointIndex === -1) return;
  selectEndpoint(endpointIndex);

  Object.entries(result.requestSnapshot.fields).forEach(([key, value]) => {
    const [kind, name] = key.split(":");
    const input =
      kind === "body"
        ? document.getElementById("bodyEditor")
        : requestPanel.querySelector(
            `[data-${kind}="${cssEscape(name)}"]`,
          );
    if (!input) return;
    input.value = value;
    input.dispatchEvent(new Event("input", { bubbles: true }));
  });
}

function renderHistoryList() {
  const wrap = document.getElementById("historyWrap");
  const list = document.getElementById("historyList");
  if (!wrap || !list) return;
  if (!historyLog.length) {
    wrap.style.display = "none";
    return;
  }
  wrap.style.display = "";
  list.innerHTML = historyLog
    .map((h, idx) => {
      const ok = !h.error && h.status >= 200 && h.status < 400;
      return `<div class="history-item">
      <button type="button" class="history-open" data-hist-index="${idx}" aria-label="View response for ${escapeHtml(h.method)} ${escapeHtml(h.path)}">
        <span class="hist-status ${ok ? "ok" : "bad"}">${h.error ? "ERR" : h.status}</span>
        <span>${escapeHtml(h.method)}</span>
        <span class="hist-path">${escapeHtml(h.path)}</span>
        <span class="hist-timing">${h.ms}ms</span>
      </button>
      <button type="button" class="history-load" data-hist-index="${idx}" aria-label="Load ${escapeHtml(h.method)} ${escapeHtml(h.path)} into the request editor" title="Load into editor; review before sending">Load</button>
    </div>`;
    })
    .join("");
  list.querySelectorAll(".history-open").forEach((el) => {
    el.addEventListener("click", () => {
      const idx = Number(el.dataset.histIndex);
      renderResponse(historyLog[idx]);
      setMobileTab("response");
    });
  });
  list.querySelectorAll(".history-load").forEach((el) => {
    el.addEventListener("click", () =>
      loadHistoryRequest(Number(el.dataset.histIndex)),
    );
  });
}

// ---------------------------------------------------------------------
// Search
// ---------------------------------------------------------------------
endpointSearch.addEventListener("input", (e) => {
  searchTerm = e.target.value;
  buildSidebar();
});

// ---------------------------------------------------------------------
// Token
// ---------------------------------------------------------------------
tokenInput.addEventListener("input", () => {
  updateTokenStatus();
  persistToken();
});
document.getElementById("clearTokenBtn").addEventListener("click", () => {
  tokenInput.value = "";
  updateTokenStatus();
  persistToken();
});

function updateTokenStatus() {
  const hasToken = tokenInput.value.trim().length > 0;
  tokenDot.classList.toggle("on", hasToken);
  tokenDot.title = hasToken ? "Bearer token ready" : "No bearer token set";
  tokenStatus.textContent = hasToken ? "Token ready" : "No token";
}

function tryAutoFillToken(body) {
  if (body && typeof body.data?.token === "string") {
    tokenInput.value = body.data.token;
    updateTokenStatus();
    persistToken();
  }
}
const originalRenderResponse = renderResponse;
renderResponse = function (result) {
  originalRenderResponse(result);
  tryAutoFillToken(result.body);
};

// ---------------------------------------------------------------------
// Keyboard shortcuts: "/" focuses search (unless already typing)
// ---------------------------------------------------------------------
document.addEventListener("keydown", (e) => {
  if (
    e.key === "/" &&
    !["INPUT", "TEXTAREA", "SELECT"].includes(
      document.activeElement.tagName,
    )
  ) {
    e.preventDefault();
    if (window.innerWidth <= 980) openDrawer();
    endpointSearch.focus();
  }
  if (e.key === "Escape") {
    closeDrawer();
  }
});
// ---------------------------------------------------------------------
// Persistence — token AND last-selected endpoint now survive a reload.
// ---------------------------------------------------------------------
function loadPersisted() {
  try {
    const savedToken = localStorage.getItem("apiconsole.token");
    if (savedToken) tokenInput.value = savedToken;
  } catch (e) {
    /* storage unavailable, ignore */
  }
  updateTokenStatus();
}
function persistToken() {
  try {
    localStorage.setItem("apiconsole.token", tokenInput.value);
  } catch (e) {}
}

function persistActiveEndpoint(i) {
  try {
    const ep = ENDPOINTS[i];
    localStorage.setItem(
      "apiconsole.activeEndpoint",
      ep.method + " " + ep.path,
    );
  } catch (e) {}
}

function loadPersistedEndpointIndex() {
  try {
    const saved = localStorage.getItem("apiconsole.activeEndpoint");
    if (saved) {
      const idx = ENDPOINTS.findIndex(
        (ep) => ep.method + " " + ep.path === saved,
      );
      if (idx !== -1) return idx;
    }
  } catch (e) {}
  const safeDefault = ENDPOINTS.findIndex(
    (ep) => ep.method === "GET" && !ep.notWired,
  );
  return safeDefault === -1 ? 0 : safeDefault;
}

// ---------------------------------------------------------------------
// Persistence — token, last-selected endpoint, AND any typed
// params/query/body values now survive a reload, keyed per endpoint.
// ---------------------------------------------------------------------
function endpointStorageKey(ep) {
  return "apiconsole.fields." + ep.method + " " + ep.path;
}
function loadFieldValues(ep) {
  try {
    const raw = localStorage.getItem(endpointStorageKey(ep));
    return raw ? JSON.parse(raw) : {};
  } catch (e) {
    return {};
  }
}
function saveFieldValue(ep, key, value) {
  try {
    const all = loadFieldValues(ep);
    all[key] = value;
    localStorage.setItem(endpointStorageKey(ep), JSON.stringify(all));
  } catch (e) {}
}
// ---------------------------------------------------------------------
// Init
// ---------------------------------------------------------------------
loadPersisted();
buildSidebar();
selectEndpoint(loadPersistedEndpointIndex());
