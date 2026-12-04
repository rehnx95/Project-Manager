import { useEffect, useState } from "react";
import { Link, Navigate, NavLink, Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext.jsx";
import Auth from "./pages/Auth.jsx";
import Dashboard from "./pages/Dashboard.jsx";
import MyTasks from "./pages/MyTasks.jsx";
import Notes from "./pages/Notes.jsx";
import Profile from "./pages/Profile.jsx";
import Project from "./pages/Project.jsx";
import Task from "./pages/Task.jsx";
import Admin from "./pages/Admin.jsx";
import { Button } from "./components/Primitives.jsx";

const navigation = [
  { to: "/dashboard", label: "Overview", icon: "overview" },
  { to: "/projects", label: "Projects", icon: "projects" },
  { to: "/my-tasks", label: "My tasks", icon: "tasks" },
  { to: "/notes", label: "Notes", icon: "notes" },
];

function pageName(pathname) {
  if (pathname.startsWith("/projects/")) return "Project";
  if (pathname.startsWith("/tasks/")) return "Task";
  if (pathname.startsWith("/my-tasks")) return "My tasks";
  if (pathname.startsWith("/projects")) return "Projects";
  if (pathname.startsWith("/notes")) return "Notes";
  if (pathname.startsWith("/profile")) return "Profile";
  if (pathname.startsWith("/admin")) return "Admin";
  return "Overview";
}

export default function App() {
  const { token, user, signOut } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [theme, setTheme] = useState(document.documentElement.dataset.theme || "dark");
  const [sidebarCollapsed, setSidebarCollapsed] = useState(
    () => localStorage.getItem("depot_sidebar_collapsed") === "true",
  );
  const [signOutError, setSignOutError] = useState("");

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem("theme", theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute(
      "content",
      theme === "dark" ? "#050505" : "#f4f4f2",
    );
  }, [theme]);

  useEffect(() => {
    localStorage.setItem("depot_sidebar_collapsed", String(sidebarCollapsed));
  }, [sidebarCollapsed]);

  useEffect(() => {
    function handleShortcut(event) {
      const target = event.target;
      const isEditing = target instanceof HTMLElement &&
        (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName));
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "n" && !isEditing) {
        event.preventDefault();
        navigate("/projects?new=1");
      }
    }

    window.addEventListener("keydown", handleShortcut);
    return () => window.removeEventListener("keydown", handleShortcut);
  }, [navigate]);

  async function logout() {
    setSignOutError("");
    try {
      await signOut();
    } catch (error) {
      setSignOutError(error.message);
    }
  }

  if (!token) {
    return (
      <div className="auth-shell">
        <Routes>
          <Route path="*" element={<Auth />} />
        </Routes>
        {signOutError && <div className="global-notice" role="status">{signOutError}</div>}
      </div>
    );
  }

  if (location.pathname === "/login" || location.pathname === "/signup") {
    return <Navigate to="/dashboard" replace />;
  }

  return (
    <div className={`app-shell${sidebarCollapsed ? " sidebar-collapsed" : ""}`}>
      <aside className="app-sidebar">
        <div className="sidebar-topline">
          <Button
            className="sidebar-toggle"
            aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!sidebarCollapsed}
            onClick={() => setSidebarCollapsed((collapsed) => !collapsed)}
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path d={sidebarCollapsed ? "m7 4 6 6-6 6" : "m13 4-6 6 6 6"} />
            </svg>
          </Button>
          <Link className="brand" to="/dashboard" aria-label="Depot overview" title="Depot">
            <span className="brand-mark" aria-hidden="true">
              <svg viewBox="0 0 32 32" fill="none">
                <path d="M4 17h6l3-7 5 13 4-10 2 4h4" />
              </svg>
            </span>
            <span className="brand-name">Depot</span>
          </Link>
        </div>
        <div className="sidebar-navigation">
          <Link className="sidebar-primary" to="/projects?new=1" title="New project (Ctrl+N)">
            <span className="sidebar-primary-icon" aria-hidden="true">+</span>
            <span className="sidebar-primary-label">New project</span>
            <kbd>Ctrl + N</kbd>
          </Link>
          <span className="sidebar-label">Workspace</span>
          <nav className="main-nav" aria-label="Main navigation">
            {navigation.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                aria-label={item.label}
                title={item.label}
                className={({ isActive }) => isActive ? "nav-link nav-link-active" : "nav-link"}
              >
                <NavIcon name={item.icon} />
                <span className="nav-label">{item.label}</span>
              </NavLink>
            ))}
            {user?.role === "admin" && (
              <NavLink
                to="/admin"
                aria-label="Admin"
                title="Admin"
                className={({ isActive }) => isActive ? "nav-link nav-link-active" : "nav-link"}
              >
                <NavIcon name="admin" />
                <span className="nav-label">Admin</span>
              </NavLink>
            )}
          </nav>
        </div>
        <div className="sidebar-bottom">
          <NavLink className="sidebar-account" to="/profile" aria-label="My account" title="My account">
            <span className="sidebar-avatar">{(user?.email || "U").charAt(0).toUpperCase()}</span>
            <span className="sidebar-account-copy">
              <strong>My account</strong>
              <span>{user?.email || "Profile settings"}</span>
            </span>
          </NavLink>
          <div className="sidebar-actions">
            <Button
              className="theme-toggle"
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              title={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
            >
              <span className="action-icon" aria-hidden="true">{theme === "dark" ? "◐" : "◑"}</span>
              <span className="action-label">{theme === "dark" ? "Light mode" : "Dark mode"}</span>
            </Button>
            <Button aria-label="Sign out" title="Sign out" onClick={logout}>
              <span className="action-icon" aria-hidden="true">↪</span>
              <span className="action-label">Sign out</span>
            </Button>
          </div>
        </div>
      </aside>
      <div className="app-workspace">
        <header className="workspace-header">
          <div><span>Workspace</span><span className="crumb-divider">/</span><strong>{pageName(location.pathname)}</strong></div>
          <span className="workspace-user">{user?.email}</span>
        </header>
        {signOutError && <div className="global-notice" role="status">{signOutError}</div>}
        <main className="page-container">
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/projects" element={<Dashboard showProjectsOnly />} />
            <Route path="/projects/:projectId" element={<Project />} />
            <Route path="/my-tasks" element={<MyTasks />} />
            <Route path="/tasks/:taskId" element={<Task />} />
            <Route path="/notes" element={<Notes />} />
            <Route path="/profile" element={<Profile />} />
            {user?.role === "admin" && <Route path="/admin" element={<Admin />} />}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

function NavIcon({ name }) {
  return (
    <svg className="nav-icon" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      {name === "overview" && <><rect x="3" y="3" width="5" height="5" rx="1" /><rect x="12" y="3" width="5" height="5" rx="1" /><rect x="3" y="12" width="5" height="5" rx="1" /><rect x="12" y="12" width="5" height="5" rx="1" /></>}
      {name === "projects" && <><path d="M3 6.5h5l1.5 2H17v7.5H3z" /><path d="M3 6.5V5h5l1.5 2" /></>}
      {name === "tasks" && <><path d="m4 10 3 3 8-8" /><path d="M16 11v5H4V5h8" /></>}
      {name === "notes" && <><path d="M5 3.5h7l3 3V16.5h-10z" /><path d="M12 3.5v3h3M7.5 10h5M7.5 13h5" /></>}
      {name === "admin" && <><circle cx="10" cy="10" r="6.5" /><circle cx="10" cy="10" r="2" /><path d="M10 1.5v2M10 16.5v2M1.5 10h2M16.5 10h2" /></>}
    </svg>
  );
}
