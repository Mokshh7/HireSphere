export default function EmptyState({ icon: Icon, title, description, actionLabel, onAction, secondaryAction }) {
  return (
    <div className="empty-card">
      {Icon ? (
        <div className="empty-icon">
          <Icon size={22} strokeWidth={1.7} />
        </div>
      ) : (
        <div className="empty-rule" />
      )}
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {(actionLabel || secondaryAction) && (
        <div className="empty-actions">
          {actionLabel && onAction && (
            <button type="button" className="btn btn-primary" onClick={onAction}>
              {actionLabel}
            </button>
          )}
          {secondaryAction}
        </div>
      )}
    </div>
  );
}
