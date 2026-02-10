import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { jobAPI } from '../services/api';
import JobDetailModal from '../components/JobDetailModal';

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
    applicants: '',
  });

  // Jobs and bookmarks state
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [bookmarkedIds, setBookmarkedIds] = useState(new Set());
  const [selectedJob, setSelectedJob] = useState(null);

  // Sample jobs as fallback
  const sampleJobs = [
    { id: 'sample-1', title: 'Software Engineer', company: 'TechCorp', location: 'Singapore', type: 'Full-time', salary: '$4,000-6,000/mo', experience: '0-2 years', duration: null, match: 95, applicants: 287,
      brief: 'Build scalable web applications using modern technologies.',
      description: 'We are looking for a passionate Software Engineer to join our growing engineering team. You will be responsible for designing, developing, and maintaining web applications that serve millions of users. You\'ll work closely with product managers, designers, and other engineers to deliver high-quality features. Our tech stack includes React, Node.js, PostgreSQL, and AWS. We value clean code, thorough testing, and continuous learning.',
      requirements: 'Bachelor\'s degree in Computer Science or equivalent experience. Proficiency in JavaScript/TypeScript and at least one backend language. Experience with React or similar frontend frameworks. Familiarity with SQL databases and RESTful APIs. Strong problem-solving skills and attention to detail.',
      skills: ['JavaScript', 'React', 'Node.js', 'PostgreSQL', 'AWS'], matchingSkills: ['JavaScript', 'React', 'Node.js'] },
    { id: 'sample-2', title: 'Marketing Intern', company: 'StartupHub', location: 'Singapore', type: 'Internship', salary: '$1,000-1,500/mo', experience: 'No experience', duration: 3, match: 88, applicants: 134,
      brief: 'Learn digital marketing in a fast-paced startup environment.',
      description: 'Join our dynamic marketing team for a 3-month internship where you\'ll gain hands-on experience in digital marketing. You\'ll assist with social media campaigns, content creation, email marketing, and analytics reporting. This is an excellent opportunity to learn from experienced marketers and build your portfolio. We offer mentorship, flexible hours, and the potential for a full-time role upon completion.',
      requirements: 'Currently pursuing or recently completed a degree in Marketing, Communications, or related field. Strong written and verbal communication skills. Basic understanding of social media platforms. Eagerness to learn and take initiative. Portfolio of any personal projects is a plus.',
      skills: ['Social Media', 'Content Writing', 'Analytics'], matchingSkills: ['Social Media', 'Analytics'] },
    { id: 'sample-3', title: 'Data Analyst', company: 'FinanceCo', location: 'Singapore', type: 'Full-time', salary: '$3,500-5,000/mo', experience: '1-3 years', duration: null, match: 92, applicants: 198,
      brief: 'Analyze data to drive business decisions.',
      description: 'As a Data Analyst at FinanceCo, you will transform raw data into actionable insights that drive strategic business decisions. You\'ll work with cross-functional teams to understand their data needs, build dashboards and reports, and identify trends and opportunities. Our data infrastructure includes SQL databases, Python for analysis, and Tableau for visualization. You\'ll have the opportunity to work on high-impact projects in the fintech space.',
      requirements: 'Bachelor\'s degree in Statistics, Mathematics, Economics, or related field. 1-3 years of experience in data analysis. Proficiency in SQL and Excel. Experience with Python or R for data analysis. Knowledge of visualization tools like Tableau or Power BI. Strong analytical and communication skills.',
      skills: ['SQL', 'Python', 'Excel', 'Tableau', 'Statistics'], matchingSkills: ['SQL', 'Python', 'Excel'] },
    { id: 'sample-4', title: 'UX Designer', company: 'DesignStudio', location: 'Remote', type: 'Full-time', salary: '$4,500-6,500/mo', experience: '2-4 years', duration: null, match: 78, applicants: 156,
      brief: 'Create beautiful, user-centered designs.',
      description: 'We\'re seeking a talented UX Designer to create intuitive and visually stunning digital experiences. You\'ll lead the design process from user research and wireframing to high-fidelity prototypes and design systems. You\'ll collaborate closely with product managers and developers to ensure designs are implemented correctly. This is a fully remote position with flexible hours and a collaborative, design-first culture.',
      requirements: 'Portfolio demonstrating strong UX/UI design skills. 2-4 years of experience in product design. Proficiency in Figma or similar design tools. Experience conducting user research and usability testing. Understanding of design systems and accessibility standards. Excellent communication and presentation skills.',
      skills: ['Figma', 'User Research', 'Prototyping', 'UI Design'], matchingSkills: ['User Research', 'Figma'] },
    { id: 'sample-5', title: 'Business Analyst', company: 'ConsultingPro', location: 'Singapore', type: 'Full-time', salary: '$4,000-5,500/mo', experience: '1-3 years', duration: null, match: 85, applicants: 156,
      brief: 'Bridge business needs with technical solutions.',
      description: 'ConsultingPro is seeking a Business Analyst to join our growing team. You\'ll work with clients to understand their business processes, identify improvement opportunities, and translate requirements into technical specifications. You\'ll collaborate with developers, project managers, and stakeholders to deliver successful projects. This role offers exposure to diverse industries and the opportunity to make a real impact on business operations.',
      requirements: 'Bachelor\'s degree in Business, IT, or related field. 1-3 years of experience in business analysis or consulting. Strong analytical and problem-solving skills. Proficiency in Excel and data visualization. Experience with Agile methodologies preferred. Excellent written and verbal communication.',
      skills: ['Business Analysis', 'SQL', 'Excel', 'Agile', 'Requirements Gathering'], matchingSkills: ['SQL', 'Excel', 'Agile'] },
    { id: 'sample-6', title: 'Junior Developer', company: 'WebAgency', location: 'Singapore', type: 'Full-time', salary: '$3,000-4,500/mo', experience: '0-1 years', duration: null, match: 90, applicants: 245,
      brief: 'Great opportunity for fresh graduates.',
      description: 'WebAgency is looking for a Junior Developer to join our creative team. You\'ll work on exciting client projects, building responsive websites and web applications. We provide extensive mentorship and training to help you grow your skills. You\'ll be exposed to various industries and technologies while working alongside experienced developers. This is an ideal first job for recent graduates looking to kickstart their tech career.',
      requirements: 'Degree or diploma in Computer Science, IT, or related field. Basic knowledge of HTML, CSS, and JavaScript. Familiarity with version control (Git). Eagerness to learn and grow. Good problem-solving abilities. Personal projects or portfolio demonstrating coding skills.',
      skills: ['HTML', 'CSS', 'JavaScript', 'React', 'Git'], matchingSkills: ['JavaScript', 'React', 'Git'] },
    { id: 'sample-7', title: 'Content Writer', company: 'MediaCo', location: 'Remote', type: 'Contract', salary: '$2,500-4,000/mo', experience: '1-2 years', duration: 6, match: 72, applicants: 89,
      brief: 'Create engaging content for various platforms.',
      description: 'MediaCo is seeking a talented Content Writer for a 6-month contract with potential extension. You\'ll create compelling content across multiple platforms including blogs, social media, email newsletters, and marketing collateral. We work with clients across various industries, so you\'ll have the opportunity to write about diverse topics. This is a fully remote position with flexible deadlines and creative freedom.',
      requirements: 'Bachelor\'s degree in English, Journalism, Communications, or related field. 1-2 years of professional writing experience. Excellent grammar and attention to detail. Understanding of SEO best practices. Ability to adapt writing style for different audiences. Portfolio of published work required.',
      skills: ['Writing', 'SEO', 'Research', 'Editing'], matchingSkills: ['Writing', 'Research'] },
    { id: 'sample-8', title: 'Product Manager', company: 'InnovateTech', location: 'Singapore', type: 'Full-time', salary: '$5,000-7,000/mo', experience: '2-4 years', duration: null, match: 82, applicants: 178,
      brief: 'Lead product development from ideation to launch.',
      description: 'InnovateTech is seeking a Product Manager to lead our product initiatives. You\'ll define product strategy, gather user requirements, prioritize features, and work with engineering and design teams to deliver exceptional products. We offer ownership of key product areas, fast-paced environment, and direct impact on company direction. Join us in building products that users love.',
      requirements: 'Bachelor\'s degree in Business, Engineering, or related field. 2-4 years of product management experience. Experience with Agile methodologies. Strong analytical and communication skills. Understanding of user research and data-driven decision making.',
      skills: ['Agile', 'Jira', 'User Research', 'Roadmapping', 'Analytics'], matchingSkills: ['Agile', 'Analytics'] },
  ];

  useEffect(() => {
    loadJobsAndBookmarks();
  }, []);

  const loadJobsAndBookmarks = async () => {
    setLoading(true);
    try {
      // Load jobs from API
      const jobsData = await jobAPI.search({ limit: 50 });
      setJobs(jobsData.length > 0 ? jobsData : sampleJobs);

      // Load bookmarked jobs from API and localStorage
      try {
        const bookmarked = await jobAPI.getBookmarked();
        const storedSampleJobs = JSON.parse(localStorage.getItem('savedSampleJobs') || '[]');
        const allBookmarkedIds = [...bookmarked.map(j => j.id), ...storedSampleJobs.map(j => j.id)];
        setBookmarkedIds(new Set(allBookmarkedIds));
      } catch (err) {
        // Not logged in or error - still load sample bookmarks from localStorage
        const storedSampleJobs = JSON.parse(localStorage.getItem('savedSampleJobs') || '[]');
        setBookmarkedIds(new Set(storedSampleJobs.map(j => j.id)));
      }
    } catch (err) {
      console.error('Failed to load jobs:', err);
      setJobs(sampleJobs);
    } finally {
      setLoading(false);
    }
  };

  const toggleBookmark = async (job) => {
    const isBookmarked = bookmarkedIds.has(job.id);
    const isSampleJob = typeof job.id === 'number' || (typeof job.id === 'string' && job.id.startsWith('sample-'));

    try {
      if (isBookmarked) {
        // Try API first for real jobs
        if (!isSampleJob) {
          try {
            await jobAPI.unbookmark(job.id);
          } catch (apiErr) {
            // Fall through to local handling
          }
        }
        // Update local state
        setBookmarkedIds(prev => {
          const next = new Set(prev);
          next.delete(job.id);
          return next;
        });
        // Update localStorage for sample jobs
        if (isSampleJob) {
          const stored = JSON.parse(localStorage.getItem('savedSampleJobs') || '[]');
          localStorage.setItem('savedSampleJobs', JSON.stringify(stored.filter(j => j.id !== job.id)));
        }
      } else {
        // Try API first for real jobs
        if (!isSampleJob) {
          try {
            await jobAPI.bookmark(job.id);
          } catch (apiErr) {
            // Fall through to local handling
          }
        }
        // Update local state
        setBookmarkedIds(prev => new Set([...prev, job.id]));
        // Save to localStorage for sample jobs
        if (isSampleJob) {
          const stored = JSON.parse(localStorage.getItem('savedSampleJobs') || '[]');
          stored.push(job);
          localStorage.setItem('savedSampleJobs', JSON.stringify(stored));
        }
      }
    } catch (err) {
      console.error('Failed to toggle bookmark:', err);
      if (err.response?.status === 401) {
        alert('Please log in to save jobs');
      }
    }
  };

  // Apply filters
  const filteredJobs = jobs.filter(job => {
    const title = job.title || '';
    const company = job.company || '';
    const loc = job.location || '';
    const type = job.type || job.job_type || '';

    const matchesSearch = !searchQuery ||
      title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      company.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType = !filters.jobType || type === filters.jobType || type.toLowerCase().replace('-', '') === filters.jobType.toLowerCase().replace('-', '');
    const matchesLocation = !filters.location || loc.toLowerCase().includes(filters.location.toLowerCase());
    const matchesRemote = !filters.remote || loc.toLowerCase() === 'remote';

    // Duration filter only applies to Part-time, Internship, Contract
    const matchesDuration = !filters.duration || !job.duration ||
      (filters.duration === '3' && job.duration <= 3) ||
      (filters.duration === '6' && job.duration <= 6) ||
      (filters.duration === '12' && job.duration <= 12);

    // Applicants filter (competition level)
    const matchesApplicants = !filters.applicants || !job.applicants ||
      (filters.applicants === 'low' && job.applicants <= 50) ||
      (filters.applicants === 'medium' && job.applicants > 50 && job.applicants <= 150) ||
      (filters.applicants === 'high' && job.applicants > 150);

    return matchesSearch && matchesType && matchesLocation && matchesRemote && matchesDuration && matchesApplicants;
  });

  const clearFilters = () => {
    setFilters({
      jobType: '',
      salary: '',
      experience: '',
      location: '',
      remote: false,
      duration: '',
      applicants: '',
    });
  };

  // Check if duration filter should be shown
  const showDurationFilter = ['Part-time', 'Internship', 'Contract'].includes(filters.jobType);

  const activeFilterCount = Object.values(filters).filter(v => v && v !== false).length;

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
            <label className="filter-label">Competition</label>
            <select
              className="filter-select"
              value={filters.applicants}
              onChange={(e) => setFilters({ ...filters, applicants: e.target.value })}
            >
              <option value="">Any Competition</option>
              <option value="low">Low (&lt;50 applicants)</option>
              <option value="medium">Medium (50-150 applicants)</option>
              <option value="high">High (&gt;150 applicants)</option>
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
          <div key={job.id} className="job-card job-card-clickable" onClick={() => setSelectedJob(job)}>
            <div className="job-header">
              <div className="job-header-left">
                <div className="job-title">{job.title}</div>
                <div className="job-company">{job.company} • {job.location}</div>
              </div>
              <div className="job-logo">
                <img
                  src={`https://logo.clearbit.com/${job.company?.toLowerCase().replace(/\s+/g, '')}.com`}
                  alt=""
                  className="job-logo-img"
                  onError={(e) => {
                    e.target.style.display = 'none';
                    e.target.nextSibling.style.display = 'flex';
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
                {(job.type || job.job_type || '').split(/[-_]/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('-')}
              </span>
              <span className="job-salary">{job.salary || job.salary_range}</span>
              {(() => {
                const matchScore = job.match ?? job.match_score ?? 0;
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
            <p className="job-description">{(job.brief || job.description)?.slice(0, 100)}{(job.brief || job.description)?.length > 100 ? '...' : ''}</p>
            {job.applicants > 0 && (
              <div className="job-applicants-row">
                <span className="applicants-badge">{job.applicants} applicants</span>
              </div>
            )}
            {job.skills && job.skills.length > 0 && (() => {
              // Handle both camelCase (sample jobs) and snake_case (API jobs)
              const matchingSkillsList = job.matchingSkills || job.matching_skills || [];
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
