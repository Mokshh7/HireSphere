import { useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Bookmark } from 'lucide-react';
import { fetchJobs } from '../../features/jobs/jobsSlice';
import {
  fetchMyApplications,
  fetchMyProfile,
  toggleSavedJob,
} from '../../features/candidate/candidateSlice';
import { useToast } from '../../context/toastContextInstance';
import JobCard from '../../components/JobCard';
import EmptyState from '../../components/EmptyState';
import { SkeletonRows } from '../../components/LoadingSkeleton';

export default function SavedJobsPage() {
  const dispatch = useDispatch();
  const toast = useToast();

  const { user } = useSelector((state) => state.auth);
  const { jobs, loading } = useSelector((state) => state.jobs);
  const { profile, applications, savedJobIds } = useSelector((state) => state.candidate);

  useEffect(() => {
    dispatch(fetchJobs({ limit: 50 }));
    dispatch(fetchMyProfile());
    dispatch(fetchMyApplications());
  }, [dispatch]);

  const savedJobs = useMemo(
    () => jobs.filter((job) => savedJobIds.includes(job._id)),
    [jobs, savedJobIds]
  );

  const appliedJobIds = useMemo(
    () => new Set(applications.map((a) => (typeof a.job === 'object' ? a.job?._id : a.job))),
    [applications]
  );

  const handleToggleSave = (jobId) => {
    dispatch(toggleSavedJob({ jobId, userId: user?.id }));
    toast.info('Removed from saved jobs.');
  };

  return (
    <div className="stack-lg">
      <section className="page-header">
        <div>
          <div className="eyebrow">
            <span className="eyebrow-line" />
            BOOKMARKS
          </div>
          <h1>Saved Jobs</h1>
          <p className="muted-text">
            Roles you bookmarked while exploring the opportunity board.
          </p>
        </div>
        <Link to="/" className="btn btn-secondary btn-sm">
          Explore all roles
        </Link>
      </section>

      {loading ? (
        <SkeletonRows count={3} />
      ) : savedJobs.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="No saved jobs yet"
          description="Click the bookmark icon on any opening to save it here for quick comparison."
          secondaryAction={
            <Link to="/" className="btn btn-primary">
              Browse open jobs
            </Link>
          }
        />
      ) : (
        <div className="job-list">
          {savedJobs.map((job, idx) => (
            <JobCard
              key={job._id}
              job={job}
              index={idx}
              isSaved
              isApplied={appliedJobIds.has(job._id)}
              candidateSkills={profile?.skills || []}
              showMatch
              onToggleSave={handleToggleSave}
            />
          ))}
        </div>
      )}
    </div>
  );
}
