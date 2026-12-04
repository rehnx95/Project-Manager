import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { membersApi, projectsApi, tasksApi } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useFetch } from "../hooks/useFetch.js";
import { Badge, Button, Dialog, Field, LoadingState, Notice, PageTitle, Panel, Progress, formatDate } from "../components/Primitives.jsx";

export default function Project() {
  const { projectId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const project = useFetch(() => projectsApi.get(projectId), [projectId]);
  const tasks = useFetch(() => projectsApi.tasks(projectId), [projectId]);
  const members = useFetch(() => membersApi.list(projectId), [projectId]);
  const activity = useFetch(() => projectsApi.activity(projectId), [projectId]);
  const [tab, setTab] = useState("tasks");
  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState(false);
  const [addingMember, setAddingMember] = useState(false);
  const [taskForm, setTaskForm] = useState({ title: "", priority: "medium", due_date: "" });
  const [memberForm, setMemberForm] = useState({ userId: "", role: "member" });
  const [projectForm, setProjectForm] = useState({ name: "", description: "", status: "active" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const record = project.data?.project || project.data;
  const taskList = Array.isArray(tasks.data) ? tasks.data : [];
  const memberList = Array.isArray(members.data) ? members.data : [];
  const currentMember = memberList.find((member) => member.user_id === user?.id);
  const canManage = currentMember?.role === "owner" || record?.permissions?.can_manage === true;
  const canAddTasks = Boolean(currentMember);
  const completed = taskList.filter((task) => task.completed).length;

  function showEdit() {
    setProjectForm({
      name: record?.project_name || record?.name || "",
      description: record?.description || "",
      status: record?.status || "active",
    });
    setError("");
    setEditing(true);
  }

  async function createTask(event) {
    event.preventDefault();
    setError("");
    if (!taskForm.title.trim()) return setError("Task title is required.");
    setBusy(true);
    try {
      await tasksApi.create(projectId, {
        title: taskForm.title.trim(),
        priority: taskForm.priority,
        due_date: taskForm.due_date ? new Date(taskForm.due_date).toISOString() : null,
      });
      setCreating(false);
      setTaskForm({ title: "", priority: "medium", due_date: "" });
      tasks.refetch();
      project.refetch();
      setMessage("Task added.");
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveProject(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await projectsApi.update(projectId, { ...projectForm, name: projectForm.name.trim() });
      setEditing(false);
      project.refetch();
      setMessage("Project updated.");
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteProject() {
    if (!window.confirm("Delete this project and its project data? This cannot be undone.")) return;
    setError("");
    try {
      await projectsApi.delete(projectId);
      navigate("/projects");
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function addMember(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await membersApi.add(projectId, memberForm.userId.trim(), { role: memberForm.role });
      setAddingMember(false);
      setMemberForm({ userId: "", role: "member" });
      members.refetch();
      setMessage("Member added.");
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  async function updateRole(member, role) {
    setError("");
    try {
      await membersApi.update(projectId, member.user_id, { role });
      members.refetch();
      setMessage("Member role updated.");
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function removeMember(member) {
    if (!window.confirm(`Remove ${member.name || member.email} from this project?`)) return;
    try {
      await membersApi.remove(projectId, member.user_id);
      members.refetch();
      setMessage("Member removed.");
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function leaveProject() {
    if (!window.confirm("Leave this project? You will lose access.")) return;
    try {
      await membersApi.leave(projectId);
      navigate("/projects");
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function toggleTask(task) {
    try {
      await tasksApi.complete(task.id);
      tasks.refetch();
      project.refetch();
    } catch (reason) {
      setError(reason.message);
    }
  }

  if (project.loading && !record) return <div className="state-message">Loading project…</div>;
  if (project.error) return <LoadingState error={project.error} onRetry={project.refetch} />;
  if (!record) return <div className="state-message">Project not found.</div>;
  const title = record.project_name || record.name || "Project";

  return (
    <section>
      <div className="breadcrumbs"><Link to="/projects">Projects</Link><span>/</span><span>{title}</span></div>
      <PageTitle
        eyebrow="Project"
        title={title}
        description={record.description || "No description yet."}
        actions={
          <>
            <Badge kind={record.status === "completed" ? "success" : "neutral"}>{record.status || "active"}</Badge>
            {canManage && <Button onClick={showEdit}>Edit</Button>}
            {canManage && <Button tone="danger" onClick={deleteProject}>Delete</Button>}
          </>
        }
      />
      {message && <Notice tone="success" onDismiss={() => setMessage("")}>{message}</Notice>}
      {error && <Notice onDismiss={() => setError("")}>{error}</Notice>}
      <Panel className="project-progress-panel">
        <div className="row-between"><span>Progress</span><span>{completed} of {taskList.length} tasks complete</span></div>
        <Progress value={taskList.length ? completed / taskList.length * 100 : 0} label="Project completion" />
      </Panel>
      <div className="tabs" role="tablist" aria-label="Project sections">
        {["tasks", "people", "activity"].map((item) => (
          <button key={item} role="tab" aria-selected={tab === item} className={tab === item ? "tab-active" : ""} onClick={() => setTab(item)}>
            {item === "people" ? `People${memberList.length ? ` · ${memberList.length}` : ""}` : item[0].toUpperCase() + item.slice(1)}
          </button>
        ))}
      </div>
      {tab === "tasks" && (
        <section>
          <div className="section-heading">
            <div><span className="eyebrow">{taskList.length} tasks</span><h2>Project tasks</h2></div>
            {canAddTasks && <Button tone="primary" onClick={() => { setError(""); setCreating(true); }}>Add task +</Button>}
          </div>
          <LoadingState loading={tasks.loading} error={tasks.error} empty={!taskList.length} emptyText="No tasks in this project." onRetry={tasks.refetch}>
            <div className="task-list">
              {taskList.map((task) => (
                <Panel className="task-row" key={task.id}>
                  <button
                    className={`task-check${task.completed ? " task-check-done" : ""}`}
                    onClick={() => toggleTask(task)}
                    disabled={!task.permissions?.can_complete}
                    aria-label={task.completed ? `Mark ${task.title} incomplete` : `Mark ${task.title} complete`}
                  >{task.completed ? "✓" : ""}</button>
                  <div className="task-row-main">
                    <Link to={`/tasks/${task.id}`} className={task.completed ? "task-done" : ""}>{task.title}</Link>
                    <span className="muted small">Due {formatDate(task.due_date, { month: "short", day: "numeric" })}</span>
                  </div>
                  <Badge kind={`priority-${task.priority || "medium"}`}>{task.priority || "medium"}</Badge>
                  <Link className="icon-link" to={`/tasks/${task.id}`} aria-label={`Open ${task.title}`}>↗</Link>
                </Panel>
              ))}
            </div>
          </LoadingState>
        </section>
      )}
      {tab === "people" && (
        <section>
          <div className="section-heading">
            <div><span className="eyebrow">{memberList.length} people</span><h2>Project members</h2></div>
            <div className="inline-actions">
              {currentMember && <Button onClick={leaveProject}>Leave project</Button>}
              {canManage && <Button tone="primary" onClick={() => { setError(""); setAddingMember(true); }}>Add member +</Button>}
            </div>
          </div>
          <LoadingState loading={members.loading} error={members.error} empty={!memberList.length} emptyText="No project members." onRetry={members.refetch}>
            <div className="member-list">
              {memberList.map((member) => (
                <Panel className="member-row" key={member.user_id}>
                  <span className="avatar">{(member.name || member.email || "?").trim().charAt(0).toUpperCase()}</span>
                  <div className="member-identity">
                    <strong>{member.name || member.email}</strong>
                    {member.username && <span>@{member.username}</span>}
                    <span>{member.email}</span>
                  </div>
                  {canManage && member.user_id !== user?.id ? (
                    <select className="control role-control" aria-label={`Role for ${member.email}`} value={member.role} onChange={(event) => updateRole(member, event.target.value)}>
                      <option value="member">Member</option><option value="owner">Owner</option>
                    </select>
                  ) : <Badge>{member.role}</Badge>}
                  {canManage && member.user_id !== user?.id && <Button tone="danger" size="small" onClick={() => removeMember(member)}>Remove</Button>}
                </Panel>
              ))}
            </div>
          </LoadingState>
        </section>
      )}
      {tab === "activity" && (
        <section>
          <div className="section-heading"><div><span className="eyebrow">History</span><h2>Recent activity</h2></div></div>
          <LoadingState loading={activity.loading} error={activity.error} empty={!activity.data?.length} emptyText="No activity recorded yet." onRetry={activity.refetch}>
            <div className="activity-list">
              {activity.data?.map((item) => (
                <Panel className="activity-row" key={item.id}>
                  <span className="activity-mark" aria-hidden="true" />
                  <div><strong>{item.actor_email || "A teammate"}</strong><p>{(item.action || "updated the project").replaceAll(".", " ")}</p></div>
                  <time>{formatDate(item.created_at)}</time>
                </Panel>
              ))}
            </div>
          </LoadingState>
        </section>
      )}
      <Dialog open={creating} title="Add a task" onClose={() => setCreating(false)}>
        <form className="form-stack" onSubmit={createTask}>
          <Field label="Task title" id="task-title">
            <input id="task-title" value={taskForm.title} onChange={(event) => setTaskForm({ ...taskForm, title: event.target.value })} required autoFocus />
          </Field>
          <Field label="Priority" id="task-priority">
            <select id="task-priority" value={taskForm.priority} onChange={(event) => setTaskForm({ ...taskForm, priority: event.target.value })}>
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
            </select>
          </Field>
          <Field label="Due date (optional)" id="task-due">
            <input id="task-due" type="datetime-local" value={taskForm.due_date} onChange={(event) => setTaskForm({ ...taskForm, due_date: event.target.value })} />
          </Field>
          <Notice>{error}</Notice>
          <div className="dialog-actions"><Button type="button" onClick={() => setCreating(false)}>Cancel</Button><Button type="submit" tone="primary" disabled={busy}>{busy ? "Adding…" : "Add task"}</Button></div>
        </form>
      </Dialog>
      <Dialog open={editing} title="Edit project" onClose={() => setEditing(false)}>
        <form className="form-stack" onSubmit={saveProject}>
          <Field label="Project name" id="edit-project-name">
            <input id="edit-project-name" value={projectForm.name} onChange={(event) => setProjectForm({ ...projectForm, name: event.target.value })} required />
          </Field>
          <Field label="Description" id="edit-project-description">
            <textarea id="edit-project-description" rows="3" value={projectForm.description} onChange={(event) => setProjectForm({ ...projectForm, description: event.target.value })} />
          </Field>
          <Field label="Status" id="edit-project-status">
            <select id="edit-project-status" value={projectForm.status} onChange={(event) => setProjectForm({ ...projectForm, status: event.target.value })}>
              <option value="active">Active</option><option value="completed">Completed</option><option value="archived">Archived</option>
            </select>
          </Field>
          <Notice>{error}</Notice>
          <div className="dialog-actions"><Button type="button" onClick={() => setEditing(false)}>Cancel</Button><Button type="submit" tone="primary" disabled={busy}>Save changes</Button></div>
        </form>
      </Dialog>
      <Dialog open={addingMember} title="Add a member" onClose={() => setAddingMember(false)}>
        <form className="form-stack" onSubmit={addMember}>
          <Field label="User ID" id="member-user-id">
            <input id="member-user-id" value={memberForm.userId} onChange={(event) => setMemberForm({ ...memberForm, userId: event.target.value })} placeholder="Paste their account ID" required />
          </Field>
          <Field label="Role" id="member-role">
            <select id="member-role" value={memberForm.role} onChange={(event) => setMemberForm({ ...memberForm, role: event.target.value })}>
              <option value="member">Member</option><option value="owner">Owner</option>
            </select>
          </Field>
          <Notice>{error}</Notice>
          <div className="dialog-actions"><Button type="button" onClick={() => setAddingMember(false)}>Cancel</Button><Button type="submit" tone="primary" disabled={busy}>{busy ? "Adding…" : "Add member"}</Button></div>
        </form>
      </Dialog>
    </section>
  );
}
