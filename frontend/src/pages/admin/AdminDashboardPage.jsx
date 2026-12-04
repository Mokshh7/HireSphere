import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowRight,
  Briefcase,
  Building2,
  Check,
  CheckCircle2,
  Clock,
  Info,
  ShieldCheck,
  X,
} from 'lucide-react';
import {
  fetchAdminJobsOverview,
  fetchAllCompanies,
  moderateJobStatus,
  updateCompanyStatus,
} from '../../features/admin/adminSlice';
import { useToast } from '../../context/toastContextInstance';
import StatusBadge from '../../components/StatusBadge';
import CompanyAvatar from '../../components/CompanyAvatar';
import { SkeletonCards } from '../../components/LoadingSkeleton';
import { JOB_TYPE_LABELS, formatDate } from '../../utils/formatters';

export default function AdminDashboardPage() {
  const dispatch = useDispatch();
  const toast = useToast();
  const {
    companies,
    jobs,
    totalApprovedJobs,
    companiesLoading,
    jobsLoading,
    moderating,
  } = useSelector((state) => state.admin);

  const [manualJobId, setManualJobId] = useState('');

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

  const stats = useMemo(() => {
    const pendingCompanies = companies.filter((c) => c.status === 'pending').length;
    const approvedCompanies = companies.filter((c) => c.status === 'approved').length;
    const rejectedCompanies = companies.filter((c) => c.status === 'rejected').length;
    const pendingJobs = enrichedJobs.filter((j) => j.status === 'pending').length;
    return {
      totalCompanies: companies.length,
      pendingCompanies,
      approvedCompanies,
      rejectedCompanies,
      totalApprovedJobs,
      pendingJobs,
    };
  }, [companies, enrichedJobs, totalApprovedJobs]);

  const pendingCompaniesList = useMemo(
    () => companies.filter((c) => c.status === 'pending').slice(0, 6),
    [companies]
  );

  const pendingJobsList = useMemo(
    () => enrichedJobs.filter((j) => j.status === 'pending'),
    [enrichedJobs]
  );

  const approvedJobsList = useMemo(
    () => enrichedJobs.filter((j) => j.status === 'approved'),
    [enrichedJobs]
  );

  const handleCompanyDecision = async (company, status) => {
    try {
      await dispatch(updateCompanyStatus({ id: company._id, status })).unwrap();
      toast.success(`${company.name} ${status}.`);
    } catch (err) {
      toast.error(err || 'Failed to update company status.');
    }
  };

  const handleJobDecision = async (jobId, status) => {
    const cleanId = jobId.trim();
    if (!cleanId) return;
    try {
      await dispatch(moderateJobStatus({ id: cleanId, status })).unwrap();
      toast.success(`Job ${status} successfully.`);
      if (cleanId === manualJobId.trim()) setManualJobId('');
      dispatch(fetchAdminJobsOverview());
    } catch (err) {
      toast.error(err || 'Failed to moderate job.');
    }
  };

  return (
    <div className="stack-lg">
      <section className="page-header">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" />
            PLATFORM ADMINISTRATION
          </div>
          <h1>Platform Overview</h1>
          <p className="muted-text">
            Verify employer registrations, moderate job postings, and monitor active listings.
          </p>
        </div>
        <div className="header-actions">
          <Link to="/admin/companies" className="btn btn-secondary">
            <Building2 size={15} /> Review companies
          </Link>
          <Link to="/admin/jobs" className="btn btn-primary">
            <ShieldCheck size={15} /> Moderate jobs
          </Link>
        </div>
      </section>

      {companiesLoading || jobsLoading ? (
        <SkeletonCards count={4} />
      ) : (
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">
              <Building2 size={14} /> Registered Companies
            </span>
            <strong className="stat-value">{stats.totalCompanies}</strong>
            <small className="stat-sub">
              {stats.approvedCompanies} approved · {stats.rejectedCompanies} rejected
            </small>
          </div>

          <div className="stat-card">
            <span className="stat-label">
              <Clock size={14} /> Pending Company Reviews
            </span>
            <strong className="stat-value">{stats.pendingCompanies}</strong>
            <small className="stat-sub">Awaiting verification</small>
          </div>

          <div className="stat-card">
            <span className="stat-label">
              <Briefcase size={14} /> Live Approved Jobs
            </span>
            <strong className="stat-value">{stats.totalApprovedJobs}</strong>
            <small className="stat-sub">Visible on opportunity board</small>
          </div>

          <div className="stat-card">
            <span className="stat-label">
              <CheckCircle2 size={14} /> Pending Job Approvals
            </span>
            <strong className="stat-value">{stats.pendingJobs}</strong>
            <small className="stat-sub">Tracked from recruiter submissions</small>
          </div>
        </div>
      )}

      <div className="dashboard-two-col">
        <section className="card stack-md">
          <div className="section-head">
            <div>
              <h2 className="card-title">Pending Company Approvals</h2>
              <p className="muted-text">Newly registered organizations awaiting review</p>
            </div>
            <Link to="/admin/companies" className="text-btn">
              Manage all <ArrowRight size={13} />
            </Link>
          </div>

          {pendingCompaniesList.length === 0 ? (
            <div className="compact-empty">
              <CheckCircle2 size={20} />
              <p>All registered companies have been reviewed.</p>
            </div>
          ) : (
            <div className="compact-list">
              {pendingCompaniesList.map((company) => (
                <div key={company._id} className="compact-item">
                  <CompanyAvatar company={company} size="sm" />
                  <div className="compact-item-body">
                    <strong>{company.name}</strong>
                    <small>
                      {company.industry} · {company.location} · {formatDate(company.createdAt)}
                    </small>
                  </div>
                  <div className="table-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={moderating}
                      onClick={() => handleCompanyDecision(company, 'approved')}
                      title="Approve company"
                    >
                      <Check size={13} />
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-ghost btn-sm"
                      disabled={moderating}
                      onClick={() => handleCompanyDecision(company, 'rejected')}
                      title="Reject company"
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="card stack-md">
          <div className="section-head">
            <div>
              <h2 className="card-title">Pending Job Moderation</h2>
              <p className="muted-text">Approve or reject recruiter job submissions</p>
            </div>
            <Link to="/admin/jobs" className="text-btn">
              Open moderator <ArrowRight size={13} />
            </Link>
          </div>

          <div className="inline-add-row">
            <input
              type="text"
              value={manualJobId}
              onChange={(e) => setManualJobId(e.target.value)}
              placeholder="Moderate any Job ID (e.g. 67f...)"
            />
            <button
              type="button"
              className="btn btn-primary btn-sm"
              disabled={moderating || !manualJobId.trim()}
              onClick={() => handleJobDecision(manualJobId, 'approved')}
            >
              <Check size={13} /> Approve
            </button>
            <button
              type="button"
              className="btn btn-danger-ghost btn-sm"
              disabled={moderating || !manualJobId.trim()}
              onClick={() => handleJobDecision(manualJobId, 'rejected')}
            >
              <X size={13} /> Reject
            </button>
          </div>

          {pendingJobsList.length === 0 ? (
            <div className="callout callout-info">
              <Info size={17} />
              <div className="callout-body">
                <strong>No pending jobs cached in this browser</strong>
                <p>
                  The backend <code>GET /api/jobs</code> endpoint only returns already-approved
                  jobs. Jobs submitted by a recruiter in this browser appear here automatically;
                  for jobs created in another browser or via Postman, paste the Job ID above.
                </p>
              </div>
            </div>
          ) : (
            <div className="compact-list">
              {pendingJobsList.map((job) => (
                <div key={job._id} className="compact-item">
                  <div className="compact-item-body">
                    <strong>{job.title}</strong>
                    <small>
                      {job.company?.name || 'Company'} · {job.location} ·{' '}
                      {JOB_TYPE_LABELS[job.jobType] || job.jobType}
                    </small>
                  </div>
                  <div className="table-actions">
                    <button
                      type="button"
                      className="btn btn-primary btn-sm"
                      disabled={moderating}
                      onClick={() => handleJobDecision(job._id, 'approved')}
                      title="Approve job"
                    >
                      <Check size={13} /> Approve
                    </button>
                    <button
                      type="button"
                      className="btn btn-danger-ghost btn-sm"
                      disabled={moderating}
                      onClick={() => handleJobDecision(job._id, 'rejected')}
                      title="Reject job"
                    >
                      <X size={13} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Approved Live Jobs listed by Recruiters */}
      <section className="card stack-md">
        <div className="section-head">
          <div>
            <h2 className="card-title">Live Jobs Listed by Recruiters</h2>
            <p className="muted-text">
              Approved openings returned by the backend <code>GET /api/jobs</code> API
            </p>
          </div>
          <Link to="/admin/jobs" className="text-btn">
            View all jobs <ArrowRight size={13} />
          </Link>
        </div>

        {approvedJobsList.length === 0 ? (
          <div className="compact-empty">
            <Briefcase size={20} />
            <p>No approved active jobs found yet.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Role Title</th>
                  <th>Company</th>
                  <th>Location & Type</th>
                  <th>Deadline</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {approvedJobsList.slice(0, 8).map((job) => (
                  <tr key={job._id}>
                    <td>
                      <strong>{job.title}</strong>
                      <div className="table-sub">ID: {job._id}</div>
                    </td>
                    <td>{job.company?.name || '—'}</td>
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
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
