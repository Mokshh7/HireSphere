import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Check, Info, ShieldCheck, X } from 'lucide-react';
import {
  fetchAdminJobsOverview,
  fetchAllCompanies,
  moderateJobStatus,
} from '../../features/admin/adminSlice';
import { useToast } from '../../context/toastContextInstance';
import StatusBadge from '../../components/StatusBadge';
import EmptyState from '../../components/EmptyState';
import { SkeletonRows } from '../../components/LoadingSkeleton';
import { JOB_TYPE_LABELS, formatDate } from '../../utils/formatters';

export default function AdminJobsPage() {
  const dispatch = useDispatch();
  const toast = useToast();
  const { companies, jobs, jobsLoading, moderating } = useSelector((state) => state.admin);

  const [manualJobId, setManualJobId] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  useEffect(() => {
    dispatch(fetchAllCompanies());
    dispatch(fetchAdminJobsOverview());

    const handleStorageSync = (e) => {
      if (e.key === 'hiresphere_pending_jobs_registry') {
        dispatch(fetchAdminJobsOverview());
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, [dispatch]);

  const companyById = useMemo(() => {
    const map = new Map();
    for (const c of companies) {
      map.set(c._id, c);
    }
    return map;
  }, [companies]);

  const enrichedJobs = useMemo(
    () =>
      jobs.map((job) => {
        const companyId = typeof job.company === 'object' ? job.company?._id : job.company;
        const resolvedCompany =
          typeof job.company === 'object' && job.company?.name
            ? job.company
            : companyById.get(companyId) || null;
        return { ...job, company: resolvedCompany };
      }),
    [jobs, companyById]
  );

  const filteredJobs = useMemo(
    () => (statusFilter ? enrichedJobs.filter((j) => j.status === statusFilter) : enrichedJobs),
    [enrichedJobs, statusFilter]
  );

  const handleModerate = async (jobId, status) => {
    const cleanId = jobId.trim();
    if (!cleanId) {
      toast.error('Please enter a valid Job ID.');
      return;
    }
    try {
      await dispatch(moderateJobStatus({ id: cleanId, status })).unwrap();
      toast.success(`Job ${status} successfully.`);
      if (cleanId === manualJobId.trim()) setManualJobId('');
      dispatch(fetchAdminJobsOverview());
    } catch (err) {
      toast.error(err || 'Job moderation failed.');
    }
  };

  return (
    <div className="stack-lg">
      <section className="page-header">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" />
            JOB MODERATION
          </div>
          <h1>Moderate Job Postings</h1>
          <p className="muted-text">
            Approve or reject pending job postings before they appear on the public board.
          </p>
        </div>
      </section>

      {/* Direct Job ID moderation panel (works for any pending job ID from DB/API) */}
      <section className="card stack-sm">
        <h2 className="card-title">
          <ShieldCheck size={17} /> Moderate Job by ID
        </h2>
        <p className="muted-text">
          Enter any pending Job ID (copied from a recruiter posting or API response) to approve or
          reject it directly.
        </p>
        <div className="inline-add-row">
          <input
            type="text"
            value={manualJobId}
            onChange={(e) => setManualJobId(e.target.value)}
            placeholder="Paste MongoDB Job ID (e.g. 67f...)"
          />
          <button
            type="button"
            className="btn btn-primary btn-sm"
            disabled={moderating || !manualJobId.trim()}
            onClick={() => handleModerate(manualJobId, 'approved')}
          >
            <Check size={14} /> Approve
          </button>
          <button
            type="button"
            className="btn btn-danger-ghost btn-sm"
            disabled={moderating || !manualJobId.trim()}
            onClick={() => handleModerate(manualJobId, 'rejected')}
          >
            <X size={14} /> Reject
          </button>
        </div>
        <div className="callout callout-info">
          <Info size={16} />
          <div className="callout-body">
            <p>
              Note: Because the backend <code>GET /api/jobs</code> endpoint only returns{' '}
              <code>approved</code> active jobs, pending jobs created in another browser or via
              Postman cannot be fetched automatically and can be moderated using their Job ID above.
            </p>
          </div>
        </div>
      </section>

      <div className="filter-pills">
        {['', 'pending', 'approved', 'rejected', 'closed'].map((st) => (
          <button
            key={st || 'all'}
            type="button"
            className={`filter-pill ${statusFilter === st ? 'active' : ''}`}
            onClick={() => setStatusFilter(st)}
          >
            {st ? st.charAt(0).toUpperCase() + st.slice(1) : 'All'} (
            {st ? enrichedJobs.filter((j) => j.status === st).length : enrichedJobs.length})
          </button>
        ))}
      </div>

      {jobsLoading ? (
        <SkeletonRows count={4} />
      ) : filteredJobs.length === 0 ? (
        <EmptyState
          icon={ShieldCheck}
          title="No jobs in this view"
          description="Pending jobs created in this browser or approved public openings will appear here."
        />
      ) : (
        <div className="card">
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Job Title & ID</th>
                  <th>Location & Type</th>
                  <th>Deadline</th>
                  <th>Status</th>
                  <th className="th-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredJobs.map((job) => (
                  <tr key={job._id}>
                    <td>
                      <strong>{job.title}</strong>
                      <div className="table-sub">
                        {job.company?.name || 'Company'} · ID: {job._id}
                      </div>
                    </td>
                    <td>
                      <div>{job.location}</div>
                      <div className="table-sub">
                        {JOB_TYPE_LABELS[job.jobType] || job.jobType}
                      </div>
                    </td>
                    <td>{formatDate(job.deadline)}</td>
                    <td>
                      <StatusBadge status={job.status} />
                    </td>
                    <td className="td-right">
                      {job.status === 'pending' ? (
                        <div className="table-actions">
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={moderating}
                            onClick={() => handleModerate(job._id, 'approved')}
                          >
                            <Check size={13} /> Approve
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger-ghost btn-sm"
                            disabled={moderating}
                            onClick={() => handleModerate(job._id, 'rejected')}
                          >
                            <X size={13} /> Reject
                          </button>
                        </div>
                      ) : (
                        <span className="table-sub">Reviewed</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
