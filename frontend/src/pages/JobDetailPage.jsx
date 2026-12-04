import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowLeft,
  Bookmark,
  Briefcase,
  Building2,
  Calendar,
  CheckCircle2,
  ExternalLink,
  FileText,
  MapPin,
  Sparkles,
  Upload,
  Users,
} from 'lucide-react';
import { clearSelectedJob, fetchJobById } from '../features/jobs/jobsSlice';
import {
  applyToJob,
  fetchMyApplications,
  fetchMyProfile,
  toggleSavedJob,
  updateMyProfile,
} from '../features/candidate/candidateSlice';
import { useToast } from '../context/toastContextInstance';
import CompanyAvatar from '../components/CompanyAvatar';
import Modal from '../components/Modal';
import EmptyState from '../components/EmptyState';
import { SkeletonRows } from '../components/LoadingSkeleton';
import {
  JOB_TYPE_LABELS,
  formatDate,
  formatExperienceRange,
  formatFileSize,
  formatSalaryRange,
} from '../utils/formatters';
import { computeSkillMatch } from '../utils/jobMatch';

export default function JobDetailPage() {
  const { id } = useParams();
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const toast = useToast();

  const { user, token } = useSelector((state) => state.auth);
  const { selectedJob: job, detailLoading, detailError } = useSelector((state) => state.jobs);
  const {
    profile,
    profileNotCreated,
    applications,
    savedJobIds,
    applying,
  } = useSelector((state) => state.candidate);

  const [applyModalOpen, setApplyModalOpen] = useState(false);
  const [resumeModeChoice, setResumeModeChoice] = useState(null);
  const [resumeFile, setResumeFile] = useState(null);
  const [coverLetter, setCoverLetter] = useState('');
  const [quickLocation, setQuickLocation] = useState('');
  const [quickHeadline, setQuickHeadline] = useState('');
  const [formError, setFormError] = useState('');

  useEffect(() => {
    dispatch(fetchJobById(id));
    return () => {
      dispatch(clearSelectedJob());
    };
  }, [dispatch, id]);

  useEffect(() => {
    if (token && user?.role === 'candidate') {
      dispatch(fetchMyProfile());
      dispatch(fetchMyApplications());
    }
  }, [dispatch, token, user?.role]);

  const resumeMode = resumeModeChoice ?? (profile?.resume?.originalName ? 'saved' : 'upload');
  const setResumeMode = setResumeModeChoice;

  const existingApplication = useMemo(
    () =>
      applications.find(
        (app) => (typeof app.job === 'object' ? app.job?._id : app.job) === id
      ),
    [applications, id]
  );

  const isSaved = savedJobIds.includes(id);

  const match = useMemo(() => {
    if (user?.role !== 'candidate' || !job?.requiredSkills?.length || !profile?.skills?.length) {
      return null;
    }
    return computeSkillMatch(profile.skills, job.requiredSkills);
  }, [user?.role, job, profile]);

  const handleOpenApply = () => {
    if (!token || !user) {
      toast.info('Please sign in as a candidate to apply.');
      navigate('/login', { state: { from: { pathname: `/jobs/${id}` } } });
      return;
    }
    setFormError('');
    setApplyModalOpen(true);
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0] || null;
    setFormError('');
    if (!file) {
      setResumeFile(null);
      return;
    }
    if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
      setFormError('Only PDF files are accepted.');
      setResumeFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setFormError('Resume file cannot exceed 5 MB.');
      setResumeFile(null);
      return;
    }
    setResumeFile(file);
  };

  const handleSubmitApplication = async (e) => {
    e.preventDefault();
    setFormError('');

    if (resumeMode === 'upload' && !resumeFile) {
      setFormError('Please select a PDF resume (up to 5 MB).');
      return;
    }
    if (resumeMode === 'saved' && !profile?.resume?.originalName) {
      setFormError('No saved resume found on your profile. Upload a PDF resume instead.');
      return;
    }

    try {
      // Backend requires a CandidateProfile document to exist before applying
      if (profileNotCreated) {
        await dispatch(
          updateMyProfile({
            personalInfo: {
              headline: quickHeadline.trim() || 'Job Seeker',
              location: quickLocation.trim() || 'India',
            },
          })
        ).unwrap();
      }

      await dispatch(
        applyToJob({
          jobId: id,
          coverLetter: coverLetter.trim(),
          resumeFile: resumeMode === 'upload' ? resumeFile : null,
        })
      ).unwrap();

      await dispatch(fetchMyApplications());
      setApplyModalOpen(false);
      setCoverLetter('');
      setResumeFile(null);
      toast.success('Application submitted successfully.');
    } catch (err) {
      setFormError(err || 'Failed to submit application.');
    }
  };

  if (detailLoading) {
    return (
      <div className="stack-lg">
        <Link to="/" className="back-link">
          <ArrowLeft size={15} /> Back to opportunities
        </Link>
        <SkeletonRows count={4} />
      </div>
    );
  }

  if (detailError || !job) {
    return (
      <div className="stack-lg">
        <Link to="/" className="back-link">
          <ArrowLeft size={15} /> Back to opportunities
        </Link>
        <EmptyState
          title="Role unavailable"
          description={detailError || 'This opening may have expired, closed, or been removed.'}
          actionLabel="Browse open roles"
          onAction={() => navigate('/')}
        />
      </div>
    );
  }

  return (
    <div className="stack-lg">
      <div className="detail-topbar">
        <Link to="/" className="back-link">
          <ArrowLeft size={15} /> Back to opportunities
        </Link>
        {user?.role !== 'recruiter' && (
          <button
            type="button"
            className={`btn btn-secondary btn-sm ${isSaved ? 'btn-saved' : ''}`}
            onClick={() => {
              dispatch(toggleSavedJob({ jobId: job._id, userId: user?.id }));
              toast.info(isSaved ? 'Removed from saved jobs.' : 'Saved to your job list.');
            }}
          >
            <Bookmark size={14} fill={isSaved ? 'currentColor' : 'none'} />
            {isSaved ? 'Saved' : 'Save role'}
          </button>
        )}
      </div>

      <div className="detail-grid">
        <div className="detail-main card">
          <div className="detail-header">
            <CompanyAvatar company={job.company} size="lg" />
            <div>
              <div className="detail-company-line">
                <span>{job.company?.name || 'Company'}</span>
                {job.company?.industry && (
                  <>
                    <span className="dot">·</span>
                    <span>{job.company.industry}</span>
                  </>
                )}
              </div>
              <h1>{job.title}</h1>
              <div className="detail-chips">
                <span>
                  <MapPin size={14} /> {job.location}
                </span>
                <span>
                  <Briefcase size={14} /> {JOB_TYPE_LABELS[job.jobType] || job.jobType}
                </span>
                <span>
                  <Users size={14} /> {job.vacancyCount}{' '}
                  {job.vacancyCount === 1 ? 'vacancy' : 'vacancies'}
                </span>
                <span>
                  <Calendar size={14} /> Apply by {formatDate(job.deadline)}
                </span>
              </div>
            </div>
          </div>

          <div className="detail-section">
            <h3>Role Overview</h3>
            <p className="prose">{job.description}</p>
          </div>

          {job.responsibilities?.length > 0 && (
            <div className="detail-section">
              <h3>Key Responsibilities</h3>
              <ul className="detail-list">
                {job.responsibilities.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {job.requiredSkills?.length > 0 && (
            <div className="detail-section">
              <h3>Required Skills</h3>
              <div className="tag-list">
                {job.requiredSkills.map((skill) => {
                  const isMatched = match?.matchedSkills.includes(skill);
                  return (
                    <span
                      key={skill}
                      className={`tag ${isMatched ? 'tag-matched' : ''}`}
                    >
                      {skill}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          {job.qualifications?.length > 0 && (
            <div className="detail-section">
              <h3>Qualifications</h3>
              <ul className="detail-list">
                {job.qualifications.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <aside className="detail-sidebar stack-md">
          <div className="card">
            <h3 className="card-title">Compensation & Requirements</h3>
            <dl className="fact-list">
              <div>
                <dt>Salary Range</dt>
                <dd>{formatSalaryRange(job.salaryRange)}</dd>
              </div>
              <div>
                <dt>Experience</dt>
                <dd>{formatExperienceRange(job.experience)}</dd>
              </div>
              <div>
                <dt>Employment Type</dt>
                <dd>{JOB_TYPE_LABELS[job.jobType] || job.jobType}</dd>
              </div>
              <div>
                <dt>Posted On</dt>
                <dd>{formatDate(job.createdAt)}</dd>
              </div>
              <div>
                <dt>Application Deadline</dt>
                <dd>{formatDate(job.deadline)}</dd>
              </div>
            </dl>

            <div className="apply-cta-box">
              {user?.role === 'recruiter' || user?.role === 'admin' ? (
                <p className="muted-text">
                  Signed in as <strong>{user.role}</strong>. Candidate accounts can submit
                  applications.
                </p>
              ) : existingApplication ? (
                <div className="already-applied-box">
                  <CheckCircle2 size={18} />
                  <div>
                    <strong>Application submitted</strong>
                    <p>Current status: {existingApplication.status}</p>
                  </div>
                  <Link to="/candidate/applications" className="btn btn-secondary btn-sm btn-full">
                    Track application
                  </Link>
                </div>
              ) : (
                <button
                  type="button"
                  className="btn btn-primary btn-full"
                  onClick={handleOpenApply}
                >
                  Apply for this position
                </button>
              )}
            </div>
          </div>

          {match && (
            <div className="card match-card">
              <div className="match-header">
                <span className="match-badge">
                  <Sparkles size={14} /> {match.percentage}% Skill Match
                </span>
                <small>Profile comparison</small>
              </div>
              <div className="progress-track">
                <div className="progress-fill" style={{ width: `${match.percentage}%` }} />
              </div>
              {match.matchedSkills.length > 0 && (
                <div className="match-group">
                  <small>Matched skills</small>
                  <div className="tag-list">
                    {match.matchedSkills.map((s) => (
                      <span key={s} className="tag tag-matched">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {match.missingSkills.length > 0 && (
                <div className="match-group">
                  <small>Skills not yet on your profile</small>
                  <div className="tag-list">
                    {match.missingSkills.map((s) => (
                      <span key={s} className="tag tag-muted">
                        {s}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              <p className="match-disclaimer">
                Skill overlap is calculated transparently from your profile skills and does not
                determine hiring outcomes.
              </p>
            </div>
          )}

          {job.company && (
            <div className="card">
              <h3 className="card-title">
                <Building2 size={15} /> About {job.company.name}
              </h3>
              <p className="muted-text">
                {job.company.industry} · {job.company.location}
              </p>
              {job.company.website && (
                <a
                  href={
                    job.company.website.startsWith('http')
                      ? job.company.website
                      : `https://${job.company.website}`
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="external-link"
                >
                  Visit company website <ExternalLink size={13} />
                </a>
              )}
            </div>
          )}
        </aside>
      </div>

      <Modal
        isOpen={applyModalOpen}
        onClose={() => setApplyModalOpen(false)}
        title={`Apply for ${job.title}`}
        subtitle={`${job.company?.name || 'Company'} · ${job.location}`}
        size="md"
      >
        <form className="form-stack" onSubmit={handleSubmitApplication}>
          {profileNotCreated && (
            <div className="callout callout-info">
              <strong>Initialize your candidate profile</strong>
              <p>
                A candidate profile is required before applying. Fill in a quick headline and
                location below (you can complete the rest later).
              </p>
              <div className="form-row-2">
                <label className="field">
                  <span>Headline</span>
                  <input
                    type="text"
                    value={quickHeadline}
                    onChange={(e) => setQuickHeadline(e.target.value)}
                    placeholder="e.g. Full-Stack Engineer"
                  />
                </label>
                <label className="field">
                  <span>Location</span>
                  <input
                    type="text"
                    value={quickLocation}
                    onChange={(e) => setQuickLocation(e.target.value)}
                    placeholder="e.g. Bengaluru, IN"
                  />
                </label>
              </div>
            </div>
          )}

          <div className="field">
            <span>Resume (PDF)</span>
            {profile?.resume?.originalName && (
              <div className="radio-group">
                <label className={`radio-card ${resumeMode === 'saved' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="resumeMode"
                    value="saved"
                    checked={resumeMode === 'saved'}
                    onChange={() => {
                      setResumeMode('saved');
                      setFormError('');
                    }}
                  />
                  <FileText size={16} />
                  <div>
                    <strong>Use saved profile resume</strong>
                    <small>
                      {profile.resume.originalName} ({formatFileSize(profile.resume.size)})
                    </small>
                  </div>
                </label>

                <label className={`radio-card ${resumeMode === 'upload' ? 'selected' : ''}`}>
                  <input
                    type="radio"
                    name="resumeMode"
                    value="upload"
                    checked={resumeMode === 'upload'}
                    onChange={() => {
                      setResumeMode('upload');
                      setFormError('');
                    }}
                  />
                  <Upload size={16} />
                  <div>
                    <strong>Upload a tailored PDF resume</strong>
                    <small>Max file size 5 MB</small>
                  </div>
                </label>
              </div>
            )}

            {resumeMode === 'upload' && (
              <label className="file-dropzone">
                <Upload size={18} />
                <span>
                  {resumeFile
                    ? `${resumeFile.name} (${formatFileSize(resumeFile.size)})`
                    : 'Choose PDF resume (up to 5 MB)'}
                </span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={handleFileChange}
                />
              </label>
            )}
          </div>

          <label className="field">
            <span>Cover Letter (Optional)</span>
            <textarea
              rows={4}
              maxLength={5000}
              value={coverLetter}
              onChange={(e) => setCoverLetter(e.target.value)}
              placeholder="Share why you're excited about this role and relevant highlights from your experience..."
            />
            <small className="field-hint">{coverLetter.length} / 5000 characters</small>
          </label>

          {formError && <p className="form-error">{formError}</p>}

          <div className="modal-actions">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={() => setApplyModalOpen(false)}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={applying}>
              {applying ? 'Submitting application…' : 'Submit application'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
