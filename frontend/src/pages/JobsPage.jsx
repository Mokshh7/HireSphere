import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FilterX,
  MapPin,
  Search,
  SlidersHorizontal,
} from 'lucide-react';
import { fetchJobs, resetJobFilters, setJobFilters } from '../features/jobs/jobsSlice';
import { toggleSavedJob } from '../features/candidate/candidateSlice';
import { useDebounce } from '../hooks/useDebounce';
import { useToast } from '../context/toastContextInstance';
import JobCard from '../components/JobCard';
import EmptyState from '../components/EmptyState';
import { SkeletonRows } from '../components/LoadingSkeleton';
import { getRoleHome } from '../utils/roles';

export default function JobsPage() {
  const dispatch = useDispatch();
  const toast = useToast();

  const { user } = useSelector((state) => state.auth);
  const { jobs, totalJobs, currentPage, totalPages, filters, loading, error } = useSelector(
    (state) => state.jobs
  );
  const { profile, applications, savedJobIds } = useSelector((state) => state.candidate);

  const [searchInput, setSearchInput] = useState(filters.search);
  const [locationInput, setLocationInput] = useState(filters.location);

  const debouncedSearch = useDebounce(searchInput, 280);
  const debouncedLocation = useDebounce(locationInput, 280);

  useEffect(() => {
    if (debouncedSearch !== filters.search || debouncedLocation !== filters.location) {
      dispatch(
        setJobFilters({
          search: debouncedSearch,
          location: debouncedLocation,
          page: 1,
        })
      );
    }
  }, [debouncedSearch, debouncedLocation, filters.search, filters.location, dispatch]);

  useEffect(() => {
    dispatch(fetchJobs(filters));
  }, [dispatch, filters]);

  const appliedJobIds = useMemo(
    () => new Set(applications.map((a) => (typeof a.job === 'object' ? a.job?._id : a.job))),
    [applications]
  );

  const candidateSkills = profile?.skills || [];
  const hasActiveFilters = Boolean(filters.search || filters.location || filters.jobType);

  const handleClearFilters = () => {
    setSearchInput('');
    setLocationInput('');
    dispatch(resetJobFilters());
  };

  const handleToggleSave = (jobId) => {
    const wasSaved = savedJobIds.includes(jobId);
    dispatch(toggleSavedJob({ jobId, userId: user?.id }));
    toast.info(wasSaved ? 'Removed from saved jobs.' : 'Saved job to your shortlist.');
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    dispatch(
      setJobFilters({
        search: searchInput,
        location: locationInput,
        page: 1,
      })
    );
  };

  return (
    <div className="stack-lg">
      <section className="hero-banner">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="eyebrow-line" />
            APPLICANT TRACKING & OPPORTUNITY BOARD
          </div>
          <h1>
            Work that feels <em>like a good fit.</em>
          </h1>
          <p>
            Explore approved openings from verified companies, compare required skills against your
            profile, and follow every application stage in one place.
          </p>
        </div>
        <div className="hero-aside">
          <div className="hero-stat-pill">
            <strong>{totalJobs}</strong>
            <span>{totalJobs === 1 ? 'Open position' : 'Open positions'}</span>
          </div>
          {user && (
            <Link to={getRoleHome(user.role)} className="btn btn-secondary btn-sm">
              Go to {user.role} dashboard <ArrowRight size={14} />
            </Link>
          )}
        </div>
      </section>

      <section className="search-panel">
        <form className="search-bar" onSubmit={handleSearchSubmit}>
          <label className="search-field">
            <Search size={16} />
            <span className="sr-only">Search by job title, description or skill</span>
            <input
              type="text"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search role, keyword, or skill (e.g. React, Node.js)"
            />
          </label>

          <span className="search-divider" />

          <label className="search-field search-field-location">
            <MapPin size={16} />
            <span className="sr-only">Filter by city or remote</span>
            <input
              type="text"
              value={locationInput}
              onChange={(e) => setLocationInput(e.target.value)}
              placeholder="City or Remote"
            />
          </label>

          <span className="search-divider" />

          <label className="search-field search-field-select">
            <SlidersHorizontal size={15} />
            <span className="sr-only">Filter by employment type</span>
            <select
              value={filters.jobType}
              onChange={(e) => dispatch(setJobFilters({ jobType: e.target.value, page: 1 }))}
            >
              <option value="">All job types</option>
              <option value="full-time">Full-time</option>
              <option value="part-time">Part-time</option>
              <option value="internship">Internship</option>
              <option value="contract">Contract</option>
            </select>
          </label>

          <button type="submit" className="btn btn-primary search-submit">
            Find roles
          </button>
        </form>

        <div className="search-footer">
          <span>
            {loading
              ? 'Refreshing live listings…'
              : `Showing ${jobs.length} of ${totalJobs} approved ${
                  totalJobs === 1 ? 'role' : 'roles'
                }`}
          </span>
          {hasActiveFilters && (
            <button type="button" className="text-btn" onClick={handleClearFilters}>
              <FilterX size={13} /> Clear all filters
            </button>
          )}
        </div>
      </section>

      <section className="stack-md">
        <div className="section-head">
          <div>
            <h2>Latest opportunities</h2>
            <p className="muted-text">Sorted by most recently posted</p>
          </div>
          {totalPages > 1 && (
            <span className="page-indicator">
              Page {currentPage} of {totalPages}
            </span>
          )}
        </div>

        {error ? (
          <EmptyState
            title="Could not load job listings"
            description={error}
            actionLabel="Retry"
            onAction={() => dispatch(fetchJobs(filters))}
          />
        ) : loading ? (
          <SkeletonRows count={5} />
        ) : jobs.length === 0 ? (
          <EmptyState
            title={hasActiveFilters ? 'No roles match those filters' : 'No open roles right now'}
            description={
              hasActiveFilters
                ? 'Try broadening your keywords, clearing the location filter, or switching job types.'
                : 'Approved openings with active deadlines will appear here automatically.'
            }
            actionLabel={hasActiveFilters ? 'Clear filters' : undefined}
            onAction={hasActiveFilters ? handleClearFilters : undefined}
          />
        ) : (
          <>
            <div className="job-list">
              {jobs.map((job, idx) => (
                <JobCard
                  key={job._id}
                  job={job}
                  index={(currentPage - 1) * filters.limit + idx}
                  isSaved={savedJobIds.includes(job._id)}
                  isApplied={appliedJobIds.has(job._id)}
                  candidateSkills={candidateSkills}
                  showMatch={user?.role === 'candidate'}
                  onToggleSave={user?.role !== 'recruiter' ? handleToggleSave : undefined}
                />
              ))}
            </div>

            {totalPages > 1 && (
              <div className="pagination">
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={currentPage <= 1}
                  onClick={() => dispatch(setJobFilters({ page: currentPage - 1 }))}
                >
                  <ChevronLeft size={15} /> Previous
                </button>
                <div className="pagination-pages">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                    <button
                      key={pageNum}
                      type="button"
                      className={`page-num ${pageNum === currentPage ? 'active' : ''}`}
                      onClick={() => dispatch(setJobFilters({ page: pageNum }))}
                    >
                      {pageNum}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  disabled={currentPage >= totalPages}
                  onClick={() => dispatch(setJobFilters({ page: currentPage + 1 }))}
                >
                  Next <ChevronRight size={15} />
                </button>
              </div>
            )}
          </>
        )}
      </section>
    </div>
  );
}
