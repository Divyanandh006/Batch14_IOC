export function Loading({ label = 'Loading your banking data…' }) {
  return <div className="state-card"><span className="spinner" />{label}</div>;
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state-card error-state" role="alert">
      <span>{message}</span>
      {onRetry && <button className="button button-secondary button-small" onClick={onRetry}>Try again</button>}
    </div>
  );
}

export function EmptyState({ title, message }) {
  return <div className="empty-state"><span className="empty-mark">—</span><strong>{title}</strong><p>{message}</p></div>;
}

export function Notice({ notice, onDismiss }) {
  if (!notice) return null;
  return (
    <div className={`notice ${notice.type}`} role={notice.type === 'error' ? 'alert' : 'status'}>
      <span>{notice.message}</span>
      <button type="button" aria-label="Dismiss message" onClick={onDismiss}>×</button>
    </div>
  );
}
