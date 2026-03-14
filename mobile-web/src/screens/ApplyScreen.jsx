import { useState, useEffect, useRef } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useAction } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useSubscription } from '../hooks/useSubscription';
import UpgradePrompt from '../components/UpgradePrompt';

const INSIGHT_TIPS = [
  'Scanning company website and recent news...',
  'Analyzing company culture and values...',
  'Researching team structure and priorities...',
  'Identifying how this role fits the bigger picture...',
  'Reviewing recent press releases and updates...',
  'Compiling your intelligence briefing...',
];

const INSIGHT_ICONS = [
  // Globe
  <svg key="globe1" className="intel-search-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="var(--accent)" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10A15.3 15.3 0 0 1 12 2z"/></svg>,
  // Google
  <svg key="google1" className="intel-search-icon" viewBox="0 0 24 24" width="18" height="18"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>,
  // Compass
  <svg key="compass1" className="intel-search-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24,7.76 14.12,14.12 7.76,16.24 9.88,9.88" fill="var(--accent)" stroke="none"/></svg>,
  // Google
  <svg key="google2" className="intel-search-icon" viewBox="0 0 24 24" width="18" height="18"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>,
  // Globe
  <svg key="globe2" className="intel-search-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="var(--accent)" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10A15.3 15.3 0 0 1 12 2z"/></svg>,
  // Compass
  <svg key="compass2" className="intel-search-icon" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polygon points="16.24,7.76 14.12,14.12 7.76,16.24 9.88,9.88" fill="var(--accent)" stroke="none"/></svg>,
];

function ApplyScreen() {
  const { jobId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();

  const { canUseCompanyBriefing } = useSubscription();
  const [showCopyToast, setShowCopyToast] = useState(false);
  const [briefingLoading, setBriefingLoading] = useState(false);
  const [briefingError, setBriefingError] = useState('');
  const [insightTip, setInsightTip] = useState(0);
  const [insightTipAnim, setInsightTipAnim] = useState('');
  const triggeredRef = useRef(false);

  // Always query from DB so we reactively get the briefing after it's saved.
  // Use navigation state as fallback for instant first render.
  const jobFromQuery = useQuery(api.jobs.get, { id: jobId });
  const job = jobFromQuery || state?.job;

  const generateInsights = useAction(api.jobActions.getInsights);

  // Auto-generate briefing on mount if not cached (premium only)
  useEffect(() => {
    if (!canUseCompanyBriefing) return;
    if (!job || job.companyBriefing || triggeredRef.current || briefingLoading) return;
    if (!job.description?.trim()) return;
    triggeredRef.current = true;
    setBriefingLoading(true);
    setBriefingError('');
    generateInsights({ jobId })
      .catch(err => {
        console.error('Failed to generate briefing:', err);
        setBriefingError('Failed to generate briefing. Please try again.');
      })
      .finally(() => setBriefingLoading(false));
  }, [job, jobId, generateInsights, briefingLoading, canUseCompanyBriefing]);

  // Rotate insight tips while loading
  useEffect(() => {
    if (!briefingLoading) { setInsightTip(0); setInsightTipAnim(''); return; }
    let tipIndex = 0;
    const tipInterval = setInterval(() => {
      tipIndex = (tipIndex + 1) % INSIGHT_TIPS.length;
      setInsightTipAnim('exiting');
      setTimeout(() => { setInsightTip(tipIndex); setInsightTipAnim('entering'); }, 300);
    }, 2500);
    return () => clearInterval(tipInterval);
  }, [briefingLoading]);

  const handleEmailRecruiter = () => {
    const subject = encodeURIComponent(`Application for ${job.title} at ${job.company}`);
    const body = encodeURIComponent(
      `Dear Hiring Manager,\n\nI am writing to express my interest in the ${job.title} position at ${job.company}.\n\nI believe my skills and experience make me a strong candidate for this role.\n\nBest regards`
    );
    window.location.href = `mailto:${job.recruiterEmail}?subject=${subject}&body=${body}`;
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(job.recruiterEmail);
      setShowCopyToast(true);
      setTimeout(() => setShowCopyToast(false), 2000);
    } catch (error) {
      console.error('Failed to copy email:', error);
    }
  };

  if (!job) {
    return (
      <div className="screen">
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  const briefing = job.companyBriefing;

  return (
    <div className="screen apply-screen">
      {/* Compact header */}
      <div className="apply-compact-header">
        <button className="apply-back-btn" onClick={() => navigate(-1)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <div>
          <span className="apply-compact-title">{job.title}</span>
          <span className="apply-compact-sep">at</span>
          <span className="apply-compact-company">{job.company}</span>
        </div>
      </div>

      {/* Recruiter Contact */}
      {(job.recruiterEmail || job.companyWebsite) && (
        <div className="intel-section">
          <h3 className="intel-heading">Contact</h3>
          {job.recruiterEmail && (
            <div className="contact-card">
              <div className="contact-email">{job.recruiterEmail}</div>
              <div className="contact-actions">
                <button className="action-btn action-btn-primary" onClick={handleEmailRecruiter}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                    <polyline points="22,6 12,13 2,6"/>
                  </svg>
                  Email
                </button>
                <button className="action-btn action-btn-secondary" onClick={handleCopyEmail}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2"/>
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
                  </svg>
                  Copy
                </button>
              </div>
            </div>
          )}
          {job.companyWebsite && (
            <div className="company-links">
              <a href={job.companyWebsite} target="_blank" rel="noopener noreferrer" className="website-link">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="2" y1="12" x2="22" y2="12"/>
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                </svg>
                <span className="link-label">Company Website:</span> {job.companyWebsite}
              </a>
            </div>
          )}
        </div>
      )}

      {/* Company Intelligence Briefing */}
      {canUseCompanyBriefing && !job.description?.trim() ? (
        <div className="intel-section">
          <p className="text-muted">Company insights are not available for manually added jobs.</p>
        </div>
      ) : !canUseCompanyBriefing ? (
        <div style={{ margin: '20px 0' }}>
          <UpgradePrompt
            feature="Company Intelligence Briefing"
            message="Get AI-generated company research, values analysis, team priorities, and recent news to prepare for your interviews. Available on the Pro plan."
          />
        </div>
      ) : briefingLoading ? (
        <div className="intel-loading-rich">
          <div className="spinner" style={{ width: '48px', height: '48px', borderWidth: '4px' }}></div>
          <p className="tailor-loading-title">Researching {job.company}...</p>

          <div className="tailor-tip-container">
            <div className={`intel-tip-row ${insightTipAnim}`}>
              <p className="tailor-tip-text">{INSIGHT_TIPS[insightTip]}</p>
              {INSIGHT_ICONS[insightTip]}
            </div>
          </div>
          <div className="tailor-loading-progress">
            {INSIGHT_TIPS.map((_, i) => (
              <div key={i} className={`tailor-progress-dot ${i <= insightTip ? 'active' : ''}`} />
            ))}
          </div>
        </div>
      ) : briefing ? (
        <>
          <div className="intel-section">
            <h3 className="intel-heading">Company Values</h3>
            <div className="briefing-content">{briefing.companyValues}</div>
          </div>

          <div className="intel-section">
            <h3 className="intel-heading">Team Priorities</h3>
            <div className="briefing-content">{briefing.teamPriorities}</div>
          </div>

          <div className="intel-section">
            <h3 className="intel-heading">How This Role Fits</h3>
            <div className="briefing-content">{briefing.roleFit}</div>
          </div>

          <div className="intel-section">
            <h3 className="intel-heading">Recent News</h3>
            <div className="briefing-content">{briefing.recentNews}</div>
          </div>
        </>
      ) : briefingError ? (
        <div className="intel-section">
          <p className="text-muted">{briefingError}</p>
          <button
            className="action-btn action-btn-primary"
            style={{ marginTop: '8px' }}
            onClick={() => {
              triggeredRef.current = false;
              setBriefingError('');
            }}
          >
            Retry
          </button>
        </div>
      ) : (
        <div className="intel-section">
          <p className="text-muted">Preparing company briefing...</p>
        </div>
      )}

      {showCopyToast && (
        <div className="copy-toast">Email copied to clipboard!</div>
      )}
    </div>
  );
}

export default ApplyScreen;
