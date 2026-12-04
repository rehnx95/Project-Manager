import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { dashboardApi, projectsApi, usersApi } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useFetch } from "../hooks/useFetch.js";
import { Badge, Button, Dialog, Field, LoadingState, Notice, PageTitle, Panel, Progress } from "../components/Primitives.jsx";

const emptyProject = { name: "", description: "", status: "active" };

export default function Dashboard({ showProjectsOnly = false }) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const projects = useFetch(projectsApi.list);
  const createdProjects = useFetch(projectsApi.created);
  const summary = useFetch(dashboardApi.summary);
  const profile = useFetch(usersApi.profile);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState(emptyProject);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [projectScope, setProjectScope] = useState("all");
  const allProjects = Array.isArray(projects.data) ? projects.data : [];
  const ownedProjects = Array.isArray(createdProjects.data) ? createdProjects.data : [];
  const projectList = showProjectsOnly && projectScope === "created" ? ownedProjects : allProjects;
  const stats = summary.data?.value || summary.data || {};
  const greetingName = profile.data?.name || (user?.email || "").split("@")[0] || "there";

  useEffect(() => {
    if (new URLSearchParams(location.search).get("new") !== "1") return;
    setError("");
    setCreating(true);
    navigate(location.pathname, { replace: true });
  }, [location.pathname, location.search, navigate]);

  async function createProject(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (form.name.trim().length < 3) {
      setError("Project name must be at least 3 characters.");
      return;
    }
    setBusy(true);
    try {
      await projectsApi.create({ ...form, name: form.name.trim() });
      setCreating(false);
      setForm(emptyProject);
      projects.refetch();
      createdProjects.refetch();
      summary.refetch();
      setMessage("Project created.");
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <PageTitle
        eyebrow={showProjectsOnly ? "Workspace" : "Overview"}
        title={showProjectsOnly ? "Projects" : `Good day, ${greetingName}`}
        description={showProjectsOnly ? "Projects you own or work on." : "A clear view of your projects and tasks."}
        actions={<Button tone="primary" onClick={() => { setError(""); setCreating(true); }}>New project <span aria-hidden="true">+</span></Button>}
      />
      {message && <Notice tone="success" onDismiss={() => setMessage("")}>{message}</Notice>}
      {!showProjectsOnly && (
        <div className="stats-grid">
          <Stat label="Projects" value={stats.project_count} loading={summary.loading} />
          <Stat label="Open tasks" value={stats.pending_task_count} loading={summary.loading} />
          <Stat label="Completed" value={stats.completed_task_count} loading={summary.loading} />
          <Stat label="Total tasks" value={stats.task_count} loading={summary.loading} />
        </div>
      )}
      <div className="section-heading">
        <div>
          <span className="eyebrow">{projectList.length} {projectList.length === 1 ? "project" : "projects"}</span>
          <h2>{showProjectsOnly ? "Your projects" : "Continue working"}</h2>
        </div>
        {showProjectsOnly ? (
          <div className="scope-switch" role="tablist" aria-label="Project list">
            <button type="button" className={projectScope === "all" ? "selected" : ""} onClick={() => setProjectScope("all")}>Involved</button>
            <button type="button" className={projectScope === "created" ? "selected" : ""} onClick={() => setProjectScope("created")}>Created by me</button>
          </div>
        ) : <Link className="text-link" to="/projects">All projects <span aria-hidden="true">→</span></Link>}
      </div>
      <LoadingState
        loading={showProjectsOnly && projectScope === "created" ? createdProjects.loading : projects.loading}
        error={showProjectsOnly && projectScope === "created" ? createdProjects.error : projects.error}
        empty={!projectList.length}
        emptyText={projectScope === "created" ? "You have not created any projects." : "No projects yet. Create one to get started."}
        onRetry={showProjectsOnly && projectScope === "created" ? createdProjects.refetch : projects.refetch}
      >
        <div className="project-grid">
          {projectList.map((project) => {
            const total = Number(project.task_count || 0);
            const done = Number(project.completed_task_count || 0);
            return (
              <Panel className="project-card" key={project.id}>
                <div className="row-between">
                  <Badge kind={project.status === "completed" ? "success" : "neutral"}>{project.status || "active"}</Badge>
                  <span className="muted small">{project.role || ""}</span>
                </div>
                <Link className="card-title-link" to={`/projects/${project.id}`}><h3>{project.project_name}</h3></Link>
                <p className="project-description">{project.description || "No description yet."}</p>
                <Progress value={total ? done / total * 100 : 0} label={`${project.project_name} completion`} />
                <div className="row-between project-card-footer">
                  <span>{done} of {total} tasks complete</span>
                  <Link className="text-link" to={`/projects/${project.id}`}>Open project <span aria-hidden="true">→</span></Link>
                </div>
              </Panel>
            );
          })}
        </div>
      </LoadingState>
      <Dialog open={creating} title="Create a project" onClose={() => setCreating(false)}>
        <form className="form-stack" onSubmit={createProject}>
          <Field label="Project name" id="project-name">
            <input id="project-name" minLength={3} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required autoFocus />
          </Field>
          <Field label="Description" id="project-description">
            <textarea id="project-description" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} rows="3" />
          </Field>
          <Field label="Status" id="project-status">
            <select id="project-status" value={form.status} onChange={(event) => setForm({ ...form, status: event.target.value })}>
              <option value="active">Active</option><option value="completed">Completed</option><option value="archived">Archived</option>
            </select>
          </Field>
          <Notice>{error}</Notice>
          <div className="dialog-actions">
            <Button type="button" onClick={() => setCreating(false)}>Cancel</Button>
            <Button type="submit" tone="primary" disabled={busy}>{busy ? "Creating…" : "Create project"}</Button>
          </div>
        </form>
      </Dialog>
    </section>
  );
}

function Stat({ label, value, loading }) {
  return (
    <Panel className="stat-card">
      <span>{label}</span>
      <strong>{loading && value == null ? "…" : value ?? "—"}</strong>
    </Panel>
  );
}
