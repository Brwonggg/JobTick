import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI, jobAPI, applicationAPI, outcomeAPI } from '../services/api';
import OutcomePrompt from '../components/OutcomePrompt';
import JobDetailModal from '../components/JobDetailModal';

function HomeScreen() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [matchingJobs, setMatchingJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savedJobs, setSavedJobs] = useState([]);
  const [bookmarkedIds, setBookmarkedIds] = useState(new Set());
  const [showSaved, setShowSaved] = useState(false);
  const [showApplied, setShowApplied] = useState(false);
  const [appliedJobs, setAppliedJobs] = useState([]);
  const [followupApps, setFollowupApps] = useState([]);
  const [selectedJob, setSelectedJob] = useState(null);

  const toggleSaveJob = async (job) => {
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
        setSavedJobs(prev => prev.filter(j => j.id !== job.id));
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
        setSavedJobs(prev => [...prev, job]);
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
      if (allJobs.length > 0) {
        // Filter to only jobs with 60%+ match (check both match and match_score fields)
        const sortedJobs = [...allJobs]
          .filter(job => (job.match || job.match_score || 0) >= 60)
          .sort((a, b) => (b.match || b.match_score || 0) - (a.match || a.match_score || 0));
        // If we have matching jobs, show them; otherwise fall back to sample jobs
        if (sortedJobs.length > 0) {
          setMatchingJobs(sortedJobs.slice(0, 10));
        } else {
          setMatchingJobs(getSampleJobs(userData?.user_type));
        }
      } else {
        setMatchingJobs(getSampleJobs(userData?.user_type));
      }

      // Load bookmarked jobs from API and localStorage
      try {
        const bookmarked = await jobAPI.getBookmarked();
        // Also load sample jobs from localStorage
        const storedSampleJobs = JSON.parse(localStorage.getItem('savedSampleJobs') || '[]');
        const allSavedJobs = [...bookmarked, ...storedSampleJobs];
        setSavedJobs(allSavedJobs);
        setBookmarkedIds(new Set(allSavedJobs.map(j => j.id)));
      } catch (bookmarkErr) {
        console.error('Failed to load bookmarks:', bookmarkErr);
        // Still load sample jobs from localStorage
        const storedSampleJobs = JSON.parse(localStorage.getItem('savedSampleJobs') || '[]');
        setSavedJobs(storedSampleJobs);
        setBookmarkedIds(new Set(storedSampleJobs.map(j => j.id)));
      }

      // Load applications needing follow-up
      try {
        const followups = await applicationAPI.needsFollowup();
        setFollowupApps(followups);
      } catch (followupErr) {
        console.error('Failed to load follow-ups:', followupErr);
      }

      // Load applied jobs with their job details
      try {
        const applications = await applicationAPI.list();
        const jobDetails = await Promise.all(
          applications.map(app => jobAPI.get(app.job_id).catch(() => null))
        );
        const appliedWithDetails = applications
          .map((app, i) => jobDetails[i] ? { ...jobDetails[i], appliedAt: app.created_at, appStatus: app.status } : null)
          .filter(Boolean);
        setAppliedJobs(appliedWithDetails);
      } catch (appliedErr) {
        console.error('Failed to load applied jobs:', appliedErr);
      }
    } catch (err) {
      console.error('Failed to load data:', err);
      if (err.response?.status === 401) {
        navigate('/login');
      }
      setMatchingJobs(getSampleJobs());
    } finally {
      setLoading(false);
    }
  };

  // Sample jobs based on user type
  const getSampleJobs = (userType) => {
    const jobs = {
      teenager: [
        { id: 1, title: 'Social Media Intern', company: 'CreativeAgency', location: 'Singapore', type: 'Part-time', salary: '$10-15/hr', match: 95, applicants: 45, brief: 'Help manage social media accounts for exciting brands.', description: 'CreativeAgency is looking for enthusiastic Social Media Interns to assist with content creation and community management. You\'ll help schedule posts, respond to comments, track engagement metrics, and brainstorm creative campaign ideas. Perfect for students passionate about social media and digital marketing. Flexible hours that work around your school schedule.', requirements: 'Active on Instagram, TikTok, or other social platforms. Basic understanding of content creation. Creative mindset and attention to trends. Good written communication. Available 10-15 hours per week.', skills: ['Social Media', 'Content Creation', 'Communication', 'Creativity'], matchingSkills: ['Social Media', 'Communication'] },
        { id: 2, title: 'Junior Content Writer', company: 'MediaWorks', location: 'Singapore', type: 'Part-time', salary: '$12-18/hr', match: 92, applicants: 38, brief: 'Write engaging articles and blog posts.', description: 'MediaWorks is seeking Junior Content Writers to create engaging blog posts, articles, and social media content. You\'ll research topics, write compelling copy, and learn SEO fundamentals. This is an excellent opportunity to build your portfolio while earning. We provide mentorship and feedback to help you grow as a writer.', requirements: 'Strong English writing skills. Interest in content creation and storytelling. Ability to research and synthesize information. Portfolio or writing samples preferred but not required. Available for remote work.', skills: ['Writing', 'Research', 'SEO Basics', 'English'], matchingSkills: ['Writing', 'Research'] },
        { id: 3, title: 'Tuition Assistant', company: 'BrightMinds', location: 'Singapore', type: 'Part-time', salary: '$15-20/hr', match: 88, applicants: 52, brief: 'Help younger students with homework and studies.', description: 'BrightMinds Education Centre is seeking patient and knowledgeable Tuition Assistants to help primary and secondary school students with their homework and exam preparation. You\'ll work one-on-one or in small groups, explaining concepts and building students\' confidence. Ideal for students who excel in academics and enjoy teaching. Flexible scheduling around your classes.', requirements: 'Currently enrolled in or completed A-Levels/Polytechnic/University. Strong foundation in Math and/or English. Patient and encouraging teaching style. Ability to explain concepts clearly. Available for afternoon/evening sessions.', skills: ['Teaching', 'Patience', 'Math', 'English'], matchingSkills: ['Math', 'English'] },
      ],
      student: [
        { id: 1, title: 'Marketing Intern', company: 'TechStartup', location: 'Singapore', type: 'Internship', salary: '$1,200-1,800/mo', match: 96, applicants: 124, brief: 'Great learning opportunity in digital marketing.', description: 'Join our marketing team for a comprehensive internship experience. You\'ll work on real campaigns across social media, content marketing, and email marketing. Learn to use industry tools, analyze campaign performance, and develop creative strategies. We provide mentorship from experienced marketers, exposure to startup culture, and potential for full-time conversion. Build your portfolio while gaining practical skills.', requirements: 'Currently pursuing degree in Marketing, Business, or Communications. Basic understanding of social media platforms. Creative thinking and writing skills. Familiarity with Canva or similar tools is a plus. Eagerness to learn and contribute.', skills: ['Social Media', 'Content Creation', 'Analytics', 'Canva'], matchingSkills: ['Social Media', 'Analytics'] },
        { id: 2, title: 'Software Engineering Intern', company: 'InnovateCo', location: 'Singapore', type: 'Internship', salary: '$1,500-2,500/mo', match: 94, applicants: 203, brief: 'Work on real projects with mentorship.', description: 'InnovateCo offers a hands-on software engineering internship where you\'ll contribute to production code from day one. You\'ll work alongside senior engineers on web applications, participate in code reviews, and learn best practices in software development. Our mentorship program ensures you\'ll gain valuable skills and industry experience. Previous interns have gone on to successful careers at top tech companies.', requirements: 'Pursuing degree in Computer Science or related field. Basic knowledge of Python or JavaScript. Understanding of Git version control. Ability to work independently and in teams. Personal projects or GitHub portfolio is a plus.', skills: ['Python', 'React', 'Git', 'SQL', 'REST APIs'], matchingSkills: ['Python', 'Git', 'SQL'] },
        { id: 3, title: 'Research Assistant', company: 'NUS', location: 'Singapore', type: 'Part-time', salary: '$12-18/hr', match: 91, applicants: 67, brief: 'Assist professors with ongoing research projects.', description: 'The National University of Singapore is seeking Research Assistants to support faculty research projects. You\'ll help with literature reviews, data collection and analysis, preparing presentations, and administrative tasks. This is an excellent opportunity to gain research experience, work with leading academics, and explore potential graduate studies. Flexible hours to accommodate your class schedule.', requirements: 'Currently enrolled undergraduate or recent graduate. Strong academic record (minimum CAP 3.5). Excellent attention to detail. Proficiency in Excel and basic statistics. Interest in academic research. Written communication skills.', skills: ['Data Analysis', 'Excel', 'Academic Writing'], matchingSkills: ['Data Analysis', 'Excel'] },
      ],
      graduate: [
        { id: 1, title: 'Software Engineer', company: 'TechCorp', location: 'Singapore', type: 'Full-time', salary: '$4,500-6,500/mo', match: 97, applicants: 312, brief: 'Join our engineering team building scalable solutions.', description: 'TechCorp is seeking talented Software Engineers to join our growing team. You\'ll design and build scalable applications serving millions of users, collaborate with cross-functional teams, and contribute to our engineering culture. We offer competitive compensation, stock options, learning budget, flexible work arrangements, and clear career progression. Our tech stack includes modern technologies and we encourage innovation.', requirements: 'Bachelor\'s degree in Computer Science or equivalent. Proficiency in JavaScript/TypeScript and Python. Experience with React and cloud services (AWS/GCP). Understanding of system design principles. Strong problem-solving and communication skills.', skills: ['JavaScript', 'Python', 'AWS', 'Docker', 'PostgreSQL'], matchingSkills: ['JavaScript', 'Python', 'AWS'] },
        { id: 2, title: 'Data Analyst', company: 'FinanceHub', location: 'Singapore', type: 'Full-time', salary: '$4,000-5,500/mo', match: 93, applicants: 178, brief: 'Drive business insights through data analysis.', description: 'FinanceHub is looking for a Data Analyst to transform raw data into actionable business insights. You\'ll work closely with stakeholders across departments, build dashboards and reports, identify trends, and present findings to leadership. We offer a data-driven culture, exposure to fintech innovation, professional development opportunities, and competitive benefits package.', requirements: 'Bachelor\'s degree in Statistics, Mathematics, or related field. 1+ years of experience in data analysis. Proficiency in SQL and Python. Experience with Tableau or similar tools. Strong analytical mindset and attention to detail.', skills: ['SQL', 'Python', 'Tableau', 'Excel', 'Statistics'], matchingSkills: ['SQL', 'Python', 'Excel'] },
        { id: 3, title: 'Product Manager', company: 'StartupX', location: 'Singapore', type: 'Full-time', salary: '$5,000-7,000/mo', match: 89, applicants: 245, brief: 'Lead product development from ideation to launch.', description: 'StartupX is seeking a Product Manager to lead our product initiatives. You\'ll define product strategy, gather user requirements, prioritize features, and work with engineering and design teams to deliver exceptional products. We offer ownership of key product areas, fast-paced startup environment, equity participation, and direct impact on company direction. Join us in building products that users love.', requirements: 'Bachelor\'s degree in Business, Engineering, or related field. 2+ years of product management experience. Experience with Agile methodologies. Strong analytical and communication skills. Understanding of user research and data-driven decision making.', skills: ['Agile', 'Jira', 'User Research', 'Roadmapping'], matchingSkills: ['Agile', 'User Research'] },
      ],
    };
    return jobs[userType] || jobs.student;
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

  const displayJobs = showSaved ? savedJobs : showApplied ? appliedJobs : matchingJobs;

  const handleToggleApplied = () => {
    setShowApplied(!showApplied);
    setShowSaved(false);
  };

  const handleToggleSaved = () => {
    setShowSaved(!showSaved);
    setShowApplied(false);
  };

  return (
    <div className="screen">
      {showApplied && (
        <div className="header-row">
          <h1 className="page-header">Applied Jobs</h1>
          <div className="header-icons">
            <button className="bookmark-btn" onClick={handleToggleApplied}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="#3B82F6" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 11l3 3L22 4"/>
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
              </svg>
            </button>
            <button className="bookmark-btn" onClick={handleToggleSaved}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="2">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
              </svg>
            </button>
          </div>
        </div>
      )}

      {showSaved && (
        <div className="header-row">
          <h1 className="page-header">Saved Jobs</h1>
          <div className="header-icons">
            <button className="bookmark-btn" onClick={handleToggleApplied}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 11l3 3L22 4"/>
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
              </svg>
            </button>
            <button className="bookmark-btn" onClick={handleToggleSaved}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="#3B82F6" stroke="#3B82F6" strokeWidth="2">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
              </svg>
            </button>
          </div>
        </div>
      )}

      {!showSaved && !showApplied && (
        <div className="header-row">
          <h1 className="page-header">For You</h1>
          <div className="header-icons">
            <button className="bookmark-btn" onClick={handleToggleApplied}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 11l3 3L22 4"/>
                <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
              </svg>
            </button>
            <button className="bookmark-btn" onClick={handleToggleSaved}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3B82F6" strokeWidth="2">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
              </svg>
            </button>
          </div>
        </div>
      )}

      {!showSaved && !showApplied && (
        <div className="update-banner">
          We found {matchingJobs.length} jobs matching your profile
        </div>
      )}

      {/* Outcome follow-up prompts */}
      {!showSaved && !showApplied && followupApps.length > 0 && (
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
      ) : showApplied && appliedJobs.length === 0 ? (
        <div className="empty-state">
          <div className="empty-icon"></div>
          <div className="empty-title">No applied jobs yet</div>
          <div className="empty-text">Apply to jobs and track your applications here</div>
          <button className="btn btn-primary" onClick={() => setShowApplied(false)}>
            Browse Jobs
          </button>
        </div>
      ) : (
        <>
          <div className="job-list">
            {displayJobs.map((job) => (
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
                <p className="job-description">{(job.brief || job.description)?.slice(0, 100)}{(job.brief || job.description)?.length > 100 ? '...' : ''}</p>
                {job.applicants > 0 && (
                  <div className="job-applicants-row">
                    <span className="applicants-badge">
                      {job.applicants} applicants
                    </span>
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

        </>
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
