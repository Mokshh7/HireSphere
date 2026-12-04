export function SkeletonRows({ count = 4 }) {
  return (
    <div className="skeleton-list" aria-busy="true" aria-label="Loading content">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="skeleton-row">
          <div className="skeleton-box skeleton-avatar" />
          <div className="skeleton-lines">
            <div className="skeleton-line skeleton-line-lg" />
            <div className="skeleton-line skeleton-line-sm" />
          </div>
          <div className="skeleton-line skeleton-line-xs" />
        </div>
      ))}
    </div>
  );
}

export function SkeletonCards({ count = 3 }) {
  return (
    <div className="stats-grid" aria-busy="true">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="stat-card skeleton-card">
          <div className="skeleton-line skeleton-line-xs" />
          <div className="skeleton-line skeleton-line-md" />
        </div>
      ))}
    </div>
  );
}
