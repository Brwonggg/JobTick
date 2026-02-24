import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';
import OutcomePrompt from '../components/OutcomePrompt';
import JobDetailModal from '../components/JobDetailModal';

// Helper: clean company name into a domain-like string for logo APIs
const cleanCompanyDomain = (company) => {
  if (!company) return '';
  let name = company.toLowerCase();
  const suffixes = ['pte ltd', 'pte. ltd.', 'pvt ltd', 'pvt. ltd.', 'inc.', 'inc', 'llc', 'ltd.', 'ltd', 'corp.', 'corp', 'co.', 'group', 'holdings', 'international', 'technologies', 'technology', 'solutions', 'services', 'consulting'];
  for (const suffix of suffixes) {
    name = name.replace(new RegExp(`[,\\s]+${suffix.replace(/\./g, '\\.')}\\s*$`, 'i'), '');
  }
  name = name.replace(/\s*&\s*\w+/g, '');
  const regions = ['singapore', 'australia', 'asia', 'asia pacific', 'japan', 'china', 'india', 'europe', 'global', 'worldwide'];
  for (const region of regions) {
    name = name.replace(new RegExp(`[,\\s]+${region}\\s*$`, 'i'), '');
  }
  return name.trim().replace(/[^a-z0-9]/g, '');
};

const getFirstWordDomain = (company) => {
  if (!company) return '';
  return company.split(/[\s,&.-]/)[0].toLowerCase().replace(/[^a-z0-9]/g, '');
};

const getLogoUrl = (company) => {
  const domain = cleanCompanyDomain(company);
  return domain ? `https://logo.clearbit.com/${domain}.com` : '';
};

const toTitleCase = (str) => {
  if (!str) return '';
  const smallWords = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to']);
  return str.split(' ').map((word, i) => {
    if (word === word.toUpperCase() && word.length > 1) return word;
    if (i === 0 || !smallWords.has(word.toLowerCase())) {
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    }
    return word.toLowerCase();
  }).join(' ');
};

function HomeScreen() {
  const navigate = useNavigate();
  const [showSaved, setShowSaved] = useState(false);
  const [selectedJob, setSelectedJob] = useState(null);

  // Convex reactive queries
  const allJobs = useQuery(api.jobs.list, { limit: 50 }) ?? [];
  const savedJobs = useQuery(api.jobs.getBookmarked) ?? [];
  const applications = useQuery(api.applications.list) ?? [];
  const followupApps = useQuery(api.applications.needsFollowup) ?? [];

  // Convex mutations
  const bookmarkJob = useMutation(api.jobs.bookmark);
  const unbookmarkJob = useMutation(api.jobs.unbookmark);
  const recordOutcome = useMutation(api.outcomes.record);

  const loading = allJobs === undefined || savedJobs === undefined;

  const bookmarkedIds = new Set(savedJobs.map(j => j._id));
  const appliedJobIds = new Set(applications.filter(a => a.status !== 'saved').map(a => a.jobId));

  // Filter and sort matching jobs
  const matchingJobs = allJobs
    .filter(job => job.company && job.company !== 'Unknown Company')
    .slice(0, 10);

  const toggleSaveJob = async (job) => {
    const isBookmarked = bookmarkedIds.has(job._id);
    try {
      if (isBookmarked) {
        await unbookmarkJob({ jobId: job._id });
      } else {
        await bookmarkJob({ jobId: job._id });
      }
    } catch (err) {
      console.error('Failed to toggle bookmark:', err);
    }
  };

  if (loading) {
    return (
      <div className="screen">
        <div className="loading">
          <div className="spinner"></div>
          <p>Finding jobs for you...</p>
        </div>
      </div>
    );
  }

  const displayJobs = showSaved ? savedJobs : matchingJobs;

  return (
    <div className="screen">
      {showSaved ? (
        <div className="header-row">
          <h1 className="page-header">Saved Jobs</h1>
          <div className="header-icons">
            <button className="bookmark-btn" onClick={() => setShowSaved(false)}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="#3B82F6" stroke="#3B82F6" strokeWidth="2">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
              </svg>
            </button>
          </div>
        </div>
      ) : (
        <div className="header-row">
          <div></div>
          <div className="header-icons">
            <button className="bookmark-btn" onClick={() => setShowSaved(true)}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="2">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
              </svg>
            </button>
          </div>
        </div>
      )}

      {!showSaved && (
        <div className="update-banner">
          We found {matchingJobs.length} jobs matching your profile
        </div>
      )}

      {!showSaved && followupApps.length > 0 && (
        <div className="followup-section">
          {followupApps.map((app) => (
            <OutcomePrompt
              key={app._id}
              application={app}
              onRecord={async (appId, outcome) => {
                await recordOutcome({ applicationId: appId, outcome });
              }}
            />
          ))}
        </div>
      )}

      {showSaved && savedJobs.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon"></div>
          <div className="empty-title">No saved jobs yet</div>
          <div className="empty-text">Tap the bookmark icon on jobs to save them for later</div>
          <button className="btn btn-primary" onClick={() => setShowSaved(false)}>
            Browse Jobs
          </button>
        </div>
      ) : (
        <div className="job-list">
          {displayJobs.map((job) => (
            <div key={job._id} className="job-card job-card-clickable" onClick={() => setSelectedJob(job)}>
              {appliedJobIds.has(job._id) && <div className="applied-ribbon">Applied</div>}
              <div className="job-header">
                <div className="job-header-left">
                  <div className="job-title">{toTitleCase(job.title)}</div>
                  <div className="job-company">{toTitleCase(job.company)} • {job.location}</div>
                </div>
                <div className="job-logo">
                  <img
                    src={getLogoUrl(job.company)}
                    alt=""
                    className="job-logo-img"
                    onError={(e) => {
                      const firstWord = getFirstWordDomain(job.company);
                      const fullDomain = cleanCompanyDomain(job.company);
                      const fallbacks = [
                        firstWord && firstWord !== fullDomain ? `https://logo.clearbit.com/${firstWord}.com` : null,
                        firstWord ? `https://www.google.com/s2/favicons?domain=${firstWord}.com&sz=128` : null,
                      ].filter(Boolean);
                      const tried = e.target.dataset.tried ? parseInt(e.target.dataset.tried) : 0;
                      if (tried < fallbacks.length) {
                        e.target.dataset.tried = tried + 1;
                        e.target.src = fallbacks[tried];
                      } else {
                        e.target.style.display = 'none';
                        e.target.nextSibling.style.display = 'flex';
                      }
                    }}
                  />
                  <div className="job-logo-fallback" style={{ display: 'none' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
                      <path d="M3 21h18M5 21V7l8-4v18M19 21V11l-6-3M9 9v.01M9 12v.01M9 15v.01M9 18v.01"/>
                    </svg>
                  </div>
                </div>
                <button className="save-btn" onClick={(e) => { e.stopPropagation(); toggleSaveJob(job); }}>
                  {bookmarkedIds.has(job._id) ? (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#3B82F6" stroke="#3B82F6" strokeWidth="2">
                      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
                    </svg>
                  ) : (
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#94A3B8" strokeWidth="2">
                      <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
                    </svg>
                  )}
                </button>
              </div>
              <div className="job-meta">
                <span className="job-type">
                  {(job.jobType || '').split(/[-_]/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('-')}
                </span>
                <span className="job-salary">{job.salaryRange}</span>
              </div>
              <p className="job-description">{job.brief || job.description?.slice(0, 150)}</p>
              {job.applicants > 0 && (
                <div className="job-applicants-row">
                  <span className="applicants-badge">{job.applicants} applicants</span>
                </div>
              )}
              {job.skills && job.skills.length > 0 && (
                <div className="job-skills-preview skills-pyramid">
                  {job.skills.map((skill, i) => (
                    <span key={i} className="skill-chip">{skill}</span>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      <JobDetailModal
        job={selectedJob}
        isOpen={selectedJob !== null}
        onClose={() => setSelectedJob(null)}
        isBookmarked={selectedJob ? bookmarkedIds.has(selectedJob._id) : false}
        onBookmarkToggle={toggleSaveJob}
      />
    </div>
  );
}

export default HomeScreen;
