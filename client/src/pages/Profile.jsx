import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { commentsApi, usersApi } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useFetch } from "../hooks/useFetch.js";
import { Button, Field, LoadingState, Notice, PageTitle, Panel, formatDate } from "../components/Primitives.jsx";

export default function Profile() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const profile = useFetch(usersApi.profile);
  const comments = useFetch(commentsApi.listForUser);
  const [section, setSection] = useState("profile");
  const [form, setForm] = useState({ name: "", bio: "", username: "" });
  const [email, setEmail] = useState(user?.email || "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const missingProfile = profile.error?.status === 404;
  const commentList = Array.isArray(comments.data) ? comments.data : [];
  const displayName = form.name || user?.email || "Your profile";

  useEffect(() => {
    if (profile.data) {
      setForm({
        name: profile.data.name || "",
        bio: profile.data.bio || "",
        username: profile.data.username || "",
      });
    }
  }, [profile.data]);

  async function saveProfile(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const body = { name: form.name.trim(), bio: form.bio.trim(), username: form.username.trim() };
      if (!body.name || !body.bio || !body.username) throw new Error("Name, username, and bio are required.");
      if (!/^[A-Za-z0-9_-]{3,30}$/.test(body.username)) throw new Error("Username must be 3–30 letters, numbers, underscores, or hyphens.");
      if (missingProfile) await usersApi.createProfile(body);
      else await usersApi.updateProfile(body);
      profile.refetch();
      setMessage(missingProfile ? "Profile created." : "Profile updated.");
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  async function updateEmail(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      await usersApi.updateEmail({ email: email.trim() });
      setMessage("Email updated.");
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  async function removeComment(comment) {
    if (!window.confirm("Delete this comment?")) return;
    try {
      await commentsApi.deleteForUser(comment.id);
      comments.refetch();
      setMessage("Comment deleted.");
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function deleteAccount() {
    if (!window.confirm("Delete your account? The server may refuse while you still own or participate in project data.")) return;
    setError("");
    setBusy(true);
    try {
      await usersApi.deleteAccount();
      await signOut(false);
      navigate("/login", { replace: true });
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section>
      <PageTitle eyebrow="Personal workspace" title="Profile" description="Manage the details people see and keep your account up to date." />
      {message && <Notice tone="success" onDismiss={() => setMessage("")}>{message}</Notice>}
      {error && <Notice onDismiss={() => setError("")}>{error}</Notice>}
      <Panel className="profile-identity">
        <span className="avatar avatar-large">{displayName.charAt(0).toUpperCase()}</span>
        <div className="profile-identity-copy">
          <h2>{displayName}</h2>
          <p>{form.username ? `@${form.username} · ` : ""}{user?.email}</p>
          <span>{form.bio || "Add a short bio for your teammates."}</span>
        </div>
      </Panel>
      <div className="tabs" role="tablist" aria-label="Profile sections">
        {[["profile", "Profile"], ["account", "Account"], ["comments", "My comments"]].map(([key, label]) => (
          <button key={key} role="tab" aria-selected={section === key} className={section === key ? "tab-active" : ""} onClick={() => setSection(key)}>{label}</button>
        ))}
      </div>
      {section === "profile" && (
        <Panel className="profile-settings-panel">
          <h2>Profile information</h2>
          <p>Edit your name, username, and bio.</p>
          <LoadingState loading={profile.loading} error={profile.error && !missingProfile ? profile.error : null} onRetry={profile.refetch}>
            <form className="form-stack profile-form" onSubmit={saveProfile}>
              <div className="profile-form-grid">
                <Field label="Name" id="profile-name"><input id="profile-name" autoComplete="name" value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} required /></Field>
                <Field label="Username" id="profile-username"><input id="profile-username" autoComplete="username" maxLength="30" value={form.username} onChange={(event) => setForm({ ...form, username: event.target.value })} required /></Field>
                <Field label="Bio" id="profile-bio"><textarea id="profile-bio" rows="3" maxLength="500" value={form.bio} onChange={(event) => setForm({ ...form, bio: event.target.value })} required /></Field>
              </div>
              <div><Button type="submit" tone="primary" disabled={busy}>{busy ? "Saving…" : missingProfile ? "Create profile" : "Save changes"}</Button></div>
            </form>
          </LoadingState>
        </Panel>
      )}
      {section === "account" && (
        <Panel className="form-panel account-panel">
          <h2>Account details</h2>
          <p className="muted small">Update your sign-in email or manage your account.</p>
          <form className="form-stack" onSubmit={updateEmail}>
            <Field label="Email address" id="account-email"><input id="account-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required /></Field>
            <Button type="submit" disabled={busy}>Update email</Button>
          </form>
          <div className="danger-zone">
            <div><h3>Delete account</h3><p>Shared work is protected. Remove your project ownership and memberships before deleting your account.</p></div>
            <Button tone="danger" onClick={deleteAccount} disabled={busy}>Delete my account</Button>
          </div>
        </Panel>
      )}
      {section === "comments" && (
        <LoadingState loading={comments.loading} error={comments.error} empty={!commentList.length} emptyText="You have not commented on any tasks." onRetry={comments.refetch}>
          <div className="comment-list profile-comments">
            {commentList.map((comment) => (
              <Panel className="my-comment" key={comment.id}>
                <div><p>“{comment.body}”</p><span className="muted small">Posted {formatDate(comment.created_at)}</span></div>
                <div className="inline-actions"><Link className="text-link" to={`/tasks/${comment.task_id}`}>Open task</Link><Button size="small" onClick={() => removeComment(comment)}>Delete</Button></div>
              </Panel>
            ))}
          </div>
        </LoadingState>
      )}
    </section>
  );
}
