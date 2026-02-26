import { useState } from 'react';
import { useQuery, useMutation, useAction } from 'convex/react';
import { api } from '../../convex/_generated/api';
import JobDetailModal from '../components/JobDetailModal';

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

function SearchScreen() {
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    jobType: [], salary: [], experience: [], location: '',
    remote: false, duration: [], applicants: [],
  });
  const [selectedJob, setSelectedJob] = useState(null);
  const [searchResultIds, setSearchResultIds] = useState(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState(null);

  // Convex reactive queries
  const defaultJobs = useQuery(api.jobs.list, { limit: 50 }) ?? [];
  const searchResults = useQuery(
    api.jobs.getByIds,
    searchResultIds ? { ids: searchResultIds } : "skip"
  ) ?? [];
  const bookmarkedJobs = useQuery(api.jobs.getBookmarked) ?? [];
  const applications = useQuery(api.applications.list) ?? [];

  const bookmarkJob = useMutation(api.jobs.bookmark);
  const unbookmarkJob = useMutation(api.jobs.unbookmark);
  const searchTheirStack = useAction(api.jobs.searchTheirStack);

  // Show search results if we have them, otherwise show default jobs
  const jobs = searchResultIds ? searchResults : defaultJobs;
  const loading = jobs === undefined;

  const handleSearch = async () => {
    if (!searchQuery.trim()) {
      setSearchResultIds(null);
      setSearchError(null);
      return;
    }
    setIsSearching(true);
    setSearchError(null);
    try {
      const ids = await searchTheirStack({
        query: searchQuery.trim(),
        location: filters.location || undefined,
      });
      setSearchResultIds(ids);
    } catch (err) {
      console.error('Search failed:', err);
      setSearchError(err.message || 'Search failed. Please try again.');
      setSearchResultIds(null);
    } finally {
      setIsSearching(false);
    }
  };

  const bookmarkedIds = new Set(bookmarkedJobs.map(j => j._id));
  const appliedJobIds = new Set(applications.filter(a => a.status !== 'saved').map(a => a.jobId));

  const toggleBookmark = async (job) => {
    try {
      if (bookmarkedIds.has(job._id)) {
        await unbookmarkJob({ jobId: job._id });
      } else {
        await bookmarkJob({ jobId: job._id });
      }
    } catch (err) {
      console.error('Failed to toggle bookmark:', err);
    }
  };

  const toggleFilter = (category, value) => {
    setFilters(prev => {
      const currentArray = prev[category];
      const isSelected = currentArray.includes(value);
      const newFilters = {
        ...prev,
        [category]: isSelected ? currentArray.filter(v => v !== value) : [...currentArray, value],
      };
      if (category === 'jobType') {
        const showDuration = newFilters.jobType.some(t => ['Part-time', 'Internship', 'Contract'].includes(t));
        if (!showDuration) newFilters.duration = [];
      }
      return newFilters;
    });
  };

  const clearFilters = () => {
    setFilters({ jobType: [], salary: [], experience: [], location: '', remote: false, duration: [], applicants: [] });
  };

  const filteredJobs = jobs.filter(job => {
    const title = job.title || '';
    const company = job.company || '';
    const loc = job.location || '';
    const type = job.jobType || '';

    const matchesSearch = !searchQuery ||
      title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      company.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType = filters.jobType.length === 0 ||
      filters.jobType.some(f => type === f || type.toLowerCase().replace('-', '') === f.toLowerCase().replace('-', ''));

    const matchesLocation = !filters.location || loc.toLowerCase().includes(filters.location.toLowerCase());
    const matchesRemote = !filters.remote || loc.toLowerCase().includes('remote');

    const matchesApplicants = filters.applicants.length === 0 || !job.applicants ||
      filters.applicants.some(comp =>
        (comp === 'low' && job.applicants <= 50) ||
        (comp === 'medium' && job.applicants > 50 && job.applicants <= 150) ||
        (comp === 'high' && job.applicants > 150)
      );

    const hasCompany = job.company && job.company !== 'Unknown Company';

    return matchesSearch && matchesType && matchesLocation && matchesRemote && matchesApplicants && hasCompany;
  });

  const showDurationFilter = filters.jobType.some(t => ['Part-time', 'Internship', 'Contract'].includes(t));
  const activeFilterCount =
    filters.jobType.length + filters.salary.length + filters.experience.length +
    filters.applicants.length + filters.duration.length +
    (filters.location ? 1 : 0) + (filters.remote ? 1 : 0);

  if (loading && !isSearching) {
    return (
      <div className="screen">
        <div className="loading"><div className="spinner"></div><p>Loading jobs...</p></div>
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
            onKeyDown={(e) => { if (e.key === 'Enter') handleSearch(); }}
          />
          {searchQuery && <button className="search-clear" onClick={() => { setSearchQuery(''); setSearchResultIds(null); setSearchError(null); }}>x</button>}
        </div>
        <button
          className="search-submit-btn"
          onClick={handleSearch}
          disabled={isSearching || !searchQuery.trim()}
          style={{
            padding: '8px 16px', borderRadius: '8px', border: 'none',
            background: '#3B82F6', color: '#fff', fontWeight: 600,
            cursor: isSearching || !searchQuery.trim() ? 'not-allowed' : 'pointer',
            opacity: isSearching || !searchQuery.trim() ? 0.5 : 1,
            minWidth: '70px',
          }}
        >
          {isSearching ? '...' : 'Search'}
        </button>
        <button
          className={`filter-toggle ${activeFilterCount > 0 ? 'has-filters' : ''}`}
          onClick={() => setShowFilters(!showFilters)}
        >
          Filters {activeFilterCount > 0 && `(${activeFilterCount})`}
        </button>
      </div>

      <div style={{ padding: '4px 16px', fontSize: '13px', color: '#94A3B8' }}>
        <a
          href="https://wellfound.com/jobs"
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#64748B', textDecoration: 'none' }}
          onMouseOver={(e) => e.target.style.color = '#3B82F6'}
          onMouseOut={(e) => e.target.style.color = '#64748B'}
        >
          Browse startup jobs on Wellfound &rarr;
        </a>
      </div>

      {searchError && (
        <div style={{ padding: '8px 16px', color: '#EF4444', fontSize: '14px' }}>
          {searchError}
        </div>
      )}

      {/* Filters Panel */}
      {showFilters && (
        <div className="filters-panel">
          <div className="filters-header">
            <span style={{ fontWeight: 600 }}>Filters</span>
            {activeFilterCount > 0 && <button className="clear-filters" onClick={clearFilters}>Clear all</button>}
          </div>

          <div className="filter-group">
            <label className="filter-label">Job Type</label>
            <div className="filter-buttons">
              {['Full-time', 'Part-time', 'Internship', 'Contract'].map(type => (
                <button key={type} className={`filter-btn ${filters.jobType.includes(type) ? 'active' : ''}`}
                  onClick={() => toggleFilter('jobType', type)}>{type}</button>
              ))}
            </div>
          </div>

          {showDurationFilter && (
            <div className="filter-group">
              <label className="filter-label">Duration</label>
              <div className="filter-buttons">
                {[{ label: 'Up to 3 mo', value: '3' }, { label: 'Up to 6 mo', value: '6' }, { label: 'Up to 12 mo', value: '12' }]
                  .map(({ label, value }) => (
                    <button key={value} className={`filter-btn ${filters.duration.includes(value) ? 'active' : ''}`}
                      onClick={() => toggleFilter('duration', value)}>{label}</button>
                  ))}
              </div>
            </div>
          )}

          <div className="filter-group">
            <label className="filter-label">Competition</label>
            <div className="filter-buttons">
              {[{ label: 'Low (<50)', value: 'low' }, { label: 'Medium (50-150)', value: 'medium' }, { label: 'High (>150)', value: 'high' }]
                .map(({ label, value }) => (
                  <button key={value} className={`filter-btn ${filters.applicants.includes(value) ? 'active' : ''}`}
                    onClick={() => toggleFilter('applicants', value)}>{label}</button>
                ))}
            </div>
          </div>

          <div className="filter-group">
            <label className="filter-label">Location</label>
            <input type="text" className="filter-input" placeholder="e.g., Singapore, Remote"
              value={filters.location} onChange={(e) => setFilters({ ...filters, location: e.target.value })} />
          </div>

          <div className="filter-checkbox">
            <input type="checkbox" id="remote" checked={filters.remote}
              onChange={(e) => setFilters({ ...filters, remote: e.target.checked })} />
            <label htmlFor="remote">Remote only</label>
          </div>
        </div>
      )}

      <div className="results-count">
        {isSearching ? (
          <span>Searching jobs...</span>
        ) : (
          <span>{filteredJobs.length} {filteredJobs.length === 1 ? 'job' : 'jobs'} found{searchResultIds ? ' (live search)' : ''}</span>
        )}
      </div>

      <div className="job-list">
        {filteredJobs.map((job) => (
          <div key={job._id} className="job-card job-card-clickable" onClick={() => setSelectedJob(job)}>
            {appliedJobIds.has(job._id) && <div className="applied-ribbon">Applied</div>}
            <div className="job-header">
              <div className="job-header-left">
                <div className="job-title">{toTitleCase(job.title)}</div>
                <div className="job-company">{toTitleCase(job.company)} • {job.location}</div>
              </div>
              <div className="job-logo">
                <img src={getLogoUrl(job.company)} alt="" className="job-logo-img"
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
              <button className="save-btn" onClick={(e) => { e.stopPropagation(); toggleBookmark(job); }}>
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

      {filteredJobs.length === 0 && (
        <div className="empty-state">
          <div className="empty-icon"></div>
          <div className="empty-title">No jobs found</div>
          <div className="empty-text">Try adjusting your search or filters</div>
          <button className="btn btn-outline" onClick={clearFilters}>Clear Filters</button>
        </div>
      )}

      <JobDetailModal
        job={selectedJob}
        isOpen={selectedJob !== null}
        onClose={() => setSelectedJob(null)}
        isBookmarked={selectedJob ? bookmarkedIds.has(selectedJob._id) : false}
        onBookmarkToggle={toggleBookmark}
      />
    </div>
  );
}

export default SearchScreen;
