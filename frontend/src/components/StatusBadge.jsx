import { STATUS_TONES } from '../utils/formatters';

export default function StatusBadge({ status, className = '' }) {
  if (!status) return null;
  const tone = STATUS_TONES[status] || 'status-neutral';
  const label = status.charAt(0).toUpperCase() + status.slice(1);
  return <span className={`status-badge ${tone} ${className}`}>{label}</span>;
}
