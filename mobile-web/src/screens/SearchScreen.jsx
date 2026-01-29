import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

function SearchScreen() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [showFilters, setShowFilters] = useState(false);
  const [filters, setFilters] = useState({
    jobType: '',
    salary: '',
    experience: '',
    location: '',
    remote: false,
    duration: '',
  });

  // Sample jobs for demo
  const allJobs = [
    { id: 1, title: 'Software Engineer', company: 'TechCorp', location: 'Singapore', type: 'Full-time', salary: '$4,000-6,000/mo', experience: '0-2 years', duration: null, description: 'Build scalable web applications using modern technologies.' },
    { id: 2, title: 'Marketing Intern', company: 'StartupHub', location: 'Singapore', type: 'Internship', salary: '$1,000-1,500/mo', experience: 'No experience', duration: 3, description: 'Learn digital marketing in a fast-paced startup environment.' },
    { id: 3, title: 'Data Analyst', company: 'FinanceCo', location: 'Singapore', type: 'Full-time', salary: '$3,500-5,000/mo', experience: '1-3 years', duration: null, description: 'Analyze data to drive business decisions.' },
    { id: 4, title: 'UX Designer', company: 'DesignStudio', location: 'Remote', type: 'Full-time', salary: '$4,500-6,500/mo', experience: '2-4 years', duration: null, description: 'Create beautiful, user-centered designs.' },
    { id: 5, title: 'Part-time Barista', company: 'CoffeeHouse', location: 'Singapore', type: 'Part-time', salary: '$8-12/hr', experience: 'No experience', duration: 6, description: 'Join our friendly team, flexible hours.' },
    { id: 6, title: 'Junior Developer', company: 'WebAgency', location: 'Singapore', type: 'Full-time', salary: '$3,000-4,500/mo', experience: '0-1 years', duration: null, description: 'Great opportunity for fresh graduates.' },
    { id: 7, title: 'Content Writer', company: 'MediaCo', location: 'Remote', type: 'Contract', salary: '$2,500-4,000/mo', experience: '1-2 years', duration: 6, description: 'Create engaging content for various platforms.' },
    { id: 8, title: 'Sales Executive', company: 'SalesForce', location: 'Singapore', type: 'Full-time', salary: '$3,500-5,500/mo', experience: '1-3 years', duration: null, description: 'Drive revenue growth through B2B sales.' },
    { id: 9, title: 'Research Intern', company: 'TechLab', location: 'Singapore', type: 'Internship', salary: '$1,200-1,800/mo', experience: 'No experience', duration: 6, description: 'Conduct research in cutting-edge technology.' },
    { id: 10, title: 'Project Coordinator', company: 'ConsultFirm', location: 'Singapore', type: 'Contract', salary: '$3,000-4,000/mo', experience: '1-2 years', duration: 12, description: 'Coordinate projects for major clients.' },
  ];

  const filteredJobs = allJobs.filter(job => {
    const matchesSearch = !searchQuery ||
      job.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      job.company.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType = !filters.jobType || job.type === filters.jobType;
    const matchesLocation = !filters.location || job.location.toLowerCase().includes(filters.location.toLowerCase());
    const matchesRemote = !filters.remote || job.location === 'Remote';

    // Duration filter only applies to Part-time, Internship, Contract
    const matchesDuration = !filters.duration || !job.duration ||
      (filters.duration === '3' && job.duration <= 3) ||
      (filters.duration === '6' && job.duration <= 6) ||
      (filters.duration === '12' && job.duration <= 12);

    return matchesSearch && matchesType && matchesLocation && matchesRemote && matchesDuration;
  });

  const clearFilters = () => {
    setFilters({
      jobType: '',
      salary: '',
      experience: '',
      location: '',
      remote: false,
      duration: '',
    });
  };

  // Check if duration filter should be shown
  const showDurationFilter = ['Part-time', 'Internship', 'Contract'].includes(filters.jobType);

  const activeFilterCount = Object.values(filters).filter(v => v && v !== false).length;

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
            <select
              className="filter-select"
              value={filters.jobType}
              onChange={(e) => setFilters({ ...filters, jobType: e.target.value, duration: '' })}
            >
              <option value="">All Types</option>
              <option value="Full-time">Full-time</option>
              <option value="Part-time">Part-time</option>
              <option value="Internship">Internship</option>
              <option value="Contract">Contract</option>
            </select>
          </div>

          {showDurationFilter && (
            <div className="filter-group">
              <label className="filter-label">Duration</label>
              <select
                className="filter-select"
                value={filters.duration}
                onChange={(e) => setFilters({ ...filters, duration: e.target.value })}
              >
                <option value="">Any Duration</option>
                <option value="3">Up to 3 months</option>
                <option value="6">Up to 6 months</option>
                <option value="12">Up to 12 months</option>
              </select>
            </div>
          )}

          <div className="filter-group">
            <label className="filter-label">Salary Range</label>
            <select
              className="filter-select"
              value={filters.salary}
              onChange={(e) => setFilters({ ...filters, salary: e.target.value })}
            >
              <option value="">Any Salary</option>
              <option value="0-2000">$0 - $2,000/mo</option>
              <option value="2000-4000">$2,000 - $4,000/mo</option>
              <option value="4000-6000">$4,000 - $6,000/mo</option>
              <option value="6000+">$6,000+/mo</option>
            </select>
          </div>

          <div className="filter-group">
            <label className="filter-label">Experience Level</label>
            <select
              className="filter-select"
              value={filters.experience}
              onChange={(e) => setFilters({ ...filters, experience: e.target.value })}
            >
              <option value="">Any Experience</option>
              <option value="none">No experience required</option>
              <option value="0-1">0-1 years</option>
              <option value="1-3">1-3 years</option>
              <option value="3-5">3-5 years</option>
              <option value="5+">5+ years</option>
            </select>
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
      <div className="results-count">
        {filteredJobs.length} {filteredJobs.length === 1 ? 'job' : 'jobs'} found
      </div>

      {/* Job List */}
      <div className="job-list">
        {filteredJobs.map((job) => (
          <div key={job.id} className="job-card">
            <div className="job-title">{job.title}</div>
            <div className="job-company">{job.company} • {job.location}</div>
            <div className="job-meta">
              <span className="job-type">{job.type}</span>
              <span className="job-salary">{job.salary}</span>
            </div>
            <div className="job-experience">{job.experience}</div>
            <p className="job-description">{job.description}</p>
            <div className="job-actions">
              <button
                className="btn btn-primary btn-sm"
                onClick={() => navigate('/profile')}
              >
                Apply Now
              </button>
              <button className="btn btn-outline btn-sm">
                Save
              </button>
            </div>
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
    </div>
  );
}

export default SearchScreen;
