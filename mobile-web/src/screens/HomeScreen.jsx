import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI, jobAPI, applicationAPI, outcomeAPI } from '../services/api';
import OutcomePrompt from '../components/OutcomePrompt';
import JobDetailModal from '../components/JobDetailModal';

function HomeScreen() {
  const navigate = useNavigate();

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

  // Helper: proper title case with acronym preservation
  const toTitleCase = (str) => {
    if (!str) return '';
    const smallWords = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to']);
    return str.split(' ').map((word, i) => {
      if (word === word.toUpperCase() && word.length > 1) return word; // preserve acronyms
      if (i === 0 || !smallWords.has(word.toLowerCase())) {
        return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
      }
      return word.toLowerCase();
    }).join(' ');
  };
  const [user, setUser] = useState(null);
  const [matchingJobs, setMatchingJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savedJobs, setSavedJobs] = useState([]);
  const [bookmarkedIds, setBookmarkedIds] = useState(new Set());
  const [showSaved, setShowSaved] = useState(false);
  const [followupApps, setFollowupApps] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);
  const [appliedJobIds, setAppliedJobIds] = useState(new Set());

  const toggleSaveJob = async (job) => {
    const isBookmarked = bookmarkedIds.has(job.id);

    try {
      if (isBookmarked) {
        await jobAPI.unbookmark(job.id);
        setBookmarkedIds(prev => {
          const next = new Set(prev);
          next.delete(job.id);
          return next;
        });
        setSavedJobs(prev => prev.filter(j => j.id !== job.id));
      } else {
        await jobAPI.bookmark(job.id);
        setBookmarkedIds(prev => new Set([...prev, job.id]));
        setSavedJobs(prev => [...prev, job]);
      }
    } catch (err) {
      console.error('Failed to toggle bookmark:', err);
      if (err.response?.status === 401) {
        alert('Please log in to save jobs');
      }
    }
  };

  const isJobSaved = (jobId) => bookmarkedIds.has(jobId);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const userData = await authAPI.getCurrentUser();
      setUser(userData);

      // Load all jobs and sort by match percentage for "For You" recommendations
      const allJobs = await jobAPI.search({ limit: 50 });
      const sortedJobs = [...allJobs]
        .filter(job => (job.match_score || 0) >= 60 && job.company && job.company !== 'Unknown Company')
        .sort((a, b) => (b.match_score || 0) - (a.match_score || 0));
      setMatchingJobs(sortedJobs.slice(0, 10));

      // Load bookmarked jobs from API
      try {
        const bookmarked = await jobAPI.getBookmarked();
        setSavedJobs(bookmarked);
        setBookmarkedIds(new Set(bookmarked.map(j => j.id)));
      } catch (bookmarkErr) {
        console.error('Failed to load bookmarks:', bookmarkErr);
      }

      // Load applied job IDs
      try {
        const apps = await applicationAPI.list();
        setAppliedJobIds(new Set(apps.filter(a => a.status !== 'saved').map(a => a.job_id)));
      } catch (appErr) {
        console.error('Failed to load applications:', appErr);
      }

      // Load applications needing follow-up
      try {
        const followups = await applicationAPI.needsFollowup();
        setFollowupApps(followups);
      } catch (followupErr) {
        console.error('Failed to load follow-ups:', followupErr);
      }
    } catch (err) {
      console.error('Failed to load data:', err);
      if (err.response?.status === 401) {
        navigate('/login');
      }
      setMatchingJobs([]);
    } finally {
      setLoading(false);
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

  const handleToggleSaved = () => {
    setShowSaved(!showSaved);
  };

  return (
    <div className="screen">
      {showSaved ? (
        <div className="header-row">
          <h1 className="page-header">Saved Jobs</h1>
          <div className="header-icons">
            <button className="bookmark-btn" onClick={handleToggleSaved}>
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
            <button className="bookmark-btn" onClick={handleToggleSaved}>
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

      {/* Outcome follow-up prompts */}
      {!showSaved && followupApps.length > 0 && (
        <div className="followup-section">
          {followupApps.map((app) => (
            <OutcomePrompt
              key={app.id}
              application={app}
              onRecord={async (appId, outcome) => {
                await outcomeAPI.record(appId, outcome);
                setFollowupApps(prev => prev.filter(a => a.id !== appId));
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
            <div key={job.id} className="job-card job-card-clickable" onClick={() => setSelectedJob(job)}>
              {appliedJobIds.has(job.id) && <div className="applied-ribbon">Applied</div>}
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
                      } else if (!e.target.dataset.ddgTried) {
                        e.target.dataset.ddgTried = '1';
                        const target = e.target;
                        const sibling = e.target.nextSibling;
                        jobAPI.getCompanyLogo(job.company).then(result => {
                          if (result.logo_url) {
                            target.src = result.logo_url;
                          } else {
                            target.style.display = 'none';
                            if (sibling) sibling.style.display = 'flex';
                          }
                        }).catch(() => {
                          target.style.display = 'none';
                          if (sibling) sibling.style.display = 'flex';
                        });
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
                  {isJobSaved(job.id) ? (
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
                  {(job.job_type || '').split(/[-_]/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('-')}
                </span>
                <span className="job-salary">{job.salary_range}</span>
                {(() => {
                  const matchScore = job.match_score ?? 0;
                  return (
                    <span className="match-badge" style={{
                      background: matchScore >= 70 ? 'rgba(16, 185, 129, 0.1)' : matchScore >= 40 ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)',
                      color: matchScore >= 70 ? '#059669' : matchScore >= 40 ? '#D97706' : '#DC2626'
                    }}>
                      {Math.round(matchScore)}% Match
                    </span>
                  );
                })()}
              </div>
              <p className="job-description">{job.brief || job.description?.slice(0, 150)}</p>
              {job.applicants > 0 && (
                <div className="job-applicants-row">
                  <span className="applicants-badge">
                    {job.applicants} applicants
                  </span>
                </div>
              )}
              {job.skills && job.skills.length > 0 && (() => {
                const matchingSkillsList = job.matching_skills || [];
                const sortedSkills = [...job.skills].sort((a, b) => {
                  const aMatch = matchingSkillsList.includes(a) ? 0 : 1;
                  const bMatch = matchingSkillsList.includes(b) ? 0 : 1;
                  return aMatch - bMatch;
                });
                return (
                  <div className="job-skills-preview skills-pyramid">
                    {sortedSkills.map((skill, i) => (
                      <span key={i} className={`skill-chip ${matchingSkillsList.includes(skill) ? 'skill-match' : ''}`}>{skill}</span>
                    ))}
                  </div>
                );
              })()}
            </div>
          ))}
        </div>
      )}

      {/* Job Detail Modal */}
      <JobDetailModal
        job={selectedJob}
        isOpen={selectedJob !== null}
        onClose={() => setSelectedJob(null)}
        isBookmarked={selectedJob ? bookmarkedIds.has(selectedJob.id) : false}
        onBookmarkToggle={toggleSaveJob}
      />
    </div>
  );
}

export default HomeScreen;
