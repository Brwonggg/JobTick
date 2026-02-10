import { useNavigate } from 'react-router-dom';

function LandingPage() {
  const navigate = useNavigate();

  return (
    <div className="landing-page">
      {/* Hero */}
      <div className="landing-hero-wrapper">
        <section className="landing-hero">
          <h1>
            Land More <span className="accent">Interviews</span>
          </h1>
          <p>
            Tailor resumes to specific jobs using AI
          </p>
          <div className="landing-cta">
            <button
              className="btn btn-primary"
              style={{ padding: '14px 32px', fontSize: '15px' }}
              onClick={() => navigate('/register')}
            >
              Get Started Free
            </button>
          </div>
        </section>
      </div>

      {/* Feature Section 1: AI Tailoring — text left, visual right */}
      <section id="ai-tailoring" className="landing-section">
        <div className="landing-section-grid">
          <div className="landing-section-text">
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
          <div className="landing-visual">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', background: '#fff', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#DBEAFE', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', flexShrink: 0 }}>&#9889;</div>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#0F172A' }}>Keyword Optimization</div>
                  <div style={{ fontSize: '12px', color: '#64748B' }}>Quick ATS-friendly keyword matching</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', background: '#EFF6FF', borderRadius: '10px', border: '1.5px solid #1E40AF' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#1E40AF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', color: '#fff', flexShrink: 0 }}>&#9998;</div>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#0F172A' }}>Full Rewrite</div>
                  <div style={{ fontSize: '12px', color: '#64748B' }}>Complete restructure for maximum impact</div>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', background: '#fff', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                <div style={{ width: '40px', height: '40px', borderRadius: '10px', background: '#DBEAFE', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '18px', flexShrink: 0 }}>&#127891;</div>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 600, color: '#0F172A' }}>Coaching Mode</div>
                  <div style={{ fontSize: '12px', color: '#64748B' }}>Tailoring with career tips and advice</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Bar 1 */}
      <div className="landing-stats">
        <div className="landing-stat">
          <div className="landing-stat-number">3</div>
          <div className="landing-stat-label">Tailoring levels to choose from</div>
        </div>
        <div className="landing-stat">
          <div className="landing-stat-number">95%</div>
          <div className="landing-stat-label">ATS compatibility score target</div>
        </div>
        <div className="landing-stat">
          <div className="landing-stat-number">30s</div>
          <div className="landing-stat-label">Average tailoring time</div>
        </div>
      </div>

      {/* Feature Section 2: ATS Scoring — reversed (visual left, text right) */}
      <section id="ats-scoring" className="landing-section">
        <div className="landing-section-grid reverse">
          <div className="landing-section-text">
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
          <div className="landing-visual">
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <div style={{ width: '100px', height: '100px', borderRadius: '50%', background: 'conic-gradient(#1E40AF 0% 92%, #E2E8F0 92% 100%)', margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <div style={{ width: '76px', height: '76px', borderRadius: '50%', background: '#F8FAFC', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '24px', fontWeight: 700, color: '#0F172A' }}>92</div>
              </div>
              <div style={{ fontSize: '13px', color: '#64748B', marginTop: '12px' }}>Combined ATS Score</div>
              <div style={{ display: 'flex', justifyContent: 'center', gap: '24px', marginTop: '20px' }}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: '#059669' }}>95</div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>ATS Match</div>
                </div>
                <div style={{ width: '1px', background: '#E2E8F0' }}></div>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: '20px', fontWeight: 700, color: '#2563EB' }}>89</div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>Readability</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Feature Section 3: Application Tracking — text left, visual right */}
      <section id="app-tracking" className="landing-section">
        <div className="landing-section-grid">
          <div className="landing-section-text">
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
          <div className="landing-visual">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', gap: '12px' }}>
                <div style={{ flex: 1, padding: '16px', background: '#fff', borderRadius: '10px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '24px', fontWeight: 700, color: '#1E40AF' }}>24</div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>Applied</div>
                </div>
                <div style={{ flex: 1, padding: '16px', background: '#fff', borderRadius: '10px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '24px', fontWeight: 700, color: '#D97706' }}>8</div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>Interviews</div>
                </div>
                <div style={{ flex: 1, padding: '16px', background: '#fff', borderRadius: '10px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
                  <div style={{ fontSize: '24px', fontWeight: 700, color: '#059669' }}>3</div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>Offers</div>
                </div>
              </div>
              <div style={{ height: '6px', background: '#E2E8F0', borderRadius: '3px', overflow: 'hidden' }}>
                <div style={{ height: '100%', width: '33%', background: '#1E40AF', borderRadius: '3px' }}></div>
              </div>
              <div style={{ fontSize: '13px', color: '#64748B', textAlign: 'center' }}>
                Interview rate is 33% — above average
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        JobTailor — AI-powered resume tailoring
      </footer>
    </div>
  );
}

export default LandingPage;
