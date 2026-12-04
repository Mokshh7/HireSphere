import axios from 'axios';

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:5600/api'
).replace(/\/$/, '');

const SESSION_KEY = 'hiresphere_session';

export function getStoredSession() {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function setStoredSession(session) {
  if (session) {
    localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  } else {
    localStorage.removeItem(SESSION_KEY);
  }
}

const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  const session = getStoredSession();
  if (session?.token) {
    config.headers.Authorization = `Bearer ${session.token}`;
  }
  if (config.data instanceof FormData) {
    delete config.headers['Content-Type'];
  } else if (!config.headers['Content-Type']) {
    config.headers['Content-Type'] = 'application/json';
  }
  return config;
});

let onUnauthorizedCallback = null;
export function registerUnauthorizedHandler(cb) {
  onUnauthorizedCallback = cb;
}

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    const url = error.config?.url || '';
    const isAuthEndpoint = url.includes('/auth/login') || url.includes('/auth/register');

    if (status === 401 && !isAuthEndpoint && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }

    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      (error.code === 'ECONNABORTED'
        ? 'Request timed out. Please check your connection.'
        : error.message === 'Network Error'
        ? 'Unable to reach HireSphere server. Ensure the backend is running on port 5600.'
        : 'Something went wrong. Please try again.');

    const normalizedError = new Error(message);
    normalizedError.status = status;
    normalizedError.data = error.response?.data;
    return Promise.reject(normalizedError);
  }
);

export const authAPI = {
  register: (payload) => apiClient.post('/auth/register', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/auth/login', payload).then((r) => r.data),
  getProfile: () => apiClient.get('/auth/profile').then((r) => r.data),
};

export const companyAPI = {
  register: (payload) => apiClient.post('/companies/register', payload).then((r) => r.data),
  getMyCompany: () => apiClient.get('/companies/my-company').then((r) => r.data),
  updateMyCompany: (payload) => apiClient.put('/companies/my-company', payload).then((r) => r.data),
  getAllCompanies: () => apiClient.get('/companies').then((r) => r.data),
  updateCompanyStatus: (id, status) =>
    apiClient.patch(`/companies/${id}/status`, { status }).then((r) => r.data),
};

export const jobAPI = {
  getJobs: (params = {}) => apiClient.get('/jobs', { params }).then((r) => r.data),
  getJobById: (id) => apiClient.get(`/jobs/${id}`).then((r) => r.data),
  createJob: (payload) => apiClient.post('/jobs/create', payload).then((r) => r.data),
  updateJob: (id, payload) => apiClient.put(`/jobs/${id}`, payload).then((r) => r.data),
  deleteJob: (id) => apiClient.delete(`/jobs/${id}`).then((r) => r.data),
  closeJob: (id) => apiClient.patch(`/jobs/${id}/close`).then((r) => r.data),
  updateJobStatus: (id, status) =>
    apiClient.patch(`/jobs/${id}/status`, { status }).then((r) => r.data),
};

export const candidateAPI = {
  getMyProfile: () => apiClient.get('/candidates/me').then((r) => r.data),
  updateMyProfile: (payload) => apiClient.put('/candidates/me', payload).then((r) => r.data),
  uploadResume: (file) => {
    const formData = new FormData();
    formData.append('resume', file);
    return apiClient.post('/candidates/me/resume', formData).then((r) => r.data);
  },
  downloadResumeBlob: () =>
    apiClient.get('/candidates/me/resume', { responseType: 'blob' }).then((r) => r.data),
  deleteResume: () => apiClient.delete('/candidates/me/resume').then((r) => r.data),
};

export const applicationAPI = {
  applyForJob: (jobId, { coverLetter = '', resumeFile = null }) => {
    const formData = new FormData();
    if (coverLetter) formData.append('coverLetter', coverLetter);
    if (resumeFile) formData.append('resume', resumeFile);
    return apiClient.post(`/applications/${jobId}/apply`, formData).then((r) => r.data);
  },
  getMyApplications: () => apiClient.get('/applications/my-applications').then((r) => r.data),
  getMyApplicationById: (id) =>
    apiClient.get(`/applications/my-applications/${id}`).then((r) => r.data),
  getRecruiterApplications: (params = {}) =>
    apiClient.get('/applications/recruiter', { params }).then((r) => r.data),
  updateApplicationStatus: (id, payload) =>
    apiClient.patch(`/applications/${id}/status`, payload).then((r) => r.data),
  updateRecruiterNotes: (id, recruiterNotes) =>
    apiClient.patch(`/applications/${id}/notes`, { recruiterNotes }).then((r) => r.data),
  downloadResumeBlob: (id) =>
    apiClient.get(`/applications/${id}/resume`, { responseType: 'blob' }).then((r) => r.data),
};

export function triggerBlobDownload(blob, filename = 'resume.pdf') {
  const url = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => window.URL.revokeObjectURL(url), 1000);
}

export function previewBlobInNewTab(blob) {
  const pdfBlob = new Blob([blob], { type: 'application/pdf' });
  const url = window.URL.createObjectURL(pdfBlob);
  window.open(url, '_blank', 'noopener,noreferrer');
  setTimeout(() => window.URL.revokeObjectURL(url), 30000);
}

export default apiClient;
