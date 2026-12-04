export const JOB_TYPE_LABELS = {
  'full-time': 'Full-time',
  'part-time': 'Part-time',
  internship: 'Internship',
  contract: 'Contract',
};

export const APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
];

export const RECRUITER_NEXT_STATUSES = [
  'Under Review',
  'Shortlisted',
  'Interview Scheduled',
  'Selected',
  'Rejected',
];

export const STATUS_TONES = {
  Applied: 'status-applied',
  'Under Review': 'status-review',
  Shortlisted: 'status-shortlisted',
  'Interview Scheduled': 'status-interview',
  Selected: 'status-selected',
  Rejected: 'status-rejected',
  pending: 'status-review',
  approved: 'status-selected',
  rejected: 'status-rejected',
  closed: 'status-neutral',
};

export function formatSalaryRange(salaryRange) {
  if (!salaryRange || (salaryRange.min == null && salaryRange.max == null)) {
    return 'Competitive compensation';
  }
  const currency = salaryRange.currency || 'INR';
  const formatAmount = (amount) => {
    if (amount == null) return '';
    if (currency === 'INR') {
      if (amount >= 100000) {
        return `₹${(amount / 100000).toLocaleString('en-IN', { maximumFractionDigits: 1 })}L`;
      }
      return `₹${Number(amount).toLocaleString('en-IN')}`;
    }
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (salaryRange.min != null && salaryRange.max != null) {
    return `${formatAmount(salaryRange.min)} – ${formatAmount(salaryRange.max)} / yr`;
  }
  if (salaryRange.min != null) return `From ${formatAmount(salaryRange.min)} / yr`;
  return `Up to ${formatAmount(salaryRange.max)} / yr`;
}

export function formatExperienceRange(experience) {
  if (!experience || (experience.min == null && experience.max == null)) {
    return 'Any experience';
  }
  const min = experience.min ?? 0;
  const max = experience.max;
  if (max != null) {
    if (min === 0 && max === 0) return 'Fresher / Entry level';
    return `${min}–${max} yrs`;
  }
  return min === 0 ? '0+ yrs' : `${min}+ yrs`;
}

export function formatDate(value, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-IN', options);
}

export function formatDateTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateInput(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().slice(0, 10);
}

export function formatFileSize(bytes) {
  if (!bytes && bytes !== 0) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function getInitials(name = 'H') {
  const parts = String(name).trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'H';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}
