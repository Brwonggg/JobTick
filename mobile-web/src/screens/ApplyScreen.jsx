import { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { jobAPI } from '../services/api';

function ApplyScreen() {
  const { jobId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();

  const [job, setJob] = useState(state?.job || null);
  const [insights, setInsights] = useState(null);
  const [insightsLoading, setInsightsLoading] = useState(true);
  const [showCopyToast, setShowCopyToast] = useState(false);

  useEffect(() => {
    if (!job && jobId) {
      jobAPI.get(jobId).then(setJob).catch(() => navigate('/home'));
    }
  }, [job, jobId, navigate]);

  useEffect(() => {
    if (!job?.id) return;
    setInsightsLoading(true);
    jobAPI.getInsights(job.id)
      .then(setInsights)
      .catch(() => setInsights(null))
      .finally(() => setInsightsLoading(false));
  }, [job?.id]);

  const handleEmailRecruiter = () => {
    const subject = encodeURIComponent(`Application for ${job.title} at ${job.company}`);
    const body = encodeURIComponent(
      `Dear Hiring Manager,\n\nI am writing to express my interest in the ${job.title} position at ${job.company}.\n\nI believe my skills and experience make me a strong candidate for this role.\n\nBest regards`
    );
    window.location.href = `mailto:${job.recruiter_email}?subject=${subject}&body=${body}`;
  };

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(job.recruiter_email);
      setShowCopyToast(true);
      setTimeout(() => setShowCopyToast(false), 2000);
    } catch (error) {
      console.error('Failed to copy email:', error);
    }
  };

  const handleApplyExternal = () => {
    const url = job.apply_url || job.source_url;
    if (url) window.open(url, '_blank');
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
      {(job.recruiter_email || job.company_website) && (
        <div className="intel-section">
          <h3 className="intel-heading">Contact</h3>
          {job.recruiter_email && (
            <div className="contact-card">
              <div className="contact-email">{job.recruiter_email}</div>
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
          {job.company_website && (
            <a href={job.company_website} target="_blank" rel="noopener noreferrer" className="website-link">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10"/>
                <line x1="2" y1="12" x2="22" y2="12"/>
                <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
              </svg>
              {job.company_website}
            </a>
          )}
        </div>
      )}

      {/* AI-Generated Company Intelligence */}
      {insightsLoading ? (
        <div className="intel-loading">
          <div className="spinner"></div>
          <p>Researching {job.company}...</p>
        </div>
      ) : insights ? (
        <>
          {/* Reporting Chain / Org Chart */}
          {insights.company_structure && (
            <div className="intel-section">
              <h3 className="intel-heading">Company Structure</h3>
              <div className="structure-meta">
                <span className="structure-tag">{insights.company_structure.type}</span>
                <span className="structure-tag">{insights.company_structure.team_size_estimate}</span>
              </div>
              {insights.company_structure.reporting_chain && (
                <div className="org-chain">
                  {insights.company_structure.reporting_chain.map((role, i) => (
                    <div key={i} className="org-node-wrapper">
                      <div className={`org-node ${i === 0 ? 'org-node-you' : ''}`}>
                        {i === 0 && <span className="org-you-badge">You</span>}
                        {role}
                      </div>
                      {i < insights.company_structure.reporting_chain.length - 1 && (
                        <div className="org-connector">
                          <svg width="12" height="24" viewBox="0 0 12 24">
                            <line x1="6" y1="0" x2="6" y2="18" stroke="#cbd5e1" strokeWidth="2"/>
                            <polygon points="2,16 6,24 10,16" fill="#cbd5e1"/>
                          </svg>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Departments */}
          {insights.departments && insights.departments.length > 0 && (
            <div className="intel-section">
              <h3 className="intel-heading">Departments</h3>
              <div className="dept-grid">
                {insights.departments.map((dept, i) => (
                  <div key={i} className="dept-card">
                    <div className="dept-name">{dept.name}</div>
                    <div className="dept-desc">{dept.description}</div>
                    <div className="dept-roles">
                      {dept.key_roles?.map((role, j) => (
                        <span key={j} className="dept-role-tag">{role}</span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Key People */}
          {insights.key_people && insights.key_people.length > 0 && (
            <div className="intel-section">
              <h3 className="intel-heading">Key People to Reach</h3>
              {insights.key_people.map((person, i) => (
                <div key={i} className="people-card">
                  <div className="people-header">
                    <div className="people-avatar">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                        <circle cx="12" cy="7" r="4"/>
                      </svg>
                    </div>
                    <div>
                      <div className="people-role">{person.role}</div>
                      <div className="people-title">{person.likely_title}</div>
                    </div>
                  </div>
                  <div className="people-detail">
                    <div className="people-detail-label">How to find</div>
                    <div className="people-detail-text">{person.how_to_reach}</div>
                  </div>
                  <div className="people-detail">
                    <div className="people-detail-label">Cold email approach</div>
                    <div className="people-detail-text">{person.cold_email_tip}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Referral Strategy */}
          {insights.referral_strategy && (
            <div className="intel-section">
              <h3 className="intel-heading">Referral Strategy</h3>
              <div className="referral-card">
                <div className="referral-row">
                  <div className="referral-label">Where to find people</div>
                  <div className="referral-text">{insights.referral_strategy.where_to_find}</div>
                </div>
                <div className="referral-row">
                  <div className="referral-label">How to approach</div>
                  <div className="referral-text">{insights.referral_strategy.how_to_approach}</div>
                </div>
                {insights.referral_strategy.message_template && (
                  <div className="referral-row">
                    <div className="referral-label">Message template</div>
                    <div className="referral-template">{insights.referral_strategy.message_template}</div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Networking Tips */}
          {insights.networking_tips && (
            <div className="intel-section">
              <h3 className="intel-heading">Networking Tips</h3>
              <div className="networking-card">
                <p>{insights.networking_tips}</p>
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="intel-section">
          <p className="text-muted">Unable to generate company intelligence at this time.</p>
        </div>
      )}

      {/* Apply externally CTA */}
      {(job.apply_url || job.source_url) && (
        <div className="apply-cta">
          <button className="btn btn-primary apply-external-btn" onClick={handleApplyExternal}>
            Apply on Company Site
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
              <polyline points="15 3 21 3 21 9"/>
              <line x1="10" y1="14" x2="21" y2="3"/>
            </svg>
          </button>
        </div>
      )}

      {showCopyToast && (
        <div className="copy-toast">Email copied to clipboard!</div>
      )}
    </div>
  );
}

export default ApplyScreen;
