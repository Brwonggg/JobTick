import { useNavigate } from 'react-router-dom';

function LandingPage() {
  const navigate = useNavigate();

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="landing-page">
      {/* Hero */}
      <div className="landing-hero-wrapper">
        <div className="hero-orb hero-orb-1"></div>
        <div className="hero-orb hero-orb-2"></div>
        <div className="hero-orb hero-orb-3"></div>
        <section className="landing-hero">
          <div className="hero-badge">AI-Powered Resume Platform</div>
          <h1>
            Your resume,<br />
            <span className="hero-gradient">tailored to every job</span>
          </h1>
          <p className="hero-subtitle">
            Stop sending the same resume everywhere. JobTailor uses AI to optimize
            your resume for each application — helping you pass ATS filters and
            land more interviews.
          </p>
          <div className="landing-cta">
            <button
              className="btn btn-primary btn-hero"
              onClick={() => navigate('/register')}
            >
              Get Started Free
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12h14M12 5l7 7-7 7"/>
              </svg>
            </button>
            <button
              className="btn btn-outline-hero"
              onClick={() => scrollTo('how-it-works')}
            >
              See How It Works
            </button>
          </div>
        </section>
      </div>

      {/* How It Works */}
      <section id="how-it-works" className="landing-section landing-how-it-works">
        <div className="section-header">
          <h2>Three steps to your<br /><span className="hero-gradient">perfect resume</span></h2>
        </div>
        <div className="how-steps">
          <div className="how-step">
            <div className="how-step-number">01</div>
            <div className="how-step-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/>
              </svg>
            </div>
            <h3>Upload Your Resume</h3>
            <p>Upload your existing resume as PDF or DOCX, or create one from scratch using our form builder.</p>
          </div>
          <div className="how-step-divider">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.3">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </div>
          <div className="how-step">
            <div className="how-step-number">02</div>
            <div className="how-step-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/>
              </svg>
            </div>
            <h3>Paste Job Description</h3>
            <p>Copy and paste the job listing you're applying to. Our AI analyzes every requirement and keyword.</p>
          </div>
          <div className="how-step-divider">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" opacity="0.3">
              <path d="M5 12h14M12 5l7 7-7 7"/>
            </svg>
          </div>
          <div className="how-step">
            <div className="how-step-number">03</div>
            <div className="how-step-icon">
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="20 6 9 17 4 12"/>
              </svg>
            </div>
            <h3>Get Tailored Resume</h3>
            <p>Receive a perfectly optimized resume in seconds — reviewed, scored, and ready to submit.</p>
          </div>
        </div>
      </section>

      {/* Feature Section 1: AI Tailoring */}
      <section id="ai-tailoring" className="landing-section">
        <div className="landing-section-grid">
          <div className="landing-section-text">
            <div className="section-label">Resume Tailoring</div>
            <h2>AI-powered resume tailoring</h2>
            <div className="section-subtitle">optimized for every job</div>
            <p>
              Match your experience to any job description with three levels of
              AI optimization — from quick keyword matching to full resume rewrites
              with career coaching.
            </p>
            <div className="pill-badges">
              <span className="pill-badge">Keyword Optimization</span>
              <span className="pill-badge">Full Rewrite</span>
              <span className="pill-badge">Coaching Mode</span>
            </div>
            <button className="section-link" onClick={() => navigate('/profile')}>Try Resume Tailoring &rarr;</button>
          </div>
          <div className="landing-visual glass-card">
            <div className="visual-inner">
              <div className="feature-card-item feature-card-active">
                <div className="feature-card-icon" style={{ background: '#1E40AF', color: '#fff' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
                </div>
                <div>
                  <div className="feature-card-title">Keyword Optimization</div>
                  <div className="feature-card-desc">Quick ATS-friendly keyword matching</div>
                </div>
              </div>
              <div className="feature-card-item">
                <div className="feature-card-icon" style={{ background: '#DBEAFE' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1E40AF" strokeWidth="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                </div>
                <div>
                  <div className="feature-card-title">Full Rewrite</div>
                  <div className="feature-card-desc">Complete restructure for maximum impact</div>
                </div>
              </div>
              <div className="feature-card-item">
                <div className="feature-card-icon" style={{ background: '#DBEAFE' }}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#1E40AF" strokeWidth="2"><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>
                </div>
                <div>
                  <div className="feature-card-title">Coaching Mode</div>
                  <div className="feature-card-desc">Tailoring with career tips and advice</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Bar */}
      <div className="landing-stats">
        <div className="landing-stat">
          <div className="landing-stat-number">3</div>
          <div className="landing-stat-label">Tailoring levels</div>
        </div>
        <div className="landing-stat">
          <div className="landing-stat-number">95%</div>
          <div className="landing-stat-label">ATS compatibility target</div>
        </div>
        <div className="landing-stat">
          <div className="landing-stat-number">&lt;30s</div>
          <div className="landing-stat-label">Average tailoring time</div>
        </div>
      </div>

      {/* Feature Section 2: ATS Scoring */}
      <section id="ats-scoring" className="landing-section">
        <div className="landing-section-grid reverse">
          <div className="landing-section-text">
            <div className="section-label">ATS Scoring</div>
            <h2>Instant ATS scoring</h2>
            <div className="section-subtitle">know exactly where to improve</div>
            <p>
              Get real-time ATS compatibility and readability scores. See a
              side-by-side comparison of your original and tailored resume,
              and accept or reject each AI suggestion individually.
            </p>
            <div className="pill-badges">
              <span className="pill-badge">ATS Score</span>
              <span className="pill-badge">Readability Score</span>
              <span className="pill-badge">Side-by-Side Compare</span>
            </div>
            <button className="section-link" onClick={() => navigate('/profile')}>Try ATS Scoring &rarr;</button>
          </div>
          <div className="landing-visual glass-card">
            <div className="visual-inner" style={{ textAlign: 'center', padding: '32px 0' }}>
              <div className="ats-ring">
                <div className="ats-ring-inner">92</div>
              </div>
              <div style={{ fontSize: '13px', color: '#64748B', marginTop: '16px' }}>Combined ATS Score</div>
              <div className="ats-breakdown">
                <div className="ats-breakdown-item">
                  <div className="ats-breakdown-value" style={{ color: '#059669' }}>95</div>
                  <div className="ats-breakdown-label">ATS Match</div>
                </div>
                <div className="ats-breakdown-divider"></div>
                <div className="ats-breakdown-item">
                  <div className="ats-breakdown-value" style={{ color: '#2563EB' }}>89</div>
                  <div className="ats-breakdown-label">Readability</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Section 3: Application Tracking */}
      <section id="app-tracking" className="landing-section">
        <div className="landing-section-grid">
          <div className="landing-section-text">
            <div className="section-label">Application Tracking</div>
            <h2>Track every application</h2>
            <div className="section-subtitle">from submission to outcome</div>
            <p>
              See your full application funnel in real-time. Track submissions,
              interviews, callbacks, and offers — all in one dashboard with
              actionable insights to improve your success rate.
            </p>
            <div className="pill-badges">
              <span className="pill-badge">Application Funnel</span>
              <span className="pill-badge">Outcome Tracking</span>
              <span className="pill-badge">Insights</span>
            </div>
            <button className="section-link" onClick={() => navigate('/analytics')}>View Analytics &rarr;</button>
          </div>
          <div className="landing-visual glass-card">
            <div className="visual-inner">
              <div className="funnel-stats">
                <div className="funnel-stat">
                  <div className="funnel-stat-value" style={{ color: '#1E40AF' }}>24</div>
                  <div className="funnel-stat-label">Applied</div>
                </div>
                <div className="funnel-stat">
                  <div className="funnel-stat-value" style={{ color: '#D97706' }}>8</div>
                  <div className="funnel-stat-label">Interviews</div>
                </div>
                <div className="funnel-stat">
                  <div className="funnel-stat-value" style={{ color: '#059669' }}>3</div>
                  <div className="funnel-stat-label">Offers</div>
                </div>
              </div>
              <div className="funnel-bar">
                <div className="funnel-bar-fill" style={{ width: '33%' }}></div>
              </div>
              <div className="funnel-label">
                33% interview rate — above average
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="landing-final-cta">
        <h2>Ready to land your<br /><span className="hero-gradient">next interview?</span></h2>
        <p>Join thousands of job seekers who use JobTailor to get more callbacks.</p>
        <button
          className="btn btn-primary btn-hero"
          onClick={() => navigate('/register')}
        >
          Get Started Free
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M12 5l7 7-7 7"/>
          </svg>
        </button>
      </section>

    </div>
  );
}

export default LandingPage;
