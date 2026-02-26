import { useState } from 'react';
import { useQuery, useAction } from 'convex/react';
import { api } from '../../convex/_generated/api';
import DailyInsight from '../components/DailyInsight';

const TOP_BLOGS = [
  { label: 'Netflix TechBlog', url: 'https://netflixtechblog.com/', logo: 'https://logo.clearbit.com/netflix.com' },
  { label: 'Uber Blog', url: 'https://www.uber.com/en-US/blog/engineering/', logo: 'https://logo.clearbit.com/uber.com' },
  { label: 'Cloudflare Blog', url: 'https://blog.cloudflare.com/', logo: 'https://logo.clearbit.com/cloudflare.com' },
  { label: 'Engineering at Meta', url: 'https://engineering.fb.com/', logo: 'https://logo.clearbit.com/meta.com' },
  { label: 'LinkedIn Engineering', url: 'https://engineering.linkedin.com/blog', logo: 'https://logo.clearbit.com/linkedin.com' },
  { label: 'Discord Blog', url: 'https://discord.com/category/engineering', logo: 'https://logo.clearbit.com/discord.com' },
  { label: 'AWS Architecture', url: 'https://aws.amazon.com/blogs/architecture/', logo: 'https://logo.clearbit.com/aws.amazon.com' },
  { label: 'Slack Engineering', url: 'https://slack.engineering/', logo: 'https://logo.clearbit.com/slack.com' },
  { label: 'Stripe Blog', url: 'https://stripe.com/blog/engineering', logo: 'https://logo.clearbit.com/stripe.com' },
];

const BLOG_TIPS = [
  "68% of senior devs said reading a company's eng blog influenced them to apply.",
  "Mention a company's recent blog post in your interview — it shows genuine interest.",
  "Open-source contributions get you noticed before you even apply.",
  "Reading how a company solves problems tells you if you'd enjoy working there.",
  "Reference a company's tech stack in your cover letter — it shows you've done homework.",
  "Engineering blogs reveal team culture better than any 'About Us' page.",
  "Companies that blog about failures are usually healthier engineering orgs.",
  "If a company open-sources tools, check the issues tab — it shows how they collaborate.",
  "Read the comments on eng blog posts — they reveal what the team actually debates.",
  "Star a few repos from companies you're targeting — recruiters sometimes check this.",
  "Understanding a company's architecture choices helps you ace system design interviews.",
  "Blogs about on-call and incident response tell you what work-life balance really looks like.",
  "Look for posts by the team you'd join — it shows what problems you'd actually work on.",
  "A company that invests in blogging usually invests in developer growth too.",
  "Reading one eng blog post a day for a week makes you more prepared than 90% of applicants.",
];

function ResourcesScreen() {
  const companies = useQuery(api.resources.getCompanies);
  const hasTechProfile = useQuery(api.resources.hasTechProfile);
  const [generating, setGenerating] = useState(null);
  const generateResources = useAction(api.resourceActions.generate);

  const loading = companies === undefined || hasTechProfile === undefined;
  const showBlogs = hasTechProfile || (companies && companies.length > 0);

  const handleGenerate = async (companyName, companyKey) => {
    setGenerating(companyKey);
    try {
      await generateResources({ companyName });
    } catch (err) {
      console.error('Failed to generate resources:', err);
    } finally {
      setGenerating(null);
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
          <div className="blogs-with-insight">
            <DailyInsight tips={BLOG_TIPS} />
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
        </div>
      )}

      {!showBlogs && (
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            No tech or engineering roles tracked yet. Resources appear for companies where you've applied to software, engineering, or technical roles.
          </p>
        </div>
      )}

      {companies.length > 0 && (
        <>
        <div className="resources-section-label" style={{ marginBottom: '12px' }}>Your Companies</div>
        <div className="resources-grid">
          {companies.map(({ companyKey, companyName, resources }) => (
            <div key={companyKey} className="card resources-company-card">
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
                  <button
                    className="btn btn-secondary"
                    onClick={() => handleGenerate(companyName, companyKey)}
                    disabled={generating === companyKey}
                    style={{ fontSize: '13px' }}
                  >
                    {generating === companyKey ? 'Finding resources...' : 'Find Resources'}
                  </button>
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
