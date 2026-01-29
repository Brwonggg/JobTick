import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI, jobAPI, applicationAPI, outcomeAPI } from '../services/api';
import OutcomePrompt from '../components/OutcomePrompt';

function HomeScreen() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [matchingJobs, setMatchingJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savedJobs, setSavedJobs] = useState(() => {
    const saved = localStorage.getItem('savedJobs');
    return saved ? JSON.parse(saved) : [];
  });
  const [showSaved, setShowSaved] = useState(false);
  const [followupApps, setFollowupApps] = useState([]);

  const toggleSaveJob = (job) => {
    setSavedJobs(prev => {
      const isAlreadySaved = prev.some(j => j.id === job.id);
      const updated = isAlreadySaved
        ? prev.filter(j => j.id !== job.id)
        : [...prev, job];
      localStorage.setItem('savedJobs', JSON.stringify(updated));
      return updated;
    });
  };

  const isJobSaved = (jobId) => savedJobs.some(j => j.id === jobId);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const userData = await authAPI.getCurrentUser();
      setUser(userData);

      // Load jobs that match user profile
      const jobs = await jobAPI.search({ limit: 10 });
      setMatchingJobs(jobs.length > 0 ? jobs : getSampleJobs(userData?.user_type));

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
      setMatchingJobs(getSampleJobs());
    } finally {
      setLoading(false);
    }
  };

  // Sample jobs based on user type
  const getSampleJobs = (userType) => {
    const jobs = {
      teenager: [
        { id: 1, title: 'Part-time Retail Assistant', company: 'FashionMart', location: 'Singapore', type: 'Part-time', salary: '$8-12/hr', match: 95, description: 'Perfect for students! Flexible hours, weekends available.' },
        { id: 2, title: 'Food Service Crew', company: 'QuickBites', location: 'Singapore', type: 'Part-time', salary: '$9-11/hr', match: 92, description: 'Join our dynamic team, training provided.' },
        { id: 3, title: 'Tuition Assistant', company: 'BrightMinds', location: 'Singapore', type: 'Part-time', salary: '$15-20/hr', match: 88, description: 'Help younger students with homework and studies.' },
      ],
      student: [
        { id: 1, title: 'Marketing Intern', company: 'TechStartup', location: 'Singapore', type: 'Internship', salary: '$1,200-1,800/mo', match: 96, description: 'Great learning opportunity in digital marketing.' },
        { id: 2, title: 'Software Engineering Intern', company: 'InnovateCo', location: 'Singapore', type: 'Internship', salary: '$1,500-2,500/mo', match: 94, description: 'Work on real projects with mentorship.' },
        { id: 3, title: 'Research Assistant', company: 'NUS', location: 'Singapore', type: 'Part-time', salary: '$12-18/hr', match: 91, description: 'Assist professors with ongoing research projects.' },
      ],
      graduate: [
        { id: 1, title: 'Software Engineer', company: 'TechCorp', location: 'Singapore', type: 'Full-time', salary: '$4,500-6,500/mo', match: 97, description: 'Join our engineering team building scalable solutions.' },
        { id: 2, title: 'Data Analyst', company: 'FinanceHub', location: 'Singapore', type: 'Full-time', salary: '$4,000-5,500/mo', match: 93, description: 'Drive business insights through data analysis.' },
        { id: 3, title: 'Product Manager', company: 'StartupX', location: 'Singapore', type: 'Full-time', salary: '$5,000-7,000/mo', match: 89, description: 'Lead product development from ideation to launch.' },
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

  const displayJobs = showSaved ? savedJobs : matchingJobs;

  return (
    <div className="screen">
      <div className="header-row">
        <h1 className="page-header">{showSaved ? 'Saved Jobs' : 'For You'}</h1>
        <button className="bookmark-btn" onClick={() => setShowSaved(!showSaved)}>
          {showSaved ? (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="#3B82F6" stroke="#3B82F6" strokeWidth="2">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
            </svg>
          ) : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#64748B" strokeWidth="2">
              <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
            </svg>
          )}
        </button>
      </div>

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
        <>
          <div className="job-list">
            {displayJobs.map((job) => (
              <div key={job.id} className="job-card">
                <div className="job-header">
                  <div>
                    <div className="job-title">{job.title}</div>
                    <div className="job-company">{job.company} • {job.location}</div>
                  </div>
                  <button className="save-btn" onClick={() => toggleSaveJob(job)}>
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
                  <span className="job-type">{job.type}</span>
                  <span className="job-salary">{job.salary}</span>
                  <span className="match-badge" style={{
                    background: job.match >= 90 ? '#DCFCE7' : '#FEF3C7',
                    color: job.match >= 90 ? '#166534' : '#92400E'
                  }}>
                    {job.match}%
                  </span>
                </div>
                <p className="job-description">{job.description}</p>
                <button
                  className="btn btn-primary btn-sm"
                  onClick={() => navigate('/profile')}
                >
                  Quick Apply
                </button>
              </div>
            ))}
          </div>

          {!showSaved && (
            <div className="insights-card">
              <div className="insights-header">
                <span className="insights-icon">💡</span>
                <span className="insights-title">Insights</span>
              </div>
              <ul className="insights-list">
                <li>Your interview rate is above average! Keep tailoring resumes for each application.</li>
                <li>Consider following up on applications after 1 week of no response.</li>
                <li>Tech companies have the highest response rate for your profile.</li>
              </ul>
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default HomeScreen;
