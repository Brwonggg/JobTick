import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { jobAPI, applicationAPI } from '../services/api';
import JobDetailModal from '../components/JobDetailModal';

function SearchScreen() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    jobType: [],
    salary: [],
    experience: [],
    location: '',
    remote: false,
    duration: [],
    applicants: [],
  });

  // Jobs and bookmarks state
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookmarkedIds, setBookmarkedIds] = useState(new Set());
  const [selectedJob, setSelectedJob] = useState(null);
  const [appliedJobIds, setAppliedJobIds] = useState(new Set());
  const [nextSync, setNextSync] = useState(() => {
    const saved = localStorage.getItem('nextSync');
    return saved ? new Date(saved) : null;
  });
  const [refreshCountdown, setRefreshCountdown] = useState('');

  // Live countdown that ticks every 30s based on server-side next sync time
  useEffect(() => {
    if (!nextSync) return;
    const update = () => {
      const diff = nextSync - new Date();
      if (diff <= 0) {
        setRefreshCountdown('refreshing...');
        localStorage.removeItem('nextSync');
        loadJobsAndBookmarks();
      } else {
        const mins = Math.ceil(diff / 60000);
        setRefreshCountdown(mins >= 60 ? `${Math.floor(mins / 60)}h ${mins % 60}m` : `${mins}m`);
      }
    };
    update();
    const id = setInterval(update, 30000);
    return () => clearInterval(id);
  }, [nextSync]);

  // Helper: clean company name into a domain-like string for logo APIs
  const cleanCompanyDomain = (company) => {
    if (!company) return '';
    let name = company.toLowerCase();
    // Strip common business suffixes (handle comma before suffix)
    const suffixes = ['pte ltd', 'pte. ltd.', 'pvt ltd', 'pvt. ltd.', 'inc.', 'inc', 'llc', 'ltd.', 'ltd', 'corp.', 'corp', 'co.', 'group', 'holdings', 'international', 'technologies', 'technology', 'solutions', 'services', 'consulting'];
    for (const suffix of suffixes) {
      name = name.replace(new RegExp(`[,\\s]+${suffix.replace(/\./g, '\\.')}\\s*$`, 'i'), '');
    }
    // Strip "& Region" patterns (e.g., "& Australia")
    name = name.replace(/\s*&\s*\w+/g, '');
    // Strip standalone region/country qualifiers at the end
    const regions = ['singapore', 'australia', 'asia', 'asia pacific', 'japan', 'china', 'india', 'europe', 'global', 'worldwide'];
    for (const region of regions) {
      name = name.replace(new RegExp(`[,\\s]+${region}\\s*$`, 'i'), '');
    }
    // Keep only alphanumeric
    return name.trim().replace(/[^a-z0-9]/g, '');
  };

  // First word of company name as fallback domain (e.g., "Infosys" from "Infosys Singapore & Australia")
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

  useEffect(() => {
    loadJobsAndBookmarks();
  }, []);

  const loadJobsAndBookmarks = async () => {
    setLoading(true);
    try {
      // Load jobs from API
      const jobsData = await jobAPI.search({ limit: 50 });
      setJobs(jobsData);

      // Load applied job IDs
      try {
        const apps = await applicationAPI.list();
        setAppliedJobIds(new Set(apps.filter(a => a.status !== 'saved').map(a => a.job_id)));
      } catch (appErr) {
        console.error('Failed to load applications:', appErr);
      }

      // Load bookmarked jobs from API
      try {
        const bookmarked = await jobAPI.getBookmarked();
        setBookmarkedIds(new Set(bookmarked.map(j => j.id)));
      } catch (err) {
        console.error('Failed to load bookmarks:', err);
      }

      // Load sync status — only update if server time is earlier (don't restart timer)
      try {
        const syncData = await jobAPI.syncStatus();
        if (syncData.next_sync) {
          const serverTime = new Date(syncData.next_sync);
          const current = localStorage.getItem('nextSync');
          if (!current || serverTime < new Date(current)) {
            setNextSync(serverTime);
            localStorage.setItem('nextSync', serverTime.toISOString());
          }
        }
      } catch (err) {
        console.error('Failed to load sync status:', err);
      }
    } catch (err) {
      console.error('Failed to load jobs:', err);
      setJobs([]);
    } finally {
      setLoading(false);
    }
  };

  const toggleBookmark = async (job) => {
    const isBookmarked = bookmarkedIds.has(job.id);

    try {
      if (isBookmarked) {
        await jobAPI.unbookmark(job.id);
        setBookmarkedIds(prev => {
          const next = new Set(prev);
          next.delete(job.id);
          return next;
        });
      } else {
        await jobAPI.bookmark(job.id);
        setBookmarkedIds(prev => new Set([...prev, job.id]));
      }
    } catch (err) {
      console.error('Failed to toggle bookmark:', err);
      if (err.response?.status === 401) {
        alert('Please log in to save jobs');
      }
    }
  };

  // Toggle filter button handler
  const toggleFilter = (category, value) => {
    setFilters(prev => {
      const currentArray = prev[category];
      const isSelected = currentArray.includes(value);

      const newFilters = {
        ...prev,
        [category]: isSelected
          ? currentArray.filter(v => v !== value)
          : [...currentArray, value]
      };

      // Clear duration if jobType changes and duration is no longer valid
      if (category === 'jobType') {
        const newJobTypes = newFilters.jobType;
        const showDuration = newJobTypes.some(t => ['Part-time', 'Internship', 'Contract'].includes(t));
        if (!showDuration) {
          newFilters.duration = [];
        }
      }

      return newFilters;
    });
  };

  // Apply filters
  const filteredJobs = jobs.filter(job => {
    const title = job.title || '';
    const company = job.company || '';
    const loc = job.location || '';
    const type = job.job_type || '';

    const matchesSearch = !searchQuery ||
      title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      company.toLowerCase().includes(searchQuery.toLowerCase());

    // Job Type - check if any selected type matches
    const matchesType = filters.jobType.length === 0 ||
      filters.jobType.some(filterType =>
        type === filterType || type.toLowerCase().replace('-', '') === filterType.toLowerCase().replace('-', '')
      );

    const matchesLocation = !filters.location || loc.toLowerCase().includes(filters.location.toLowerCase());
    const matchesRemote = !filters.remote || loc.toLowerCase() === 'remote';

    // Duration - check if any selected duration matches
    const matchesDuration = filters.duration.length === 0 || !job.duration ||
      filters.duration.some(dur =>
        (dur === '3' && job.duration <= 3) ||
        (dur === '6' && job.duration <= 6) ||
        (dur === '12' && job.duration <= 12)
      );

    // Applicants - check if any selected competition level matches
    const matchesApplicants = filters.applicants.length === 0 || !job.applicants ||
      filters.applicants.some(comp =>
        (comp === 'low' && job.applicants <= 50) ||
        (comp === 'medium' && job.applicants > 50 && job.applicants <= 150) ||
        (comp === 'high' && job.applicants > 150)
      );

    const hasCompany = job.company && job.company !== 'Unknown Company';

    return matchesSearch && matchesType && matchesLocation && matchesRemote && matchesDuration && matchesApplicants && hasCompany;
  }).sort((a, b) => (b.match_score || 0) - (a.match_score || 0));

  const clearFilters = () => {
    setFilters({
      jobType: [],
      salary: [],
      experience: [],
      location: '',
      remote: false,
      duration: [],
      applicants: [],
    });
  };

  // Check if duration filter should be shown
  const showDurationFilter = filters.jobType.some(t => ['Part-time', 'Internship', 'Contract'].includes(t));

  const activeFilterCount =
    filters.jobType.length +
    filters.salary.length +
    filters.experience.length +
    filters.applicants.length +
    filters.duration.length +
    (filters.location ? 1 : 0) +
    (filters.remote ? 1 : 0);

  if (loading) {
    return (
      <div className="screen">
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading jobs...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      {/* Search Bar */}
      <div className="search-container">
        <div className="search-bar">
          <span className="search-icon"></span>
          <input
            type="text"
            className="search-input"
            placeholder="Job title, company, or keywords..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          {searchQuery && (
            <button className="search-clear" onClick={() => setSearchQuery('')}>x</button>
          )}
        </div>
        <button
          className={`filter-toggle ${activeFilterCount > 0 ? 'has-filters' : ''}`}
          onClick={() => setShowFilters(!showFilters)}
        >
          Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
        </button>
      </div>

      {/* Filters Panel */}
      {showFilters && (
        <div className="filters-panel">
          <div className="filters-header">
            <span style={{ fontWeight: 600 }}>Filters</span>
            {activeFilterCount > 0 && (
              <button className="clear-filters" onClick={clearFilters}>Clear all</button>
            )}
          </div>

          <div className="filter-group">
            <label className="filter-label">Job Type</label>
            <div className="filter-buttons">
              {['Full-time', 'Part-time', 'Internship', 'Contract'].map(type => (
                <button
                  key={type}
                  className={`filter-btn ${filters.jobType.includes(type) ? 'active' : ''}`}
                  onClick={() => toggleFilter('jobType', type)}
                >
                  {type}
                </button>
              ))}
            </div>
          </div>

          {showDurationFilter && (
            <div className="filter-group">
              <label className="filter-label">Duration</label>
              <div className="filter-buttons">
                {[
                  { label: 'Up to 3 mo', value: '3' },
                  { label: 'Up to 6 mo', value: '6' },
                  { label: 'Up to 12 mo', value: '12' }
                ].map(({ label, value }) => (
                  <button
                    key={value}
                    className={`filter-btn ${filters.duration.includes(value) ? 'active' : ''}`}
                    onClick={() => toggleFilter('duration', value)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="filter-group">
            <label className="filter-label">Salary Range</label>
            <div className="filter-buttons">
              {[
                { label: '$0-$2k/mo', value: '0-2000' },
                { label: '$2k-$4k/mo', value: '2000-4000' },
                { label: '$4k-$6k/mo', value: '4000-6000' },
                { label: '$6k+/mo', value: '6000+' }
              ].map(({ label, value }) => (
                <button
                  key={value}
                  className={`filter-btn ${filters.salary.includes(value) ? 'active' : ''}`}
                  onClick={() => toggleFilter('salary', value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <label className="filter-label">Experience Level</label>
            <div className="filter-buttons">
              {[
                { label: 'No exp', value: 'none' },
                { label: '0-1 yrs', value: '0-1' },
                { label: '1-3 yrs', value: '1-3' },
                { label: '3-5 yrs', value: '3-5' },
                { label: '5+ yrs', value: '5+' }
              ].map(({ label, value }) => (
                <button
                  key={value}
                  className={`filter-btn ${filters.experience.includes(value) ? 'active' : ''}`}
                  onClick={() => toggleFilter('experience', value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <label className="filter-label">Competition</label>
            <div className="filter-buttons">
              {[
                { label: 'Low (<50)', value: 'low' },
                { label: 'Medium (50-150)', value: 'medium' },
                { label: 'High (>150)', value: 'high' }
              ].map(({ label, value }) => (
                <button
                  key={value}
                  className={`filter-btn ${filters.applicants.includes(value) ? 'active' : ''}`}
                  onClick={() => toggleFilter('applicants', value)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="filter-group">
            <label className="filter-label">Location</label>
            <input
              type="text"
              className="filter-input"
              placeholder="e.g., Singapore, Remote"
              value={filters.location}
              onChange={(e) => setFilters({ ...filters, location: e.target.value })}
            />
          </div>

          <div className="filter-checkbox">
            <input
              type="checkbox"
              id="remote"
              checked={filters.remote}
              onChange={(e) => setFilters({ ...filters, remote: e.target.checked })}
            />
            <label htmlFor="remote">Remote only</label>
          </div>
        </div>
      )}

      {/* Results Count */}
      <div className="results-count" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span>{filteredJobs.length} {filteredJobs.length === 1 ? 'job' : 'jobs'} found</span>
        {refreshCountdown && (
          <span style={{ fontSize: '0.75rem', color: '#94A3B8' }}>
            Next refresh: {refreshCountdown}
          </span>
        )}
      </div>

      {/* Job List */}
      <div className="job-list">
        {filteredJobs.map((job) => (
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
              <button
                className="save-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleBookmark(job);
                }}
              >
                {bookmarkedIds.has(job.id) ? (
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
            {job.experience && <div className="job-experience">{job.experience}</div>}
            <p className="job-description">{job.brief || job.description?.slice(0, 150)}</p>
            {job.applicants > 0 && (
              <div className="job-applicants-row">
                <span className="applicants-badge">{job.applicants} applicants</span>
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

      {filteredJobs.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon"></div>
          <div className="empty-title">No jobs found</div>
          <div className="empty-text">Try adjusting your search or filters</div>
          <button className="btn btn-outline" onClick={clearFilters}>Clear Filters</button>
        </div>
      )}

      {/* Job Detail Modal */}
      <JobDetailModal
        job={selectedJob}
        isOpen={selectedJob !== null}
        onClose={() => setSelectedJob(null)}
        isBookmarked={selectedJob ? bookmarkedIds.has(selectedJob.id) : false}
        onBookmarkToggle={toggleBookmark}
      />
    </div>
  );
}

export default SearchScreen;
