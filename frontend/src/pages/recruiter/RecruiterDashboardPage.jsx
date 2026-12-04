import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Building2,
  CheckCircle2,
  Clock,
  Users,
} from 'lucide-react';
import {
  fetchMyCompany,
  fetchRecruiterApplications,
  fetchRecruiterJobs,
} from '../../features/recruiter/recruiterSlice';
import StatusBadge from '../../components/StatusBadge';
import CompanyAvatar from '../../components/CompanyAvatar';
import { SkeletonCards, SkeletonRows } from '../../components/LoadingSkeleton';
import { APPLICATION_STATUSES, formatDate } from '../../utils/formatters';

export default function RecruiterDashboardPage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const {
    company,
    companyLoading,
    jobs,
    jobsLoading,
    applications,
    applicationsLoading,
  } = useSelector((state) => state.recruiter);

  useEffect(() => {
    dispatch(fetchMyCompany());
    if (user?.id) dispatch(fetchRecruiterJobs(user.id));
    dispatch(fetchRecruiterApplications());
  }, [dispatch, user?.id]);

  const stats = useMemo(() => {
    const approvedJobs = jobs.filter((j) => j.status === 'approved').length;
    const pendingJobs = jobs.filter((j) => j.status === 'pending').length;
    const shortlisted = applications.filter((a) =>
      ['Shortlisted', 'Interview Scheduled'].includes(a.status)
    ).length;
    const selected = applications.filter((a) => a.status === 'Selected').length;
    return {
      approvedJobs,
      pendingJobs,
      totalJobs: jobs.length,
      totalApps: applications.length,
      shortlisted,
      selected,
    };
  }, [jobs, applications]);

  const funnel = useMemo(() => {
    const total = applications.length || 1;
    return APPLICATION_STATUSES.map((status) => {
      const count = applications.filter((a) => a.status === status).length;
      return {
        status,
        count,
        pct: Math.round((count / total) * 100),
      };
    });
  }, [applications]);

  const loading = companyLoading || jobsLoading || applicationsLoading;

  return (
    <div className="stack-lg">
      <section className="page-header">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" />
            RECRUITER WORKSPACE
          </div>
          <h1>Hiring Overview</h1>
          <p className="muted-text">
            Manage your company profile, open requisitions, and candidate pipeline.
          </p>
        </div>
        <div className="header-actions">
          <Link to="/recruiter/company" className="btn btn-secondary">
            <Building2 size={15} /> Company profile
          </Link>
          <Link to="/recruiter/jobs" className="btn btn-primary">
            Manage jobs <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      {!companyLoading && !company && (
        <div className="callout callout-warning">
          <AlertTriangle size={18} />
          <div className="callout-body">
            <strong>Register your company to start hiring</strong>
            <p>
              You need a registered and admin-approved company profile before you can create job
              postings.
            </p>
          </div>
          <Link to="/recruiter/company" className="btn btn-primary btn-sm">
            Register company
          </Link>
        </div>
      )}

      {!companyLoading && company && company.status === 'pending' && (
        <div className="callout callout-info">
          <Clock size={18} />
          <div className="callout-body">
            <strong>{company.name} is awaiting admin approval</strong>
            <p>
              An administrator must approve your company before you can publish new job openings.
            </p>
          </div>
          <StatusBadge status={company.status} />
        </div>
      )}

      {!companyLoading && company && company.status === 'rejected' && (
        <div className="callout callout-danger">
          <AlertTriangle size={18} />
          <div className="callout-body">
            <strong>Company registration rejected</strong>
            <p>
              Please review and update your company details, or contact an administrator.
            </p>
          </div>
          <Link to="/recruiter/company" className="btn btn-secondary btn-sm">
            Review details
          </Link>
        </div>
      )}

      {!companyLoading && company && company.status === 'approved' && (
        <div className="company-banner card">
          <div className="company-banner-left">
            <CompanyAvatar company={company} size="md" />
            <div>
              <div className="company-banner-title">
                <strong>{company.name}</strong>
                <StatusBadge status={company.status} />
              </div>
              <small className="muted-text">
                {company.industry} · {company.location}
              </small>
            </div>
          </div>
          <Link to="/recruiter/jobs" className="btn btn-secondary btn-sm">
            Post a job <ArrowRight size={14} />
          </Link>
        </div>
      )}

      {loading ? (
        <SkeletonCards count={4} />
      ) : (
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">
              <Briefcase size={14} /> Approved Openings
            </span>
            <strong className="stat-value">{stats.approvedJobs}</strong>
            <small className="stat-sub">{stats.pendingJobs} pending approval</small>
          </div>

          <div className="stat-card">
            <span className="stat-label">
              <Users size={14} /> Total Applicants
            </span>
            <strong className="stat-value">{stats.totalApps}</strong>
            <small className="stat-sub">Across your posted roles</small>
          </div>

          <div className="stat-card">
            <span className="stat-label">
              <Clock size={14} /> Shortlisted / Interviews
            </span>
            <strong className="stat-value">{stats.shortlisted}</strong>
            <small className="stat-sub">Active evaluation pipeline</small>
          </div>

          <div className="stat-card">
            <span className="stat-label">
              <CheckCircle2 size={14} /> Selected Hires
            </span>
            <strong className="stat-value">{stats.selected}</strong>
            <small className="stat-sub">Offers / final selections</small>
          </div>
        </div>
      )}

      <div className="dashboard-two-col">
        <section className="card stack-md">
          <div className="section-head">
            <div>
              <h2 className="card-title">Pipeline Breakdown</h2>
              <p className="muted-text">Stage-wise candidate distribution</p>
            </div>
            <Link to="/recruiter/applications" className="text-btn">
              Open pipeline <ArrowRight size={13} />
            </Link>
          </div>

          <div className="funnel-list">
            {funnel.map((row) => (
              <div key={row.status} className="funnel-row">
                <div className="funnel-labels">
                  <span>{row.status}</span>
                  <strong>{row.count}</strong>
                </div>
                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{ width: `${applications.length ? row.pct : 0}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="card stack-md">
          <div className="section-head">
            <div>
              <h2 className="card-title">Recent Applicants</h2>
              <p className="muted-text">Newest candidates needing review</p>
            </div>
            <Link to="/recruiter/applications" className="text-btn">
              Review all <ArrowRight size={13} />
            </Link>
          </div>

          {applicationsLoading ? (
            <SkeletonRows count={3} />
          ) : applications.length === 0 ? (
            <div className="compact-empty">
              <Users size={20} />
              <p>No candidates have applied to your postings yet.</p>
            </div>
          ) : (
            <div className="compact-list">
              {applications.slice(0, 5).map((app) => (
                <div key={app._id} className="compact-item">
                  <div className="compact-item-body">
                    <strong>{app.candidate?.name || 'Candidate'}</strong>
                    <small>
                      {app.job?.title || 'Job'} · {formatDate(app.createdAt)}
                    </small>
                  </div>
                  <StatusBadge status={app.status} />
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
