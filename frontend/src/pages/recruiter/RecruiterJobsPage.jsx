import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  AlertTriangle,
  Briefcase,
  Copy,
  Edit3,
  Lock,
  Plus,
  Trash2,
  Users,
} from 'lucide-react';
import {
  closeRecruiterJob,
  createRecruiterJob,
  deleteRecruiterJob,
  fetchMyCompany,
  fetchRecruiterApplications,
  fetchRecruiterJobs,
  updateRecruiterJob,
} from '../../features/recruiter/recruiterSlice';
import { useToast } from '../../context/toastContextInstance';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import { SkeletonRows } from '../../components/LoadingSkeleton';
import {
  JOB_TYPE_LABELS,
  formatDate,
  formatDateInput,
  formatSalaryRange,
} from '../../utils/formatters';

const initialJobForm = {
  title: '',
  location: '',
  jobType: 'full-time',
  vacancyCount: 1,
  deadline: '',
  expMin: 0,
  expMax: '',
  salaryMin: '',
  salaryMax: '',
  currency: 'INR',
  requiredSkills: '',
  description: '',
  responsibilities: '',
  qualifications: '',
};

export default function RecruiterJobsPage() {
  const dispatch = useDispatch();
  const toast = useToast();
  const { user } = useSelector((state) => state.auth);
  const { company, jobs, jobsLoading, savingJob, applications } = useSelector(
    (state) => state.recruiter
  );

  const [modalOpen, setModalOpen] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [form, setForm] = useState(initialJobForm);
  const [formError, setFormError] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [confirmDeleteJob, setConfirmDeleteJob] = useState(null);

  useEffect(() => {
    dispatch(fetchMyCompany());
    if (user?.id) dispatch(fetchRecruiterJobs(user.id));
    dispatch(fetchRecruiterApplications());
  }, [dispatch, user?.id]);

  const applicantCountByJob = useMemo(() => {
    const counts = {};
    for (const app of applications) {
      const jId = typeof app.job === 'object' ? app.job?._id : app.job;
      if (jId) counts[jId] = (counts[jId] || 0) + 1;
    }
    return counts;
  }, [applications]);

  const filteredJobs = useMemo(
    () => (statusFilter ? jobs.filter((j) => j.status === statusFilter) : jobs),
    [jobs, statusFilter]
  );

  const openCreateModal = () => {
    setEditingJob(null);
    setForm(initialJobForm);
    setFormError('');
    setModalOpen(true);
  };

  const openEditModal = (job) => {
    setEditingJob(job);
    setForm({
      title: job.title || '',
      location: job.location || '',
      jobType: job.jobType || 'full-time',
      vacancyCount: job.vacancyCount || 1,
      deadline: formatDateInput(job.deadline),
      expMin: job.experience?.min ?? 0,
      expMax: job.experience?.max ?? '',
      salaryMin: job.salaryRange?.min ?? '',
      salaryMax: job.salaryRange?.max ?? '',
      currency: job.salaryRange?.currency || 'INR',
      requiredSkills: (job.requiredSkills || []).join(', '),
      description: job.description || '',
      responsibilities: (job.responsibilities || []).join('\n'),
      qualifications: (job.qualifications || []).join('\n'),
    });
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');

    const skillsArr = form.requiredSkills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);

    if (skillsArr.length === 0) {
      setFormError('Provide at least one required skill.');
      return;
    }

    const payload = {
      title: form.title.trim(),
      location: form.location.trim(),
      jobType: form.jobType,
      vacancyCount: Number(form.vacancyCount),
      deadline: form.deadline,
      description: form.description.trim(),
      requiredSkills: skillsArr,
      responsibilities: form.responsibilities
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      qualifications: form.qualifications
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
      experience: {
        min: Number(form.expMin || 0),
        ...(form.expMax !== '' ? { max: Number(form.expMax) } : {}),
      },
    };

    if (form.salaryMin !== '' || form.salaryMax !== '') {
      if (form.salaryMin === '' || form.salaryMax === '') {
        setFormError('Provide both minimum and maximum salary, or leave both blank.');
        return;
      }
      payload.salaryRange = {
        min: Number(form.salaryMin),
        max: Number(form.salaryMax),
        currency: form.currency || 'INR',
      };
    }

    try {
      if (editingJob) {
        await dispatch(
          updateRecruiterJob({ id: editingJob._id, payload, userId: user.id })
        ).unwrap();
        toast.success('Job updated successfully.');
      } else {
        await dispatch(createRecruiterJob({ payload, userId: user.id })).unwrap();
        toast.success('Job created and submitted for admin approval.');
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err || 'Failed to save job.');
    }
  };

  const handleCloseJob = async (job) => {
    try {
      await dispatch(closeRecruiterJob({ id: job._id, userId: user.id })).unwrap();
      toast.info(`"${job.title}" has been closed.`);
    } catch (err) {
      toast.error(err || 'Failed to close job.');
    }
  };

  const handleDeleteJob = async () => {
    if (!confirmDeleteJob) return;
    try {
      await dispatch(deleteRecruiterJob({ id: confirmDeleteJob._id, userId: user.id })).unwrap();
      toast.info('Job deleted.');
      setConfirmDeleteJob(null);
    } catch (err) {
      toast.error(err || 'Failed to delete job.');
    }
  };

  const copyId = (id) => {
    navigator.clipboard?.writeText(id);
    toast.info('Job ID copied to clipboard.');
  };

  const companyApproved = company?.status === 'approved';
  const [minFutureDate] = useState(() =>
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );

  return (
    <div className="stack-lg">
      <section className="page-header">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" />
            JOB MANAGEMENT
          </div>
          <h1>Manage Job Postings</h1>
          <p className="muted-text">
            Create, edit, close, and monitor job postings for {company?.name || 'your company'}.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-primary"
          onClick={openCreateModal}
          disabled={!companyApproved}
          title={!companyApproved ? 'Company must be approved by Admin first' : 'Create job'}
        >
          <Plus size={16} /> Create job posting
        </button>
      </section>

      {!companyApproved && (
        <div className="callout callout-warning">
          <AlertTriangle size={18} />
          <div className="callout-body">
            <strong>Company approval required</strong>
            <p>
              {!company
                ? 'Register your company profile first before posting jobs.'
                : `Your company status is currently "${company.status}". An admin must approve it before you can post new jobs.`}
            </p>
          </div>
          <Link to="/recruiter/company" className="btn btn-secondary btn-sm">
            Go to company profile
          </Link>
        </div>
      )}

      <div className="filter-pills">
        {['', 'pending', 'approved', 'closed', 'rejected'].map((st) => (
          <button
            key={st || 'all'}
            type="button"
            className={`filter-pill ${statusFilter === st ? 'active' : ''}`}
            onClick={() => setStatusFilter(st)}
          >
            {st ? st.charAt(0).toUpperCase() + st.slice(1) : 'All'} (
            {st ? jobs.filter((j) => j.status === st).length : jobs.length})
          </button>
        ))}
      </div>

      {jobsLoading ? (
        <SkeletonRows count={4} />
      ) : filteredJobs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No job postings found"
          description={
            companyApproved
              ? 'Create your first opening to start receiving applications.'
              : 'Once your company is approved, your job postings will appear here.'
          }
          actionLabel={companyApproved ? 'Create job posting' : undefined}
          onAction={companyApproved ? openCreateModal : undefined}
        />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Role Title</th>
                  <th>Type & Compensation</th>
                  <th>Deadline</th>
                  <th>Applicants</th>
                  <th>Status</th>
                  <th className="th-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredJobs.map((job) => {
                  const count = applicantCountByJob[job._id] || 0;
                  const canEdit = job.status !== 'closed' && job.status !== 'rejected';
                  return (
                    <tr key={job._id}>
                      <td>
                        <strong>{job.title}</strong>
                        <div className="table-sub">
                          {job.location} · {job.vacancyCount || 1}{' '}
                          {job.vacancyCount === 1 ? 'vacancy' : 'vacancies'}
                        </div>
                        <button
                          type="button"
                          className="id-copy-btn"
                          onClick={() => copyId(job._id)}
                          title="Copy Job ID for Admin moderation"
                        >
                          <Copy size={11} /> ID: {job._id.slice(-8)}
                        </button>
                      </td>
                      <td>
                        <div>{JOB_TYPE_LABELS[job.jobType] || job.jobType}</div>
                        <div className="table-sub">{formatSalaryRange(job.salaryRange)}</div>
                      </td>
                      <td>{formatDate(job.deadline)}</td>
                      <td>
                        <Link
                          to={`/recruiter/applications?jobId=${job._id}`}
                          className="applicant-pill"
                        >
                          <Users size={13} /> {count}
                        </Link>
                      </td>
                      <td>
                        <StatusBadge status={job.status} />
                      </td>
                      <td className="td-right">
                        <div className="table-actions">
                          {canEdit && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => openEditModal(job)}
                              title="Edit job"
                            >
                              <Edit3 size={13} /> Edit
                            </button>
                          )}
                          {job.status === 'approved' && (
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              onClick={() => handleCloseJob(job)}
                              title="Close job"
                            >
                              <Lock size={13} /> Close
                            </button>
                          )}
                          <button
                            type="button"
                            className="btn btn-danger-ghost btn-sm"
                            onClick={() => setConfirmDeleteJob(job)}
                            title="Delete job"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Create / Edit Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingJob ? 'Edit Job Posting' : 'Create Job Posting'}
        subtitle={
          editingJob
            ? 'Update opening details and requirements.'
            : 'New postings enter pending review before appearing on the public board.'
        }
        size="lg"
      >
        <form className="form-stack" onSubmit={handleSubmit}>
          <div className="form-row-2">
            <label className="field">
              <span>Job Title *</span>
              <input
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="e.g. Senior React Engineer"
              />
            </label>
            <label className="field">
              <span>Location *</span>
              <input
                type="text"
                required
                value={form.location}
                onChange={(e) => setForm({ ...form, location: e.target.value })}
                placeholder="e.g. Bengaluru or Remote"
              />
            </label>
          </div>

          <div className="form-row-3">
            <label className="field">
              <span>Employment Type *</span>
              <select
                value={form.jobType}
                onChange={(e) => setForm({ ...form, jobType: e.target.value })}
              >
                <option value="full-time">Full-time</option>
                <option value="part-time">Part-time</option>
                <option value="internship">Internship</option>
                <option value="contract">Contract</option>
              </select>
            </label>
            <label className="field">
              <span>Vacancies *</span>
              <input
                type="number"
                min={1}
                required
                value={form.vacancyCount}
                onChange={(e) => setForm({ ...form, vacancyCount: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Application Deadline *</span>
              <input
                type="date"
                required
                min={minFutureDate}
                value={form.deadline}
                onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              />
            </label>
          </div>

          <div className="form-row-3">
            <label className="field">
              <span>Min Experience (yrs)</span>
              <input
                type="number"
                min={0}
                value={form.expMin}
                onChange={(e) => setForm({ ...form, expMin: e.target.value })}
              />
            </label>
            <label className="field">
              <span>Max Experience (yrs)</span>
              <input
                type="number"
                min={0}
                value={form.expMax}
                onChange={(e) => setForm({ ...form, expMax: e.target.value })}
                placeholder="Optional"
              />
            </label>
            <label className="field">
              <span>Currency</span>
              <select
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
              >
                <option value="INR">INR (₹)</option>
                <option value="USD">USD ($)</option>
                <option value="EUR">EUR (€)</option>
              </select>
            </label>
          </div>

          <div className="form-row-2">
            <label className="field">
              <span>Min Salary (Annual)</span>
              <input
                type="number"
                min={0}
                value={form.salaryMin}
                onChange={(e) => setForm({ ...form, salaryMin: e.target.value })}
                placeholder="e.g. 800000"
              />
            </label>
            <label className="field">
              <span>Max Salary (Annual)</span>
              <input
                type="number"
                min={0}
                value={form.salaryMax}
                onChange={(e) => setForm({ ...form, salaryMax: e.target.value })}
                placeholder="e.g. 1600000"
              />
            </label>
          </div>

          <label className="field">
            <span>Required Skills * (comma-separated)</span>
            <input
              type="text"
              required
              value={form.requiredSkills}
              onChange={(e) => setForm({ ...form, requiredSkills: e.target.value })}
              placeholder="React, TypeScript, Node.js, MongoDB"
            />
          </label>

          <label className="field">
            <span>Job Description *</span>
            <textarea
              rows={3}
              required
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Overview of the role, team mission, and expected impact..."
            />
          </label>

          <div className="form-row-2">
            <label className="field">
              <span>Responsibilities (one per line)</span>
              <textarea
                rows={3}
                value={form.responsibilities}
                onChange={(e) => setForm({ ...form, responsibilities: e.target.value })}
                placeholder="Build scalable React UIs&#10;Collaborate with product & backend teams"
              />
            </label>
            <label className="field">
              <span>Qualifications (one per line)</span>
              <textarea
                rows={3}
                value={form.qualifications}
                onChange={(e) => setForm({ ...form, qualifications: e.target.value })}
                placeholder="2+ years experience with MERN stack&#10;Strong CS fundamentals"
              />
            </label>
          </div>

          {formError && <p className="form-error">{formError}</p>}

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={savingJob}>
              {savingJob
                ? 'Saving…'
                : editingJob
                ? 'Save changes'
                : 'Submit for approval'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation Modal */}
      <Modal
        isOpen={Boolean(confirmDeleteJob)}
        onClose={() => setConfirmDeleteJob(null)}
        title="Delete job posting?"
        subtitle="This action permanently deletes the job opening."
        size="sm"
      >
        <div className="stack-md">
          <p className="muted-text">
            Are you sure you want to delete <strong>{confirmDeleteJob?.title}</strong>?
          </p>
          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setConfirmDeleteJob(null)}
            >
              Cancel
            </button>
            <button type="button" className="btn btn-danger" onClick={handleDeleteJob}>
              Delete job
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
