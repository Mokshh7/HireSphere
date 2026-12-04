import { memo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Bookmark, Briefcase, Clock, MapPin, Sparkles, Users } from 'lucide-react';
import CompanyAvatar from './CompanyAvatar';
import {
  JOB_TYPE_LABELS,
  formatDate,
  formatExperienceRange,
  formatSalaryRange,
} from '../utils/formatters';
import { computeSkillMatch } from '../utils/jobMatch';

const JobCard = memo(function JobCard({
  job,
  index,
  isSaved = false,
  isApplied = false,
  candidateSkills = [],
  showMatch = false,
  onToggleSave,
}) {
  const match = showMatch && candidateSkills.length > 0
    ? computeSkillMatch(candidateSkills, job.requiredSkills)
    : null;

  return (
    <article className="job-card">
      <div className="job-card-left">
        {typeof index === 'number' && (
          <span className="job-index">{String(index + 1).padStart(2, '0')}</span>
        )}
        <CompanyAvatar company={job.company} size="md" />
        <div className="job-card-body">
          <div className="job-card-title-row">
            <Link to={`/jobs/${job._id}`} className="job-card-title">
              {job.title}
            </Link>
            {isApplied && <span className="pill pill-applied">Applied</span>}
            {match && match.percentage !== null && (
              <span
                className={`pill ${
                  match.percentage >= 70
                    ? 'pill-match-high'
                    : match.percentage >= 40
                    ? 'pill-match-mid'
                    : 'pill-match-low'
                }`}
                title={`Matched: ${match.matchedSkills.join(', ') || 'None'} | Missing: ${
                  match.missingSkills.join(', ') || 'None'
                }`}
              >
                <Sparkles size={11} />
                {match.percentage}% skill match
              </span>
            )}
          </div>

          <div className="job-card-meta">
            <strong>{job.company?.name || 'Hiring Company'}</strong>
            {job.company?.industry && (
              <>
                <span className="dot">·</span>
                <span>{job.company.industry}</span>
              </>
            )}
            <span className="dot">·</span>
            <span className="meta-inline">
              <MapPin size={12} /> {job.location}
            </span>
          </div>

          {job.requiredSkills?.length > 0 && (
            <div className="tag-list">
              {job.requiredSkills.slice(0, 5).map((skill) => (
                <span key={skill} className="tag">
                  {skill}
                </span>
              ))}
              {job.requiredSkills.length > 5 && (
                <span className="tag tag-muted">+{job.requiredSkills.length - 5} more</span>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="job-card-right">
        <div className="job-card-facts">
          <span className="fact-primary">
            <Briefcase size={13} /> {JOB_TYPE_LABELS[job.jobType] || job.jobType}
          </span>
          <span className="fact-secondary">{formatSalaryRange(job.salaryRange)}</span>
          <span className="fact-muted">
            {formatExperienceRange(job.experience)}
            {job.vacancyCount ? (
              <>
                {' · '}
                <Users size={11} /> {job.vacancyCount} {job.vacancyCount === 1 ? 'opening' : 'openings'}
              </>
            ) : null}
          </span>
        </div>

        <div className="job-card-actions">
          <span className="deadline-hint">
            <Clock size={11} /> Closes {formatDate(job.deadline, { day: 'numeric', month: 'short' })}
          </span>
          <div className="job-card-buttons">
            {onToggleSave && (
              <button
                type="button"
                className={`bookmark-btn ${isSaved ? 'saved' : ''}`}
                onClick={() => onToggleSave(job._id)}
                aria-label={isSaved ? 'Remove from saved jobs' : 'Save job'}
                title={isSaved ? 'Saved' : 'Save job'}
              >
                <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
              </button>
            )}
            <Link to={`/jobs/${job._id}`} className="btn btn-secondary btn-sm">
              View role <ArrowUpRight size={14} />
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
});

export default JobCard;
