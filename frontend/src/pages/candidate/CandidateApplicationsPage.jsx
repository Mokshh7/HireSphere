import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Download, Eye, FileText, Search } from 'lucide-react';
import { fetchMyApplications } from '../../features/candidate/candidateSlice';
import {
  applicationAPI,
  previewBlobInNewTab,
  triggerBlobDownload,
} from '../../services/api';
import { useToast } from '../../context/toastContextInstance';
import CompanyAvatar from '../../components/CompanyAvatar';
import StatusBadge from '../../components/StatusBadge';
import Modal from '../../components/Modal';
import EmptyState from '../../components/EmptyState';
import { SkeletonRows } from '../../components/LoadingSkeleton';
import {
  APPLICATION_STATUSES,
  JOB_TYPE_LABELS,
  formatDate,
  formatDateTime,
  formatFileSize,
} from '../../utils/formatters';

export default function CandidateApplicationsPage() {
  const dispatch = useDispatch();
  const toast = useToast();
  const { applications, applicationsLoading } = useSelector((state) => state.candidate);

  const [statusFilter, setStatusFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [detailApp, setDetailApp] = useState(null);
  const [detailLoading, setDetailLoading] = useState(false);

  useEffect(() => {
    dispatch(fetchMyApplications());
  }, [dispatch]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return applications.filter((app) => {
      if (statusFilter && app.status !== statusFilter) return false;
      if (!q) return true;
      const title = app.job?.title?.toLowerCase() || '';
      const company = app.company?.name?.toLowerCase() || '';
      return title.includes(q) || company.includes(q);
    });
  }, [applications, statusFilter, searchQuery]);

  const openDetailModal = async (app) => {
    setDetailApp(app);
    setDetailLoading(true);
    try {
      const res = await applicationAPI.getMyApplicationById(app._id);
      if (res.application) setDetailApp(res.application);
    } catch {
      // keep list snapshot if detail fetch fails
    } finally {
      setDetailLoading(false);
    }
  };

  const handleResume = async (app, preview = false) => {
    try {
      const blob = await applicationAPI.downloadResumeBlob(app._id);
      if (preview) {
        previewBlobInNewTab(blob);
      } else {
        triggerBlobDownload(blob, app.resume?.originalName || 'application-resume.pdf');
      }
    } catch (err) {
      toast.error(err.message || 'Unable to load resume.');
    }
  };

  return (
    <div className="stack-lg">
      <section className="page-header">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" />
            APPLICATION TRACKING
          </div>
          <h1>My Applications</h1>
          <p className="muted-text">
            Monitor hiring stages, status history timestamps, and submitted resumes.
          </p>
        </div>
        <Link to="/" className="btn btn-primary btn-sm">
          Find more roles
        </Link>
      </section>

      <section className="filter-bar">
        <div className="filter-pills">
          <button
            type="button"
            className={`filter-pill ${statusFilter === '' ? 'active' : ''}`}
            onClick={() => setStatusFilter('')}
          >
            All ({applications.length})
          </button>
          {APPLICATION_STATUSES.map((status) => {
            const count = applications.filter((a) => a.status === status).length;
            return (
              <button
                key={status}
                type="button"
                className={`filter-pill ${statusFilter === status ? 'active' : ''}`}
                onClick={() => setStatusFilter(status)}
              >
                {status} ({count})
              </button>
            );
          })}
        </div>

        <label className="input-with-icon filter-search">
          <Search size={15} />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by role or company..."
          />
        </label>
      </section>

      {applicationsLoading ? (
        <SkeletonRows count={4} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={
            applications.length === 0
              ? 'No applications yet'
              : 'No applications match this filter'
          }
          description={
            applications.length === 0
              ? 'When you apply to open roles, each application and its status history will be tracked here.'
              : 'Try clearing your status or keyword filter.'
          }
          secondaryAction={
            applications.length === 0 ? (
              <Link to="/" className="btn btn-primary">
                Browse open roles
              </Link>
            ) : (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => {
                  setStatusFilter('');
                  setSearchQuery('');
                }}
              >
                Reset filters
              </button>
            )
          }
        />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Role & Company</th>
                  <th>Job Type</th>
                  <th>Applied On</th>
                  <th>Submitted Resume</th>
                  <th>Status</th>
                  <th className="th-right">Details</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((app) => (
                  <tr key={app._id}>
                    <td>
                      <div className="table-entity">
                        <CompanyAvatar company={app.company} size="sm" />
                        <div>
                          <strong>{app.job?.title || 'Role'}</strong>
                          <div className="table-sub">
                            {app.company?.name || 'Company'} · {app.job?.location || '—'}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>{JOB_TYPE_LABELS[app.job?.jobType] || app.job?.jobType || '—'}</td>
                    <td>{formatDate(app.createdAt)}</td>
                    <td>
                      <span className="table-sub">{app.resume?.originalName || 'PDF'}</span>
                    </td>
                    <td>
                      <StatusBadge status={app.status} />
                    </td>
                    <td className="td-right">
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => openDetailModal(app)}
                      >
                        View timeline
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
        isOpen={Boolean(detailApp)}
        onClose={() => setDetailApp(null)}
        title={detailApp?.job?.title || 'Application Details'}
        subtitle={`${detailApp?.company?.name || ''} · Applied ${formatDate(detailApp?.createdAt)}`}
        size="lg"
      >
        {detailApp && (
          <div className="stack-md">
            <div className="detail-status-banner">
              <span>Current Status</span>
              <StatusBadge status={detailApp.status} />
            </div>

            {detailLoading && <p className="muted-text">Refreshing latest history…</p>}

            {detailApp.coverLetter && (
              <div className="subbox">
                <strong>Your Cover Letter</strong>
                <p className="prose">{detailApp.coverLetter}</p>
              </div>
            )}

            <div className="resume-bar">
              <div className="resume-bar-info">
                <FileText size={18} />
                <div>
                  <strong>{detailApp.resume?.originalName || 'Submitted Resume.pdf'}</strong>
                  <small>{formatFileSize(detailApp.resume?.size)}</small>
                </div>
              </div>
              <div className="resume-bar-actions">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleResume(detailApp, true)}
                >
                  <Eye size={14} /> Preview
                </button>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => handleResume(detailApp, false)}
                >
                  <Download size={14} /> Download
                </button>
              </div>
            </div>

            <div className="stack-sm">
              <strong className="timeline-heading">Status History</strong>
              <ol className="timeline">
                {(detailApp.statusHistory || []).map((entry, idx) => (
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
