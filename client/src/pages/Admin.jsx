import { useState } from "react";
import { usersApi } from "../api/client.js";
import { useFetch } from "../hooks/useFetch.js";
import { Button, Field, LoadingState, Notice, PageTitle, Panel } from "../components/Primitives.jsx";

export default function Admin() {
  const users = useFetch(usersApi.list);
  const [lookupId, setLookupId] = useState("");
  const [lookup, setLookup] = useState(null);
  const [emailEdits, setEmailEdits] = useState({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busyId, setBusyId] = useState("");
  const userList = Array.isArray(users.data) ? users.data : [];

  async function findUser(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLookup(null);
    try {
      setLookup(await usersApi.get(lookupId.trim()));
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function saveEmail(user) {
    const email = (emailEdits[user.id] ?? user.email).trim();
    if (!email) {
      setError("Email cannot be empty.");
      return;
    }
    setBusyId(user.id);
    setError("");
    try {
      await usersApi.updateOtherEmail(user.id, { email });
      setMessage("User email updated.");
      users.refetch();
      if (lookup?.id === user.id) setLookup({ ...lookup, email });
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusyId("");
    }
  }

  return (
    <section>
      <PageTitle eyebrow="Administration" title="Users" description="Look up accounts and update user email addresses." />
      {error && <Notice onDismiss={() => setError("")}>{error}</Notice>}
      {message && <Notice tone="success" onDismiss={() => setMessage("")}>{message}</Notice>}
      <Panel className="lookup-panel">
        <div><h2>Find a user</h2><p className="muted">Search by the account UUID.</p></div>
        <form className="inline-form admin-lookup" onSubmit={findUser}>
          <Field label="User ID" id="admin-user-id"><input id="admin-user-id" value={lookupId} onChange={(event) => setLookupId(event.target.value)} required /></Field>
          <Button type="submit" tone="primary">Look up</Button>
        </form>
        {lookup && <UserRow user={lookup} email={emailEdits[lookup.id] ?? lookup.email} onEmailChange={(value) => setEmailEdits({ ...emailEdits, [lookup.id]: value })} onSave={() => saveEmail(lookup)} busy={busyId === lookup.id} />}
      </Panel>
      <div className="section-heading"><div><span className="eyebrow">{userList.length} accounts</span><h2>All users</h2></div></div>
      <LoadingState loading={users.loading} error={users.error} empty={!userList.length} emptyText="No users found." onRetry={users.refetch}>
        <div className="admin-user-list">
          {userList.map((user) => (
            <UserRow
              key={user.id}
              user={user}
              email={emailEdits[user.id] ?? user.email}
              onEmailChange={(value) => setEmailEdits({ ...emailEdits, [user.id]: value })}
              onSave={() => saveEmail(user)}
              busy={busyId === user.id}
            />
          ))}
        </div>
      </LoadingState>
    </section>
  );
}

function UserRow({ user, email, onEmailChange, onSave, busy }) {
  return (
    <Panel className="admin-user">
      <div className="admin-user-info">
        <strong>{user.name || user.email || "Account"}</strong>
        <span className="muted small">{user.id}</span>
        {user.username && <span className="muted small">@{user.username}</span>}
      </div>
      <div className="admin-email-form">
        <Field label="Email" id={`admin-email-${user.id}`}><input id={`admin-email-${user.id}`} type="email" value={email || ""} onChange={(event) => onEmailChange(event.target.value)} /></Field>
        <Button size="small" onClick={onSave} disabled={busy}>{busy ? "Saving…" : "Save"}</Button>
      </div>
    </Panel>
  );
}
