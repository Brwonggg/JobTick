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

  // Recursive org tree component
  const OrgTreeNode = ({ node, level }) => (
    <div className="org-tree-node" style={{ paddingLeft: `${level * 30}px` }}>
      <div className={`org-node-card ${node.is_you ? 'org-node-you' : ''}`}>
        {node.is_you && <span className="org-you-badge">You</span>}
        <div className="org-node-role">{node.role}</div>
        {node.department && <div className="org-node-dept">{node.department}</div>}
      </div>
      {node.children?.length > 0 && (
        <div className="org-tree-children">
          {node.children.map((child, i) => (
            <OrgTreeNode key={i} node={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );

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
            <div className="company-links">
              <a href={job.company_website} target="_blank" rel="noopener noreferrer" className="website-link">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="2" y1="12" x2="22" y2="12"/>
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                </svg>
                <span className="link-label">Company Website:</span> {job.company_website}
              </a>
            </div>
          )}
          {insights?.company_links?.website && !job.company_website && (
            <div className="company-links">
              <a href={insights.company_links.website} target="_blank" rel="noopener noreferrer" className="website-link">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"/>
                  <line x1="2" y1="12" x2="22" y2="12"/>
                  <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>
                </svg>
                <span className="link-label">Company Website:</span> {insights.company_links.website}
              </a>
            </div>
          )}
          {insights?.company_links?.engineering_blog && (
            <div className="company-links">
              <a href={insights.company_links.engineering_blog} target="_blank" rel="noopener noreferrer" className="website-link">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/>
                  <path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/>
                </svg>
                <span className="link-label">Engineering Blog:</span> {insights.company_links.engineering_blog}
              </a>
            </div>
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
          {/* Org Chart - Hierarchical Tree */}
          {insights.company_structure?.hierarchy && (
            <div className="intel-section">
              <h3 className="intel-heading">Company Structure</h3>
              <div className="structure-meta">
                <span className="structure-tag">{insights.company_structure.type}</span>
                <span className="structure-tag">{insights.company_structure.team_size_estimate}</span>
              </div>
              <div className="org-tree">
                <OrgTreeNode node={insights.company_structure.hierarchy} level={0} />
              </div>
            </div>
          )}

          {/* Departments - Horizontal Organogram */}
          {insights.departments?.length > 0 && (() => {
            const jobTitle = job.title?.toLowerCase() || '';

            const relevanceMap = {
              'engineering': ['engineer', 'developer', 'programmer', 'software', 'backend', 'frontend', 'fullstack', 'full stack', 'devops', 'tech lead'],
              'product': ['product', 'ux', 'ui', 'design', 'designer', 'business analyst'],
              'data analytics': ['data analyst', 'data scientist', 'analytics', 'data engineer', 'analyst'],
              'business intelligence': ['bi analyst', 'bi developer', 'business intelligence', 'data analyst', 'analyst'],
              'marketing': ['marketing', 'content', 'growth', 'social media', 'intern'],
              'people & culture': ['hr', 'recruiter', 'talent', 'people'],
              'finance': ['finance', 'financial', 'accountant']
            };

            const relevantDepts = insights.departments.filter(dept => {
              const deptName = dept.name.toLowerCase();
              const keywords = relevanceMap[deptName] || [];
              return keywords.some(keyword => jobTitle.includes(keyword));
            });

            // Fall back to first 2 departments if none match relevance filter
            const deptsToShow = relevantDepts.length > 0
              ? relevantDepts.slice(0, 2)
              : insights.departments.slice(0, 2);
            if (deptsToShow.length === 0) return null;

            return (
              <div className="intel-section">
                <h3 className="intel-heading">Departments</h3>
                <div className="dept-organogram">
                  {deptsToShow.map((dept, i) => (
                    <div key={i} className="dept-row">
                      <div className="dept-people">
                        {(dept.people || dept.key_roles?.map(r => ({ name: r, role: r })) || []).map((person, j) => (
                          <div key={j} className="dept-person-card">
                            <div className="dept-person-avatar">
                              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/>
                                <circle cx="12" cy="7" r="4"/>
                              </svg>
                            </div>
                            <div className="dept-person-info">
                              <div className="dept-person-name">{person.name}{person.is_real && <span className="verified-badge">Verified</span>}</div>
                              <div className="dept-person-role">{person.is_real && person.name !== person.role ? person.role : ''}</div>
                            </div>
                            <a
                              href={person.linkedin_url || `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(person.linkedin_search || person.name)}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="dept-person-linkedin"
                              title={person.linkedin_url ? "View Profile" : "Find on LinkedIn"}
                            >
                              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
                                <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                              </svg>
                            </a>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Key People */}
          {insights.key_people?.length > 0 && (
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
                      <div className="people-role">{person.name || person.role}</div>
                      <div className="people-title">{person.name ? person.role : person.likely_title}</div>
                      {person.is_real && <span className="verified-badge">Verified</span>}
                    </div>
                  </div>
                  <a
                    href={person.linkedin_url || `https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(person.linkedin_search || person.likely_title)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="linkedin-btn"
                  >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                    </svg>
                    {person.linkedin_url ? 'View Profile' : 'Find on LinkedIn'}
                  </a>
                </div>
              ))}
            </div>
          )}

          {/* Alumni Network */}
          {insights.alumni_search?.linkedin_query && (
            <div className="intel-section">
              <h3 className="intel-heading">Alumni Network</h3>
              <div className="people-card">
                <div className="people-header">
                  <div className="people-avatar">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
                      <path d="M6 12v5c0 2 3 3 6 3s6-1 6-3v-5"/>
                    </svg>
                  </div>
                  <div>
                    <div className="people-role">{insights.alumni_search.university} Alumni</div>
                    <div className="people-title">at {job.company}</div>
                  </div>
                </div>
                <a
                  href={`https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(insights.alumni_search.linkedin_query)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="linkedin-btn"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 0 1-2.063-2.065 2.064 2.064 0 1 1 2.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
                  </svg>
                  Find Alumni on LinkedIn
                </a>
              </div>
            </div>
          )}

        </>
      ) : (
        <div className="intel-section">
          <p className="text-muted">Unable to generate company intelligence at this time.</p>
        </div>
      )}

      {showCopyToast && (
        <div className="copy-toast">Email copied to clipboard!</div>
      )}
    </div>
  );
}

export default ApplyScreen;
