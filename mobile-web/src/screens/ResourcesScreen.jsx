import { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useAction } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useSubscription } from '../hooks/useSubscription';
import UpgradePrompt from '../components/UpgradePrompt';

const TOP_BLOGS = [
  { label: 'Netflix TechBlog', url: 'https://netflixtechblog.com/', logo: 'https://www.google.com/s2/favicons?domain=netflix.com&sz=128' },
  { label: 'Uber Blog', url: 'https://www.uber.com/en-US/blog/engineering/', logo: 'https://www.google.com/s2/favicons?domain=uber.com&sz=128' },
  { label: 'Cloudflare Blog', url: 'https://blog.cloudflare.com/', logo: 'https://www.google.com/s2/favicons?domain=cloudflare.com&sz=128' },
  { label: 'Engineering at Meta', url: 'https://engineering.fb.com/', logo: 'https://www.google.com/s2/favicons?domain=meta.com&sz=128' },
  { label: 'LinkedIn Engineering', url: 'https://engineering.linkedin.com/blog', logo: 'https://www.google.com/s2/favicons?domain=linkedin.com&sz=128' },
  { label: 'Discord Blog', url: 'https://discord.com/category/engineering', logo: 'https://www.google.com/s2/favicons?domain=discord.com&sz=128' },
  { label: 'AWS Architecture', url: 'https://aws.amazon.com/blogs/architecture/', logo: 'https://www.google.com/s2/favicons?domain=aws.amazon.com&sz=128' },
  { label: 'Slack Engineering', url: 'https://slack.engineering/', logo: 'https://www.google.com/s2/favicons?domain=slack.com&sz=128' },
  { label: 'Stripe Blog', url: 'https://stripe.com/blog/engineering', logo: 'https://www.google.com/s2/favicons?domain=stripe.com&sz=128' },
  { label: 'Google Engineering', url: 'https://research.google/blog/', logo: 'https://www.google.com/s2/favicons?domain=google.com&sz=128' },
  { label: 'Spotify Engineering', url: 'https://engineering.atspotify.com/', logo: 'https://cdn.simpleicons.org/spotify/1DB954' },
  { label: 'Airbnb Tech Blog', url: 'https://medium.com/airbnb-engineering', logo: 'https://www.google.com/s2/favicons?domain=airbnb.com&sz=128' },
  { label: 'Shopify Engineering', url: 'https://shopify.engineering/', logo: 'https://www.google.com/s2/favicons?domain=shopify.com&sz=128' },
  { label: 'GitHub Engineering', url: 'https://github.blog/engineering/', logo: 'https://cdn.simpleicons.org/github/ffffff' },
  { label: 'Dropbox Tech', url: 'https://dropbox.tech/', logo: 'https://cdn.simpleicons.org/dropbox/0061FF' },
];


function ResourcesScreen() {
  const navigate = useNavigate();
  const { canUseCompanyResources } = useSubscription();
  const companies = useQuery(api.resources.getCompanies);
  const hasTechProfile = useQuery(api.resources.hasTechProfile);
  const [generating, setGenerating] = useState(new Set());
  const generateResources = useAction(api.resourceActions.generate);

  // Mobile detection
  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 768);
  useEffect(() => {
    const mql = window.matchMedia('(max-width: 768px)');
    const handler = (e) => setIsMobile(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  // For mobile: get jobs to find jobId per company
  const allJobs = useQuery(api.jobs.list, { limit: 100 }) ?? [];
  const applications = useQuery(api.applications.list) ?? [];
  const companyJobMap = useMemo(() => {
    const m = new Map();
    for (const app of applications) {
      const job = allJobs.find(j => j._id === app.jobId);
      if (job && job.company) {
        const key = job.company.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!m.has(key)) m.set(key, app.jobId);
      }
    }
    return m;
  }, [allJobs, applications]);

  const loading = companies === undefined || hasTechProfile === undefined;
  const showBlogs = hasTechProfile || (companies && companies.length > 0) || true;

  const handleGenerate = async (companyName, companyKey) => {
    setGenerating(prev => new Set(prev).add(companyKey));
    try {
      await generateResources({ companyName });
    } catch (err) {
      console.error('Failed to generate resources:', err);
    } finally {
      setGenerating(prev => { const next = new Set(prev); next.delete(companyKey); return next; });
    }
  };

  if (loading) {
    return (
      <div className="screen">
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading resources...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <div className="page-title">Resources</div>
      <div className="page-subtitle">
        Engineering blogs and open source projects from companies you're tracking.
      </div>

      {showBlogs && (
        <div className="top-blogs-section">
          <div className="resources-section-label" style={{ marginBottom: '12px' }}>Must-Read Engineering Blogs</div>
          <div className="top-blogs-grid">
              {TOP_BLOGS.map((blog) => (
                <a
                  key={blog.label}
                  href={blog.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="top-blog-tile"
                >
                  <div className="top-blog-logo-wrap">
                    <img src={blog.logo} alt={blog.label} className="top-blog-logo" />
                  </div>
                  <span className="top-blog-label">{blog.label}</span>
                </a>
              ))}
          </div>
        </div>
      )}

      {!showBlogs && (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            No applied jobs yet. Company-specific resources will appear here once you start tracking applications.
          </p>
        </div>
      )}

      {companies.length > 0 && !canUseCompanyResources && (
        <div style={{ marginBottom: '20px' }}>
          <UpgradePrompt
            feature="Company Resources"
            message="Per-company engineering blogs, GitHub repos, and open source resources are available on the Pro plan."
          />
        </div>
      )}

      {companies.length > 0 && canUseCompanyResources && (
        <>
        <div className="resources-section-label" style={{ marginBottom: '12px' }}>Your Companies</div>
        <div className="resources-grid">
          {companies.map(({ companyKey, companyName, resources }) => (
            <div key={companyKey} className="card resources-company-card" style={isMobile ? { cursor: 'pointer' } : {}} onClick={() => {
              if (!isMobile) return;
              const nameKey = companyName.toLowerCase().replace(/[^a-z0-9]/g, '');
              const jobId = companyJobMap.get(nameKey);
              if (jobId) navigate(`/apply/${jobId}`);
            }}>
              <div className="resources-company-header">
                <span className="resources-company-name">{companyName}</span>
                {resources?.source === 'ai' && (
                  <span className="resources-ai-badge">AI-generated</span>
                )}
              </div>

              {resources ? (
                <div className="resources-content">
                  {resources.engineeringBlog && (
                    <div className="resources-section">
                      <div className="resources-section-label">Engineering Blog</div>
                      <a
                        href={resources.engineeringBlog.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="resources-link"
                      >
                        {resources.engineeringBlog.url.replace(/^https?:\/\//, '')}
                      </a>
                      <p className="resources-desc">{resources.engineeringBlog.description}</p>
                    </div>
                  )}

                  {resources.githubOrg && (
                    <div className="resources-section">
                      <div className="resources-section-label">GitHub / Open Source</div>
                      <a
                        href={resources.githubOrg.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="resources-link"
                      >
                        {resources.githubOrg.url.replace(/^https?:\/\//, '')}
                      </a>
                      <p className="resources-desc">{resources.githubOrg.description}</p>
                    </div>
                  )}

                  {resources.openSourceRepos?.length > 0 && (
                    <div className="resources-section">
                      <div className="resources-section-label">Notable Repos</div>
                      {resources.openSourceRepos.map((repo, i) => (
                        <div key={i} className="resources-repo">
                          <a
                            href={repo.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="resources-link"
                          >
                            {repo.name}
                          </a>
                          <span className="resources-repo-desc"> — {repo.description}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  {resources.whyItHelps && (
                    <div className="resources-why">
                      {resources.whyItHelps}
                    </div>
                  )}
                </div>
              ) : (
                <div style={{ textAlign: 'center', padding: '16px 0' }}>
                  <p className="resources-desc" style={{ marginBottom: '12px' }}>
                    Find engineering blogs and open source projects for this company.
                  </p>
                  {generating.has(companyKey) ? (
                    <div className="tailor-tip-container" style={{ margin: '0 auto' }}>
                      <p className="tailor-tip-text entering">Finding resources...</p>
                    </div>
                  ) : (
                    <button
                      className="btn btn-gradient-pill"
                      onClick={() => handleGenerate(companyName, companyKey)}
                    >
                      Find Resources
                    </button>
                  )}
                </div>
              )}
            </div>
          ))}
        </div>
        </>
      )}
    </div>
  );
}

export default ResourcesScreen;
