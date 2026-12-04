import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowRight,
  Bookmark,
  CalendarClock,
  CheckCircle2,
  FileText,
  Sparkles,
  UserCircle,
} from 'lucide-react';
import { fetchMyApplications, fetchMyProfile } from '../../features/candidate/candidateSlice';
import StatusBadge from '../../components/StatusBadge';
import CompanyAvatar from '../../components/CompanyAvatar';
import EmptyState from '../../components/EmptyState';
import { SkeletonCards, SkeletonRows } from '../../components/LoadingSkeleton';
import { formatDate } from '../../utils/formatters';

export default function CandidateDashboardPage() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.auth);
  const {
    profile,
    completionPercentage,
    applications,
    savedJobIds,
    profileLoading,
    applicationsLoading,
  } = useSelector((state) => state.candidate);

  useEffect(() => {
    dispatch(fetchMyProfile());
    dispatch(fetchMyApplications());
  }, [dispatch]);

  const stats = useMemo(() => {
    const inReview = applications.filter((a) =>
      ['Under Review', 'Shortlisted'].includes(a.status)
    ).length;
    const interviews = applications.filter((a) => a.status === 'Interview Scheduled').length;
    const selected = applications.filter((a) => a.status === 'Selected').length;
    return {
      total: applications.length,
      inReview,
      interviews,
      selected,
      saved: savedJobIds.length,
    };
  }, [applications, savedJobIds.length]);

  const missingChecklist = useMemo(() => {
    const items = [];
    if (!profile?.personalInfo?.headline) items.push('Add a professional headline');
    if (!profile?.personalInfo?.summary) items.push('Write a short bio/summary');
    if (!profile?.skills?.length) items.push('List your core skills');
    if (!profile?.experience?.length) items.push('Add work experience');
    if (!profile?.education?.length) items.push('Add education history');
    if (!profile?.resume?.originalName) items.push('Upload your PDF resume');
    return items;
  }, [profile]);

  const interviewApps = useMemo(
    () => applications.filter((a) => a.status === 'Interview Scheduled'),
    [applications]
  );

  const loading = profileLoading || applicationsLoading;

  return (
    <div className="stack-lg">
      <section className="page-header">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" />
            CANDIDATE WORKSPACE
          </div>
          <h1>Welcome, {user?.name?.split(' ')[0] || 'Candidate'}.</h1>
          <p className="muted-text">
            Track your profile strength, active applications, and upcoming interview stages.
          </p>
        </div>
        <div className="header-actions">
          <Link to="/candidate/profile" className="btn btn-secondary">
            <UserCircle size={16} /> Edit profile
          </Link>
          <Link to="/" className="btn btn-primary">
            Browse roles <ArrowRight size={15} />
          </Link>
        </div>
      </section>

      {loading ? (
        <SkeletonCards count={4} />
      ) : (
        <div className="stats-grid">
          <div className="stat-card">
            <span className="stat-label">
              <FileText size={14} /> Applications Sent
            </span>
            <strong className="stat-value">{stats.total}</strong>
            <small className="stat-sub">Across all active openings</small>
          </div>

          <div className="stat-card">
            <span className="stat-label">
              <Sparkles size={14} /> Under Review / Shortlisted
            </span>
            <strong className="stat-value">{stats.inReview}</strong>
            <small className="stat-sub">Progressed by hiring teams</small>
          </div>

          <div className="stat-card">
            <span className="stat-label">
              <CalendarClock size={14} /> Interview Stage
            </span>
            <strong className="stat-value">{stats.interviews}</strong>
            <small className="stat-sub">Scheduled or awaiting round</small>
          </div>

          <div className="stat-card">
            <span className="stat-label">
              <Bookmark size={14} /> Saved Roles
            </span>
            <strong className="stat-value">{stats.saved}</strong>
            <small className="stat-sub">Bookmarked for later</small>
          </div>
        </div>
      )}

      <div className="dashboard-two-col">
        <section className="card stack-md">
          <div className="section-head">
            <div>
              <h2 className="card-title">Profile Completion</h2>
              <p className="muted-text">
                Complete profiles help recruiters evaluate your skills faster.
              </p>
            </div>
            <span className="completion-pct">{completionPercentage}%</span>
          </div>

          <div className="progress-track progress-lg">
            <div className="progress-fill" style={{ width: `${completionPercentage}%` }} />
          </div>

          {missingChecklist.length === 0 ? (
            <div className="callout callout-success">
              <CheckCircle2 size={16} />
              <span>Your core profile sections and resume are ready.</span>
            </div>
          ) : (
            <div className="checklist">
              <small className="checklist-caption">Recommended next steps</small>
              <ul>
                {missingChecklist.slice(0, 4).map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          <div>
            <Link to="/candidate/profile" className="btn btn-secondary btn-sm">
              Update profile & resume <ArrowRight size={14} />
            </Link>
          </div>
        </section>

        <section className="card stack-md">
          <div className="section-head">
            <div>
              <h2 className="card-title">Interview Stage Updates</h2>
              <p className="muted-text">Applications currently in Interview Scheduled stage</p>
            </div>
            <Link to="/candidate/applications" className="text-btn">
              View all <ArrowRight size={13} />
            </Link>
          </div>

          {interviewApps.length === 0 ? (
            <div className="compact-empty">
              <CalendarClock size={20} />
              <p>No interviews scheduled yet. Applications moved to Interview Scheduled will appear here.</p>
            </div>
          ) : (
            <div className="compact-list">
              {interviewApps.map((app) => {
                const latest = app.statusHistory?.[app.statusHistory.length - 1];
                return (
                  <div key={app._id} className="compact-item">
                    <CompanyAvatar company={app.company} size="sm" />
                    <div className="compact-item-body">
                      <strong>{app.job?.title || 'Role'}</strong>
                      <small>
                        {app.company?.name} · {latest?.note || 'Interview stage updated'}
                      </small>
                    </div>
                    <StatusBadge status={app.status} />
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <section className="card stack-md">
        <div className="section-head">
          <div>
            <h2 className="card-title">Recent Applications</h2>
            <p className="muted-text">Latest status across your submitted applications</p>
          </div>
          {applications.length > 0 && (
            <Link to="/candidate/applications" className="text-btn">
              Full history <ArrowRight size={13} />
            </Link>
          )}
        </div>

        {applicationsLoading ? (
          <SkeletonRows count={3} />
        ) : applications.length === 0 ? (
          <EmptyState
            title="No applications submitted yet"
            description="Browse open positions and apply using your saved PDF resume or upload a tailored copy."
            actionLabel="Explore open jobs"
            onAction={() => {}}
            secondaryAction={
              <Link to="/" className="btn btn-primary">
                Explore open jobs
              </Link>
            }
          />
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Role</th>
                  <th>Company</th>
                  <th>Applied On</th>
                  <th>Resume</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {applications.slice(0, 6).map((app) => (
                  <tr key={app._id}>
                    <td>
                      <strong>{app.job?.title || 'Position'}</strong>
                      <div className="table-sub">{app.job?.location}</div>
                    </td>
                    <td>{app.company?.name || '—'}</td>
                    <td>{formatDate(app.createdAt)}</td>
                    <td className="table-sub">{app.resume?.originalName || 'PDF'}</td>
                    <td>
                      <StatusBadge status={app.status} />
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
