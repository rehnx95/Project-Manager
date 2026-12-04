import { useState } from "react";
import { notesApi } from "../api/client.js";
import { useFetch } from "../hooks/useFetch.js";
import { Button, Dialog, Field, LoadingState, Notice, PageTitle, Panel, formatDate } from "../components/Primitives.jsx";

const blankNote = { title: "", body: "" };

export default function Notes() {
  const notes = useFetch(notesApi.list);
  const [dialog, setDialog] = useState(false);
  const [noteId, setNoteId] = useState(null);
  const [form, setForm] = useState(blankNote);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const noteList = Array.isArray(notes.data) ? notes.data : [];

  function startCreate() {
    setNoteId(null);
    setForm(blankNote);
    setError("");
    setDialog(true);
  }

  async function startEdit(note) {
    setBusy(true);
    setError("");
    try {
      const fullNote = await notesApi.get(note.id);
      setNoteId(note.id);
      setForm({ title: fullNote.title || "", body: fullNote.body || "" });
      setDialog(true);
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  async function saveNote(event) {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      if (noteId) await notesApi.update(noteId, form);
      else await notesApi.create(form);
      setDialog(false);
      notes.refetch();
      setMessage(noteId ? "Note updated." : "Note created.");
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  async function deleteNote(note) {
    if (!window.confirm(`Delete “${note.title}”?`)) return;
    try {
      await notesApi.delete(note.id);
      notes.refetch();
      setMessage("Note deleted.");
    } catch (reason) {
      setError(reason.message);
    }
  }

  async function clearNotes() {
    if (!window.confirm("Delete all your private notes? This cannot be undone.")) return;
    try {
      await notesApi.clear();
      notes.refetch();
      setMessage("All notes cleared.");
    } catch (reason) {
      setError(reason.message);
    }
  }

  return (
    <section>
      <PageTitle
        eyebrow="Private"
        title="Notes"
        description="A private place for thoughts and reminders."
        actions={<><Button onClick={clearNotes} disabled={!noteList.length}>Clear all</Button><Button tone="primary" onClick={startCreate}>New note +</Button></>}
      />
      {message && <Notice tone="success" onDismiss={() => setMessage("")}>{message}</Notice>}
      {error && !dialog && <Notice onDismiss={() => setError("")}>{error}</Notice>}
      <LoadingState loading={notes.loading} error={notes.error} empty={!noteList.length} emptyText="No notes yet." onRetry={notes.refetch}>
        <div className="notes-grid">
          {noteList.map((note) => (
            <Panel className="note-card" key={note.id}>
              <div className="row-between"><span className="eyebrow">Note</span><span className="muted small">{formatDate(note.updated_at || note.created_at)}</span></div>
              <h2>{note.title}</h2>
              <p>{note.body}</p>
              <div className="note-actions"><Button size="small" onClick={() => startEdit(note)} disabled={busy}>Edit</Button><Button size="small" tone="danger" onClick={() => deleteNote(note)}>Delete</Button></div>
            </Panel>
          ))}
        </div>
      </LoadingState>
      <Dialog open={dialog} title={noteId ? "Edit note" : "New note"} onClose={() => setDialog(false)}>
        <form className="form-stack" onSubmit={saveNote}>
          <Field label="Title" id="note-title"><input id="note-title" value={form.title} onChange={(event) => setForm({ ...form, title: event.target.value })} required autoFocus /></Field>
          <Field label="Note" id="note-body"><textarea id="note-body" rows="8" value={form.body} onChange={(event) => setForm({ ...form, body: event.target.value })} required /></Field>
          <Notice>{error}</Notice>
          <div className="dialog-actions"><Button type="button" onClick={() => setDialog(false)}>Cancel</Button><Button type="submit" tone="primary" disabled={busy}>{busy ? "Saving…" : "Save note"}</Button></div>
        </form>
      </Dialog>
    </section>
  );
}
