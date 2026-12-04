const SAVED_JOBS_PREFIX = 'hiresphere_saved_jobs_';
const RECRUITER_JOBS_PREFIX = 'hiresphere_recruiter_jobs_';
const PENDING_JOBS_KEY = 'hiresphere_pending_jobs_registry';
const READ_NOTIFS_PREFIX = 'hiresphere_read_notifs_';

function safeParse(raw, fallback) {
  try {
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

export function getSavedJobs(userId) {
  const key = `${SAVED_JOBS_PREFIX}${userId || 'guest'}`;
  return safeParse(localStorage.getItem(key), []);
}

export function setSavedJobsStorage(userId, jobIds) {
  const key = `${SAVED_JOBS_PREFIX}${userId || 'guest'}`;
  localStorage.setItem(key, JSON.stringify(jobIds));
}

export function getRecruiterJobsRegistry(userId) {
  if (!userId) return [];
  return safeParse(localStorage.getItem(`${RECRUITER_JOBS_PREFIX}${userId}`), []);
}

export function saveRecruiterJobToRegistry(userId, job) {
  if (!userId || !job?._id) return;
  const current = getRecruiterJobsRegistry(userId);
  const idx = current.findIndex((j) => j._id === job._id);
  const next = idx >= 0
    ? current.map((j, i) => (i === idx ? { ...j, ...job } : j))
    : [job, ...current];
  localStorage.setItem(`${RECRUITER_JOBS_PREFIX}${userId}`, JSON.stringify(next));
}

export function removeRecruiterJobFromRegistry(userId, jobId) {
  if (!userId || !jobId) return;
  const current = getRecruiterJobsRegistry(userId);
  localStorage.setItem(
    `${RECRUITER_JOBS_PREFIX}${userId}`,
    JSON.stringify(current.filter((j) => j._id !== jobId))
  );
}

export function getPendingJobsRegistry() {
  return safeParse(localStorage.getItem(PENDING_JOBS_KEY), []);
}

export function upsertPendingJobRegistry(job) {
  if (!job?._id) return;
  const current = getPendingJobsRegistry();
  const idx = current.findIndex((j) => j._id === job._id);
  const next = idx >= 0
    ? current.map((j, i) => (i === idx ? { ...j, ...job } : j))
    : [job, ...current];
  localStorage.setItem(PENDING_JOBS_KEY, JSON.stringify(next));
}

export function updateJobStatusInRegistries(job) {
  if (!job?._id) return;
  const pending = getPendingJobsRegistry();
  localStorage.setItem(
    PENDING_JOBS_KEY,
    JSON.stringify(pending.map((j) => (j._id === job._id ? { ...j, ...job } : j)))
  );
  if (job.postedBy) {
    const ownerId = typeof job.postedBy === 'object' ? job.postedBy._id : job.postedBy;
    if (ownerId) saveRecruiterJobToRegistry(ownerId, job);
  }
}

export function getReadNotificationIds(userId) {
  if (!userId) return [];
  return safeParse(localStorage.getItem(`${READ_NOTIFS_PREFIX}${userId}`), []);
}

export function markNotificationIdsRead(userId, ids) {
  if (!userId) return [];
  const merged = Array.from(new Set([...getReadNotificationIds(userId), ...ids]));
  localStorage.setItem(`${READ_NOTIFS_PREFIX}${userId}`, JSON.stringify(merged));
  return merged;
}
