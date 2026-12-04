import { useMemo, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  Bell,
  Bookmark,
  Briefcase,
  Building2,
  CheckCheck,
  Compass,
  FileText,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserCircle,
  Users,
  X,
} from 'lucide-react';
import { logout } from '../features/auth/authSlice';
import { resetCandidateState } from '../features/candidate/candidateSlice';
import { resetRecruiterState } from '../features/recruiter/recruiterSlice';
import { resetAdminState } from '../features/admin/adminSlice';
import { useToast } from '../context/toastContextInstance';
import { formatDateTime, getInitials } from '../utils/formatters';
import { getReadNotificationIds, markNotificationIdsRead } from '../utils/localRegistries';

const ROUTE_TITLES = {
  '/': 'Opportunity Board',
  '/login': 'Sign In',
  '/register': 'Create Account',
  '/candidate/dashboard': 'Candidate Dashboard',
  '/candidate/profile': 'Profile & Resume',
  '/candidate/applications': 'My Applications',
  '/candidate/saved': 'Saved Jobs',
  '/recruiter/dashboard': 'Recruiter Dashboard',
  '/recruiter/company': 'Company Profile',
  '/recruiter/jobs': 'Manage Jobs',
  '/recruiter/applications': 'Applicant Pipeline',
  '/admin/dashboard': 'Platform Overview',
  '/admin/companies': 'Company Verification',
  '/admin/jobs': 'Job Moderation',
};

export default function AppLayout() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const { user, token } = useSelector((state) => state.auth);
  const { applications: candidateApps, savedJobIds } = useSelector((state) => state.candidate);
  const { applications: recruiterApps } = useSelector((state) => state.recruiter);
  const { companies: adminCompanies, jobs: adminJobs } = useSelector((state) => state.admin);

  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [readIds, setReadIds] = useState(() => getReadNotificationIds(user?.id));

  const navGroups = useMemo(() => {
    const publicGroup = [
      { to: '/', label: 'Opportunity Board', icon: Compass, end: true },
    ];

    if (!token || !user) {
      return [{ caption: 'DISCOVER', items: publicGroup }];
    }

    if (user.role === 'candidate') {
      return [
        { caption: 'DISCOVER', items: publicGroup },
        {
          caption: 'CANDIDATE WORKSPACE',
          items: [
            { to: '/candidate/dashboard', label: 'Overview', icon: LayoutDashboard },
            { to: '/candidate/profile', label: 'Profile & Resume', icon: UserCircle },
            {
              to: '/candidate/applications',
              label: 'Applications',
              icon: FileText,
              badge: candidateApps.length || null,
            },
            {
              to: '/candidate/saved',
              label: 'Saved Jobs',
              icon: Bookmark,
              badge: savedJobIds.length || null,
            },
          ],
        },
      ];
    }

    if (user.role === 'recruiter') {
      return [
        { caption: 'DISCOVER', items: publicGroup },
        {
          caption: 'RECRUITER WORKSPACE',
          items: [
            { to: '/recruiter/dashboard', label: 'Overview', icon: LayoutDashboard },
            { to: '/recruiter/company', label: 'Company Profile', icon: Building2 },
            { to: '/recruiter/jobs', label: 'Job Postings', icon: Briefcase },
            {
              to: '/recruiter/applications',
              label: 'Applicants',
              icon: Users,
              badge: recruiterApps.length || null,
            },
          ],
        },
      ];
    }

    if (user.role === 'admin') {
      const pendingCompanyCount = adminCompanies.filter((c) => c.status === 'pending').length;
      const pendingJobCount = adminJobs.filter((j) => j.status === 'pending').length;
      return [
        { caption: 'DISCOVER', items: publicGroup },
        {
          caption: 'ADMINISTRATION',
          items: [
            { to: '/admin/dashboard', label: 'Platform Overview', icon: LayoutDashboard },
            {
              to: '/admin/companies',
              label: 'Companies',
              icon: Building2,
              badge: pendingCompanyCount || null,
            },
            {
              to: '/admin/jobs',
              label: 'Job Moderation',
              icon: ShieldCheck,
              badge: pendingJobCount || null,
            },
          ],
        },
      ];
    }

    return [{ caption: 'DISCOVER', items: publicGroup }];
  }, [token, user, candidateApps.length, savedJobIds.length, recruiterApps.length, adminCompanies, adminJobs]);

  const notifications = useMemo(() => {
    if (!user) return [];
    const items = [];
    if (user.role === 'candidate') {
      candidateApps.forEach((app) => {
        const latest = app.statusHistory?.[app.statusHistory.length - 1];
        items.push({
          id: `app-${app._id}-${app.status}`,
          title: `${app.job?.title || 'Application'} · ${app.status}`,
          subtitle: latest?.note || `Updated at ${app.company?.name || 'company'}`,
          time: latest?.changedAt || app.updatedAt || app.createdAt,
          to: '/candidate/applications',
        });
      });
    } else if (user.role === 'recruiter') {
      recruiterApps.slice(0, 8).forEach((app) => {
        items.push({
          id: `rec-app-${app._id}-${app.status}`,
          title: `${app.candidate?.name || 'Candidate'} · ${app.status}`,
          subtitle: `Applied for ${app.job?.title || 'role'}`,
          time: app.createdAt,
          to: '/recruiter/applications',
        });
      });
    } else if (user.role === 'admin') {
      adminCompanies
        .filter((c) => c.status === 'pending')
        .forEach((c) => {
          items.push({
            id: `adm-co-${c._id}`,
            title: `Company awaiting review: ${c.name}`,
            subtitle: `${c.industry} · ${c.location}`,
            time: c.createdAt,
            to: '/admin/companies',
          });
        });
      adminJobs
        .filter((j) => j.status === 'pending')
        .forEach((j) => {
          items.push({
            id: `adm-job-${j._id}`,
            title: `Job awaiting approval: ${j.title}`,
            subtitle: j.location,
            time: j.createdAt,
            to: '/admin/jobs',
          });
        });
    }
    return items.slice(0, 10);
  }, [user, candidateApps, recruiterApps, adminCompanies, adminJobs]);

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  const handleMarkAllRead = () => {
    if (!user) return;
    const next = markNotificationIdsRead(
      user.id,
      notifications.map((n) => n.id)
    );
    setReadIds(next);
  };

  const handleLogout = () => {
    dispatch(logout());
    dispatch(resetCandidateState());
    dispatch(resetRecruiterState());
    dispatch(resetAdminState());
    setMobileOpen(false);
    toast.info('You have signed out.');
    navigate('/');
  };

  const pageTitle =
    ROUTE_TITLES[location.pathname] ||
    (location.pathname.startsWith('/jobs/') ? 'Role Details' : 'Workspace');

  return (
    <div className="app-shell">
      {mobileOpen && (
        <div className="sidebar-backdrop" onClick={() => setMobileOpen(false)} />
      )}

      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="sidebar-top">
          <NavLink
            to="/"
            className="brand"
            onClick={() => setMobileOpen(false)}
          >
            <span className="brand-mark">H</span>
            <span className="brand-name">
              Hire<span>Sphere</span>
            </span>
          </NavLink>
          <button
            type="button"
            className="icon-btn mobile-close-btn"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Main navigation">
          {navGroups.map((group) => (
            <div key={group.caption} className="nav-group">
              <span className="nav-caption">{group.caption}</span>
              {group.items.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `nav-link ${isActive ? 'active' : ''}`
                    }
                    onClick={() => setMobileOpen(false)}
                  >
                    <Icon size={17} strokeWidth={1.8} />
                    <span>{item.label}</span>
                    {item.badge ? <span className="nav-badge">{item.badge}</span> : null}
                  </NavLink>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="sidebar-callout">
            <span className="callout-rule" />
            <strong>
              {user?.role === 'recruiter'
                ? 'Structured hiring pipeline.'
                : user?.role === 'admin'
                ? 'Platform governance.'
                : 'Built for meaningful careers.'}
            </strong>
            <p>
              {user?.role === 'recruiter'
                ? 'Review resumes, move candidates across stages, and manage openings.'
                : user?.role === 'admin'
                ? 'Verify companies and moderate job listings across HireSphere.'
                : 'Complete your profile, match your skills, and track every application.'}
            </p>
          </div>

          {user ? (
            <div className="account-card">
              <span className="account-avatar">{getInitials(user.name)}</span>
              <div className="account-info">
                <strong>{user.name}</strong>
                <small>{user.email}</small>
              </div>
              <button
                type="button"
                className="icon-btn"
                onClick={handleLogout}
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut size={16} />
              </button>
            </div>
          ) : (
            <div className="sidebar-auth-actions">
              <NavLink
                to="/login"
                className="btn btn-secondary btn-full"
                onClick={() => setMobileOpen(false)}
              >
                Sign in
              </NavLink>
              <NavLink
                to="/register"
                className="btn btn-primary btn-full"
                onClick={() => setMobileOpen(false)}
              >
                Create account
              </NavLink>
            </div>
          )}
        </div>
      </aside>

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="icon-btn mobile-menu-btn"
              onClick={() => setMobileOpen(true)}
              aria-label="Open navigation"
            >
              <Menu size={20} />
            </button>
            <div className="breadcrumbs">
              <span className="crumb-root">HireSphere</span>
              <span className="crumb-sep">/</span>
              <strong className="crumb-current">{pageTitle}</strong>
            </div>
          </div>

          <div className="topbar-right">
            {user ? (
              <>
                <div className="notif-wrapper">
                  <button
                    type="button"
                    className="icon-btn notif-btn"
                    onClick={() => setNotifOpen((prev) => !prev)}
                    aria-label="Activity notifications"
                  >
                    <Bell size={18} />
                    {unreadCount > 0 && <span className="notif-dot">{unreadCount}</span>}
                  </button>

                  {notifOpen && (
                    <div className="notif-popover">
                      <div className="notif-header">
                        <strong>Activity</strong>
                        {unreadCount > 0 && (
                          <button
                            type="button"
                            className="text-btn"
                            onClick={handleMarkAllRead}
                          >
                            <CheckCheck size={13} /> Mark read
                          </button>
                        )}
                      </div>
                      {notifications.length === 0 ? (
                        <p className="notif-empty">No recent activity updates yet.</p>
                      ) : (
                        <ul className="notif-list">
                          {notifications.map((n) => (
                            <li
                              key={n.id}
                              className={readIds.includes(n.id) ? 'read' : 'unread'}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  markNotificationIdsRead(user.id, [n.id]);
                                  setReadIds(getReadNotificationIds(user.id));
                                  setNotifOpen(false);
                                  navigate(n.to);
                                }}
                              >
                                <strong>{n.title}</strong>
                                <span>{n.subtitle}</span>
                                <small>{formatDateTime(n.time)}</small>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                </div>

                <span className={`role-pill role-${user.role}`}>
                  <span className="role-dot" />
                  {user.role} workspace
                </span>
              </>
            ) : (
              <div className="topbar-auth">
                <NavLink to="/login" className="btn btn-ghost btn-sm">
                  Sign in
                </NavLink>
                <NavLink to="/register" className="btn btn-primary btn-sm">
                  Create account
                </NavLink>
              </div>
            )}
          </div>
        </header>

        <main className="page-container">
          <Outlet />
        </main>

        <footer className="app-footer">
          <span>HireSphere ATS</span>
          <span>Connecting talent with structured hiring teams</span>
          <span>© {new Date().getFullYear()}</span>
        </footer>
      </div>
    </div>
  );
}
