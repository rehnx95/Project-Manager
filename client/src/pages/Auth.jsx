import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { authApi } from "../api/client.js";
import { useAuth } from "../context/AuthContext.jsx";
import { Button, Field, Notice } from "../components/Primitives.jsx";

export default function Auth() {
  const { signIn } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [bio, setBio] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function submit(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    setSuccess("");
    try {
      if (mode === "signup") {
        if (!/^[A-Za-z0-9_-]{3,30}$/.test(username.trim())) {
          throw new Error("Username must be 3–30 letters, numbers, underscores, or hyphens.");
        }
        await authApi.signup({
          email: email.trim(),
          password,
          name: name.trim(),
          bio: bio.trim(),
          username: username.trim(),
        });
        try {
          await signIn({ email: email.trim(), password });
        } catch (reason) {
          setMode("login");
          setError(`Account created, but automatic sign in failed: ${reason.message}. Sign in to continue.`);
          return;
        }
        navigate("/dashboard", { replace: true });
        return;
      }
      await signIn({ email: email.trim(), password });
      const requestedPath = new URLSearchParams(location.search).get("returnTo");
      navigate(requestedPath?.startsWith("/") && !requestedPath.startsWith("//") ? requestedPath : "/dashboard", { replace: true });
    } catch (reason) {
      setError(reason.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <div className="auth-topline">
        <a className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none"><path d="M4 17h6l3-7 5 13 4-10 2 4h4" /></svg>
          </span>
          <span>Depot</span>
        </a>
      </div>
      <section className="auth-card">
        <span className="eyebrow">Your work, in one place</span>
        <h1>{mode === "login" ? "Welcome back" : "Create your account"}</h1>
        <p>{mode === "login" ? "Sign in to pick up where you left off." : "Set up your account and profile to get started."}</p>
        <div className="auth-switch" role="tablist" aria-label="Account action">
          <button type="button" className={mode === "login" ? "selected" : ""} onClick={() => { setMode("login"); setError(""); setSuccess(""); }}>Sign in</button>
          <button type="button" className={mode === "signup" ? "selected" : ""} onClick={() => { setMode("signup"); setError(""); setSuccess(""); }}>Create account</button>
        </div>
        <form className="form-stack" onSubmit={submit}>
          <Field label="Email" id="auth-email">
            <input id="auth-email" type="email" autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} required />
          </Field>
          <Field label="Password" id="auth-password">
            <input id="auth-password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} minLength={mode === "signup" ? 8 : undefined} value={password} onChange={(event) => setPassword(event.target.value)} required />
          </Field>
          {mode === "signup" && (
            <div className="signup-profile-fields">
              <span className="eyebrow">Your profile</span>
              <Field label="Name" id="auth-name">
                <input id="auth-name" autoComplete="name" value={name} onChange={(event) => setName(event.target.value)} required />
              </Field>
              <Field label="Username" id="auth-username">
                <input id="auth-username" autoComplete="username" minLength={3} maxLength={30} value={username} onChange={(event) => setUsername(event.target.value)} required />
              </Field>
              <Field label="Bio" id="auth-bio">
                <textarea id="auth-bio" rows="3" maxLength={500} value={bio} onChange={(event) => setBio(event.target.value)} required />
              </Field>
            </div>
          )}
          <Notice>{error}</Notice>
          <Notice tone="success">{success}</Notice>
          <Button type="submit" tone="primary" disabled={busy}>
            {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
          </Button>
        </form>
        <p className="auth-footnote">Personal project workspace</p>
      </section>
    </main>
  );
}
