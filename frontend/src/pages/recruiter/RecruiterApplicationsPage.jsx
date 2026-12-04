import { useEffect, useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Download,
  Eye,
  FileText,
  Save,
  Search,
  Users,
} from 'lucide-react';
import {
  fetchRecruiterApplications,
  fetchRecruiterJobs,
  updateApplicationStatus,
  updateRecruiterNotes,
} from '../../features/recruiter/recruiterSlice';
import {
  applicationAPI,
  previewBlobInNewTab,
  triggerBlobDownload,
} from '../../services/api';
import { useToast } from '../../context/toastContextInstance';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import { SkeletonRows } from '../../components/LoadingSkeleton';
import {
  APPLICATION_STATUSES,
  RECRUITER_NEXT_STATUSES,
  formatDate,
  formatDateTime,
  formatFileSize,
} from '../../utils/formatters';

export default function RecruiterApplicationsPage() {
  const dispatch = useDispatch();
  const toast = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const { user } = useSelector((state) => state.auth);
  const { jobs, applications, applicationsLoading, updatingApplication } = useSelector(
    (state) => state.recruiter
  );

  const [jobFilter, setJobFilter] = useState(() => searchParams.get('jobId') || '');
  const [statusFilter, setStatusFilter] = useState('');
  const [searchText, setSearchText] = useState('');

  const [selectedApp, setSelectedApp] = useState(null);
  const [nextStatus, setNextStatus] = useState('Under Review');
  const [statusNote, setStatusNote] = useState('');
  const [notesDraft, setNotesDraft] = useState('');
  const [savingNotes, setSavingNotes] = useState(false);

  useEffect(() => {
    if (user?.id) dispatch(fetchRecruiterJobs(user.id));
  }, [dispatch, user?.id]);

  useEffect(() => {
    dispatch(fetchRecruiterApplications({ jobId: jobFilter, status: statusFilter }));
  }, [dispatch, jobFilter, statusFilter]);

  const filteredApplications = useMemo(() => {
    const q = searchText.trim().toLowerCase();
    if (!q) return applications;
    return applications.filter((app) => {
      const name = app.candidate?.name?.toLowerCase() || '';
      const email = app.candidate?.email?.toLowerCase() || '';
      const jobTitle = app.job?.title?.toLowerCase() || '';
      return name.includes(q) || email.includes(q) || jobTitle.includes(q);
    });
  }, [applications, searchText]);

  const openApplicantModal = (app) => {
    setSelectedApp(app);
    setNextStatus(
      app.status === 'Applied'
        ? 'Under Review'
        : RECRUITER_NEXT_STATUSES.includes(app.status)
        ? app.status
        : 'Under Review'
    );
    setStatusNote('');
    setNotesDraft(app.recruiterNotes || '');
  };

  const handleResume = async (app, preview = false) => {
    try {
      const blob = await applicationAPI.downloadResumeBlob(app._id);
      if (preview) {
        previewBlobInNewTab(blob);
      } else {
        triggerBlobDownload(blob, app.resume?.originalName || 'candidate-resume.pdf');
      }
    } catch (err) {
      toast.error(err.message || 'Unable to download resume.');
    }
  };

  const handleStatusUpdate = async (e) => {
    e.preventDefault();
    if (!selectedApp) return;
    try {
      const res = await dispatch(
        updateApplicationStatus({
          id: selectedApp._id,
          status: nextStatus,
          note: statusNote.trim(),
        })
      ).unwrap();
      setSelectedApp((prev) =>
        prev ? { ...prev, status: res.status, statusHistory: res.statusHistory } : prev
      );
      setStatusNote('');
      toast.success(`Application moved to ${res.status}.`);
    } catch (err) {
      toast.error(err || 'Failed to update status.');
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedApp) return;
    setSavingNotes(true);
    try {
      const res = await dispatch(
        updateRecruiterNotes({ id: selectedApp._id, recruiterNotes: notesDraft })
      ).unwrap();
      setSelectedApp((prev) =>
        prev ? { ...prev, recruiterNotes: res.recruiterNotes } : prev
      );
      toast.success('Internal recruiter notes saved.');
    } catch (err) {
      toast.error(err || 'Failed to save notes.');
    } finally {
      setSavingNotes(false);
    }
  };

  const handleJobFilterChange = (val) => {
    setJobFilter(val);
    if (val) {
      setSearchParams({ jobId: val });
    } else {
      setSearchParams({});
    }
  };

  const isFinalStatus =
    selectedApp && ['Selected', 'Rejected'].includes(selectedApp.status);

  return (
    <div className="stack-lg">
      <section className="page-header">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" />
            APPLICANT PIPELINE
          </div>
          <h1>Candidate Applications</h1>
          <p className="muted-text">
            Review submitted resumes, move candidates through pipeline stages, and keep internal notes.
          </p>
        </div>
      </section>

      <section className="filter-bar">
        <div className="filter-controls-row">
          <select
            className="select-input"
            value={jobFilter}
            onChange={(e) => handleJobFilterChange(e.target.value)}
            aria-label="Filter by job"
          >
            <option value="">All job postings</option>
            {jobs.map((job) => (
              <option key={job._id} value={job._id}>
                {job.title} ({job.status})
              </option>
            ))}
          </select>

          <select
            className="select-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            aria-label="Filter by status"
          >
            <option value="">All statuses</option>
            {APPLICATION_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>

          <label className="input-with-icon filter-search">
            <Search size={15} />
            <input
              type="text"
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              placeholder="Search candidate name or email..."
            />
          </label>
        </div>
      </section>

      {applicationsLoading ? (
        <SkeletonRows count={4} />
      ) : filteredApplications.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No applications found"
          description="Applications matching your current filters will appear here."
          actionLabel={jobFilter || statusFilter || searchText ? 'Clear filters' : undefined}
          onAction={
            jobFilter || statusFilter || searchText
              ? () => {
                  handleJobFilterChange('');
                  setStatusFilter('');
                  setSearchText('');
                }
              : undefined
          }
        />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Candidate</th>
                  <th>Applied Role</th>
                  <th>Applied Date</th>
                  <th>Resume</th>
                  <th>Status</th>
                  <th className="th-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredApplications.map((app) => (
                  <tr key={app._id}>
                    <td>
                      <strong>{app.candidate?.name || 'Candidate'}</strong>
                      <div className="table-sub">{app.candidate?.email}</div>
                    </td>
                    <td>
                      <strong>{app.job?.title || 'Job'}</strong>
                      <div className="table-sub">{app.job?.location}</div>
                    </td>
                    <td>{formatDate(app.createdAt)}</td>
                    <td>
                      <button
                        type="button"
                        className="text-btn"
                        onClick={() => handleResume(app, true)}
                      >
                        <FileText size={13} /> {app.resume?.originalName || 'Resume.pdf'}
                      </button>
                    </td>
                    <td>
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="td-right">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openApplicantModal(app)}
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        isOpen={Boolean(selectedApp)}
        onClose={() => setSelectedApp(null)}
        title={selectedApp?.candidate?.name || 'Candidate Review'}
        subtitle={`${selectedApp?.candidate?.email || ''} · Applied for ${
          selectedApp?.job?.title || ''
        }`}
        size="lg"
      >
        {selectedApp && (
          <div className="stack-md">
            <div className="detail-status-banner">
              <span>Current Stage</span>
              <StatusBadge status={selectedApp.status} />
            </div>

            <div className="resume-bar">
              <div className="resume-bar-info">
                <FileText size={18} />
                <div>
                  <strong>{selectedApp.resume?.originalName || 'Resume.pdf'}</strong>
                  <small>{formatFileSize(selectedApp.resume?.size)}</small>
                </div>
              </div>
              <div className="resume-bar-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleResume(selectedApp, true)}
                >
                  <Eye size={14} /> Preview PDF
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleResume(selectedApp, false)}
                >
                  <Download size={14} /> Download
                </button>
              </div>
            </div>

            {selectedApp.coverLetter && (
              <div className="subbox">
                <strong>Candidate Cover Letter</strong>
                <p className="prose">{selectedApp.coverLetter}</p>
              </div>
            )}

            {/* Update Status */}
            <form className="subform" onSubmit={handleStatusUpdate}>
              <strong className="subform-title">Update Pipeline Stage</strong>
              {isFinalStatus ? (
                <p className="muted-text">
                  This application has reached a final status ({selectedApp.status}) and cannot be
                  moved further.
                </p>
              ) : (
                <>
                  <div className="form-row-2">
                    <label className="field">
                      <span>New Status</span>
                      <select
                        value={nextStatus}
                        onChange={(e) => setNextStatus(e.target.value)}
                      >
                        {RECRUITER_NEXT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label className="field">
                      <span>Stage / Interview Note (Visible to Candidate)</span>
                      <input
                        type="text"
                        maxLength={5000}
                        value={statusNote}
                        onChange={(e) => setStatusNote(e.target.value)}
                        placeholder="e.g. Interview scheduled for Fri 3 PM via Meet"
                      />
                    </label>
                  </div>
                  <div className="form-actions-end">
                    <button
                      type="submit"
                      className="btn btn-primary btn-sm"
                      disabled={updatingApplication}
                    >
                      {updatingApplication ? 'Updating…' : 'Update status'}
                    </button>
                  </div>
                </>
              )}
            </form>

            {/* Internal Recruiter Notes */}
            <div className="subform">
              <strong className="subform-title">Internal Recruiter Notes (Private)</strong>
              <textarea
                rows={3}
                maxLength={5000}
                value={notesDraft}
                onChange={(e) => setNotesDraft(e.target.value)}
                placeholder="Interview feedback, evaluation scores, or internal team notes..."
              />
              <div className="form-actions-end">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={handleSaveNotes}
                  disabled={savingNotes}
                >
                  <Save size={14} /> {savingNotes ? 'Saving…' : 'Save internal notes'}
                </button>
              </div>
            </div>

            {/* History */}
            <div className="stack-sm">
              <strong className="timeline-heading">Status Audit Trail</strong>
              <ol className="timeline">
                {(selectedApp.statusHistory || []).map((entry, idx) => (
                  <li key={entry._id || idx} className="timeline-item">
                    <span className="timeline-dot" />
                    <div className="timeline-content">
                      <div className="timeline-top">
                        <StatusBadge status={entry.status} />
                        <small>{formatDateTime(entry.changedAt)}</small>
                      </div>
                      {entry.note && <p>{entry.note}</p>}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
