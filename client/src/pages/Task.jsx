import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { commentsApi, membersApi, tagsApi, tasksApi } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useFetch } from "../hooks/useFetch.js";
import { Badge, Button, Dialog, Field, LoadingState, Notice, PageTitle, Panel, formatDate } from "../components/Primitives.jsx";

export default function Task() {
  const { taskId } = useParams();
  const { user } = useAuth();
  const navigate = useNavigate();
  const taskQuery = useFetch(() => tasksApi.get(taskId), [taskId]);
  const task = taskQuery.data?.task || taskQuery.data;
  const projectId = task?.project_id;
  const comments = useFetch(() => commentsApi.listForTask(taskId), [taskId]);
  const assignees = useFetch(() => membersApi.assignees(taskId), [taskId]);
  const members = useFetch(() => projectId ? membersApi.list(projectId) : Promise.resolve([]), [projectId]);
  const taskTags = useFetch(() => tagsApi.listForTask(taskId), [taskId]);
  const projectTags = useFetch(() => projectId ? tagsApi.listForProject(projectId) : Promise.resolve([]), [projectId]);
  const [editing, setEditing] = useState(false);
  const [editForm, setEditForm] = useState({ title: "", priority: "medium", due_date: "" });
  const [commentBody, setCommentBody] = useState("");
  const [newTag, setNewTag] = useState("");
  const [selectedTag, setSelectedTag] = useState("");
  const [selectedMember, setSelectedMember] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const permission = task?.permissions || {};
  const commentList = Array.isArray(comments.data) ? comments.data : [];
  const assigneeList = Array.isArray(assignees.data) ? assignees.data : [];
  const memberList = Array.isArray(members.data) ? members.data : [];
  const attachedTags = Array.isArray(taskTags.data) ? taskTags.data : [];
  const allTags = Array.isArray(projectTags.data) ? projectTags.data : [];
  const availableMembers = memberList.filter((member) => !assigneeList.some((assignee) => assignee.id === member.user_id));
  const availableTags = allTags.filter((tag) => !attachedTags.some((attached) => attached.id === tag.id));

  function startEdit() {
    setEditForm({
      title: task.title || "",
      priority: task.priority || "medium",
      due_date: task.due_date ? new Date(task.due_date).toISOString().slice(0, 16) : "",
    });
    setError("");
    setEditing(true);
  }

  async function saveTask(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await tasksApi.update(taskId, {
        title: editForm.title.trim(),
        priority: editForm.priority,
        due_date: editForm.due_date ? new Date(editForm.due_date).toISOString() : null,
      });
      setEditing(false);
      taskQuery.refetch();
      setMessage("Task updated.");
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggleCompletion() {
    try {
      await tasksApi.complete(taskId);
      taskQuery.refetch();
      setMessage(task.completed ? "Task reopened." : "Task completed.");
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function deleteTask() {
    if (!window.confirm("Delete this task? This cannot be undone.")) return;
    try {
      await tasksApi.delete(taskId);
      navigate(`/projects/${projectId}`);
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function postComment(event) {
    event.preventDefault();
    if (!commentBody.trim()) return setError("Comment cannot be empty.");
    setError("");
    setBusy(true);
    try {
      await commentsApi.addToTask(taskId, { new_body: commentBody.trim() });
      setCommentBody("");
      comments.refetch();
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteComment(comment) {
    if (!window.confirm("Delete this comment?")) return;
    try {
      await commentsApi.deleteForUser(comment.id);
      comments.refetch();
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function clearComments() {
    if (!window.confirm("Delete all comments on this task?")) return;
    try {
      await commentsApi.clearForTask(taskId);
      comments.refetch();
      setMessage("Comments cleared.");
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function assignMember(event) {
    event.preventDefault();
    if (!selectedMember) return;
    try {
      await membersApi.assign(taskId, selectedMember);
      setSelectedMember("");
      assignees.refetch();
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function removeAssignee(userId) {
    try {
      await membersApi.unassign(taskId, userId);
      assignees.refetch();
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function attachTag(event) {
    event.preventDefault();
    if (!selectedTag) return;
    try {
      await tagsApi.addToTask(taskId, selectedTag);
      setSelectedTag("");
      taskTags.refetch();
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function detachTag(tagId) {
    try {
      await tagsApi.removeFromTask(taskId, tagId);
      taskTags.refetch();
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function createTag(event) {
    event.preventDefault();
    if (!newTag.trim()) return setError("Enter a tag name.");
    try {
      const created = await tagsApi.createForProject(projectId, { tag_name: newTag.trim() });
      await tagsApi.addToTask(taskId, created.id);
      setNewTag("");
      taskTags.refetch();
      projectTags.refetch();
      setMessage("Tag created and attached.");
    } catch (reason) {
      setError(reason.message);
    }
  }

  if (taskQuery.loading && !task) return <div className="state-message">Loading task…</div>;
  if (taskQuery.error) return <LoadingState error={taskQuery.error} onRetry={taskQuery.refetch} />;
  if (!task) return <div className="state-message">Task not found.</div>;
  const projectName = task.project_name || "Project";

  return (
    <section>
      <div className="breadcrumbs"><Link to="/projects">Projects</Link><span>/</span><Link to={`/projects/${projectId}`}>{projectName}</Link><span>/</span><span>Task</span></div>
      <PageTitle
        eyebrow="Task"
        title={task.title}
        description={<span>Due {formatDate(task.due_date)} · Created {formatDate(task.created_at)}</span>}
        actions={
          <>
            <Badge kind={task.completed ? "success" : "neutral"}>{task.completed ? "Done" : "To do"}</Badge>
            {permission.can_complete && <Button tone="primary" onClick={toggleCompletion}>{task.completed ? "Reopen" : "Complete task"}</Button>}
            {permission.can_edit && <Button onClick={startEdit}>Edit</Button>}
            {permission.can_delete && <Button tone="danger" onClick={deleteTask}>Delete</Button>}
          </>
        }
      />
      {message && <Notice tone="success" onDismiss={() => setMessage("")}>{message}</Notice>}
      {error && <Notice onDismiss={() => setError("")}>{error}</Notice>}
      <div className="task-detail-grid">
        <div className="task-main-column">
          <Panel className="detail-panel">
            <div className="section-heading compact"><div><span className="eyebrow">Conversation</span><h2>Comments <span className="muted">({commentList.length})</span></h2></div>{permission.can_delete && <Button tone="danger" size="small" onClick={clearComments}>Clear all</Button>}</div>
            <LoadingState loading={comments.loading} error={comments.error} empty={!commentList.length} emptyText="No comments yet." onRetry={comments.refetch}>
              <div className="comment-list">
                {commentList.map((comment) => {
                  const person = memberList.find((member) => member.user_id === comment.user_id);
                  const mine = comment.user_id === user?.id;
                  return (
                    <article className="comment-row" key={comment.id}>
                      <span className="avatar">{(person?.name || person?.email || "U").charAt(0).toUpperCase()}</span>
                      <div className="comment-body">
                        <div className="row-between"><strong>{mine ? "You" : person?.name || person?.email || "Teammate"}</strong><time>{formatDate(comment.created_at)}</time></div>
                        <p>{comment.body}</p>
                        {mine && <button className="text-button" onClick={() => deleteComment(comment)}>Delete comment</button>}
                      </div>
                    </article>
                  );
                })}
              </div>
            </LoadingState>
            <form className="comment-form" onSubmit={postComment}>
              <Field label="Add a comment" id="comment-body"><textarea id="comment-body" rows="3" value={commentBody} onChange={(event) => setCommentBody(event.target.value)} placeholder="Write a comment…" /></Field>
              <Button type="submit" tone="primary" disabled={busy}>Post comment</Button>
            </form>
          </Panel>
        </div>
        <aside className="task-side-column">
          <Panel className="detail-panel">
            <h2>Details</h2>
            <div className="detail-line"><span>Priority</span><Badge kind={`priority-${task.priority || "medium"}`}>{task.priority || "medium"}</Badge></div>
            <div className="detail-line"><span>Due date</span><strong>{formatDate(task.due_date)}</strong></div>
            <div className="detail-line"><span>Status</span><Badge kind={task.completed ? "success" : "neutral"}>{task.completed ? "Done" : "To do"}</Badge></div>
            <div className="detail-subsection">
              <h3>Assignees</h3>
              <LoadingState loading={assignees.loading} error={assignees.error} empty={!assigneeList.length} emptyText="No assignees." onRetry={assignees.refetch}>
                {assigneeList.map((person) => {
                  const member = memberList.find((item) => item.user_id === person.id);
                  return <div className="assigned-person" key={person.id}><span>{member?.name || person.email}</span>{permission.can_delete && <button className="text-button" onClick={() => removeAssignee(person.id)}>Remove</button>}</div>;
                })}
              </LoadingState>
              {permission.can_delete && (
                <form className="inline-form" onSubmit={assignMember}>
                  <select className="control" aria-label="Assign to member" value={selectedMember} onChange={(event) => setSelectedMember(event.target.value)}>
                    <option value="">Select a member</option>
                    {availableMembers.map((member) => <option key={member.user_id} value={member.user_id}>{member.name || member.email}</option>)}
                  </select>
                  <Button size="small" disabled={!selectedMember}>Assign</Button>
                </form>
              )}
            </div>
          </Panel>
          <Panel className="detail-panel">
            <h2>Tags</h2>
            <LoadingState loading={taskTags.loading} error={taskTags.error} empty={!attachedTags.length} emptyText="No tags attached." onRetry={taskTags.refetch}>
              <div className="tag-list">{attachedTags.map((tag) => <Badge key={tag.id}>{tag.tag_name}{permission.can_edit && <button className="tag-remove" aria-label={`Remove ${tag.tag_name}`} onClick={() => detachTag(tag.id)}>×</button>}</Badge>)}</div>
            </LoadingState>
            {permission.can_edit && (
              <>
                <form className="inline-form" onSubmit={attachTag}>
                  <select className="control" aria-label="Attach existing tag" value={selectedTag} onChange={(event) => setSelectedTag(event.target.value)}>
                    <option value="">Choose a tag</option>
                    {availableTags.map((tag) => <option key={tag.id} value={tag.id}>{tag.tag_name}</option>)}
                  </select>
                  <Button size="small" disabled={!selectedTag}>Attach</Button>
                </form>
                <form className="inline-form" onSubmit={createTag}>
                  <input className="control" aria-label="New tag name" placeholder="Create tag" value={newTag} onChange={(event) => setNewTag(event.target.value)} />
                  <Button size="small" disabled={!newTag.trim()}>Create</Button>
                </form>
              </>
            )}
          </Panel>
        </aside>
      </div>
      {!permission.can_edit && <p className="permission-note">You can view this task. Editing and completion are limited by project permissions.</p>}
      <Dialog open={editing} title="Edit task" onClose={() => setEditing(false)}>
        <form className="form-stack" onSubmit={saveTask}>
          <Field label="Task title" id="edit-task-title"><input id="edit-task-title" value={editForm.title} onChange={(event) => setEditForm({ ...editForm, title: event.target.value })} required /></Field>
          <Field label="Priority" id="edit-task-priority">
            <select id="edit-task-priority" value={editForm.priority} onChange={(event) => setEditForm({ ...editForm, priority: event.target.value })}>
              <option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option>
            </select>
          </Field>
          <Field label="Due date (optional)" id="edit-task-due"><input id="edit-task-due" type="datetime-local" value={editForm.due_date} onChange={(event) => setEditForm({ ...editForm, due_date: event.target.value })} /></Field>
          <Notice>{error}</Notice>
          <div className="dialog-actions"><Button type="button" onClick={() => setEditing(false)}>Cancel</Button><Button type="submit" tone="primary" disabled={busy}>Save task</Button></div>
        </form>
      </Dialog>
    </section>
  );
}
