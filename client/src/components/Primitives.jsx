import { useId } from "react";

export function Button({ tone = "neutral", size = "", className = "", ...props }) {
  const classes = ["button", `button-${tone}`, size && `button-${size}`, className]
    .filter(Boolean)
    .join(" ");
  return <button className={classes} {...props} />;
}

export function Field({ label, error, id, children, ...props }) {
  const generatedId = useId();
  const fieldId = id || generatedId;
  return (
    <label className="field" htmlFor={fieldId}>
      <span className="field-label">{label}</span>
      {children || <input id={fieldId} {...props} />}
      {error && <span className="field-error" role="alert">{error}</span>}
    </label>
  );
}

export function PageTitle({ eyebrow, title, description, actions }) {
  return (
    <div className="page-title">
      <div>
        {eyebrow && <span className="eyebrow">{eyebrow}</span>}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {actions && <div className="page-actions">{actions}</div>}
    </div>
  );
}

export function Panel({ className = "", ...props }) {
  return <section className={`panel ${className}`.trim()} {...props} />;
}

export function Badge({ children, kind = "neutral" }) {
  return <span className={`badge badge-${kind}`}>{children}</span>;
}

export function Notice({ children, tone = "error", onDismiss }) {
  if (!children) return null;
  return (
    <div className={`notice notice-${tone}`} role={tone === "error" ? "alert" : "status"}>
      <span>{children}</span>
      {onDismiss && <button className="notice-dismiss" onClick={onDismiss} aria-label="Dismiss">×</button>}
    </div>
  );
}

export function LoadingState({ loading, error, empty, emptyText = "Nothing here yet.", onRetry, children }) {
  if (loading) return <div className="state-message" role="status">Loading…</div>;
  if (error) {
    return (
      <div className="state-message state-error" role="alert">
        <span>{error.message || "Could not load this information."}</span>
        {onRetry && <Button size="small" onClick={onRetry}>Try again</Button>}
      </div>
    );
  }
  if (empty) return <div className="state-message">{emptyText}</div>;
  return children;
}

export function Progress({ value, label }) {
  const percentage = Math.max(0, Math.min(100, Number(value) || 0));
  return (
    <div
      className="progress-track"
      role="progressbar"
      aria-label={label}
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow={Math.round(percentage)}
    >
      <span style={{ width: `${percentage}%` }} />
    </div>
  );
}

export function Dialog({ open, title, onClose, children, wide = false }) {
  if (!open) return null;
  return (
    <div className="dialog-scrim" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section
        className={`dialog${wide ? " dialog-wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="dialog-heading">
          <h2>{title}</h2>
          <button className="icon-button" onClick={onClose} aria-label="Close dialog">×</button>
        </div>
        {children}
      </section>
    </div>
  );
}

export function formatDate(value, options = { month: "short", day: "numeric", year: "numeric" }) {
  if (!value) return "—";
  const date = new Date(String(value).replace(" ", "T"));
  return Number.isNaN(date.getTime()) ? String(value) : date.toLocaleDateString(undefined, options);
}
