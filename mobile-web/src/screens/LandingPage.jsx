import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import ResumeTailorDemo from '../components/ResumeTailorDemo';
import '../styles/LandingPage.css';

// SVG Icons
const BriefcaseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="7" width="20" height="14" rx="2" ry="2" />
    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
  </svg>
);

const ArrowRightIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="5" y1="12" x2="19" y2="12" />
    <polyline points="12 5 19 12 12 19" />
  </svg>
);

const LayoutDashboardIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M4 2h10l6 6v14a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" />
    <polyline points="14 2 14 8 20 8" />
    {/* scribble lines */}
    <line x1="7" y1="11" x2="12" y2="11" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="7" y1="14" x2="15" y2="14" strokeWidth="1.2" strokeLinecap="round" />
    <line x1="7" y1="17" x2="15" y2="17" strokeWidth="1.2" strokeLinecap="round" />
  </svg>
);

const DashboardIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M12 3l9 4.5v9L12 21l-9-4.5v-9L12 3z" />
    <path d="M12 3v18M3 7.5l9 4.5 9-4.5" />
  </svg>
);

const LayersIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <circle cx="12" cy="12" r="5" />
    <circle cx="12" cy="12" r="1" fill="currentColor" />
    <line x1="12" y1="3" x2="12" y2="7" />
  </svg>
);

const FocusIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="6" width="4" height="14" rx="1" />
    <rect x="10" y="10" width="4" height="10" rx="1" />
    <rect x="17" y="4" width="4" height="16" rx="1" />
    <line x1="3" y1="3" x2="21" y2="3" />
  </svg>
);

const CheckIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#22c55e" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="20 6 9 17 4 12" />
  </svg>
);

const ClipboardIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="5" y="2" width="14" height="20" rx="2" />
    <path d="M9 2v2h6V2" />
    <line x1="9" y1="9" x2="15" y2="9" />
    <line x1="9" y1="13" x2="15" y2="13" />
    <line x1="9" y1="17" x2="12" y2="17" />
  </svg>
);

const ChevronIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="6 9 12 15 18 9" />
  </svg>
);

const featureCards = [
  {
    title: 'AI-powered Resume Tailoring',
    description: 'Match your experience to any job description - from quick keyword matching to bypass ATS and ensure readability to full resume rewrites with portfolio recommendations',
    Icon: LayoutDashboardIcon,
  },
  {
    title: 'Instant ATS Scoring',
    description: 'Get real-time ATS compatibility and readability scores. See a side-by-side comparison between original and tailored resume',
    Icon: LayersIcon,
  },
  {
    title: "Track every application's progress",
    description: 'See your full application funnel in real-time. Track submissions, interviews, callbacks and offers - all in one dashboard',
    Icon: FocusIcon,
  },
];

const workflowSteps = [
  { num: '1', title: 'Upload Your Resume', desc: 'Upload your existing resume or create one with our form builder' },
  { num: '2', title: 'Paste Job Description', desc: "Paste your job listing here and we'll analyse every requirement and keyword" },
  { num: '3', title: 'Get Tailored Resume', desc: 'Receive a perfectly optimised resume in seconds - reviewed, scored and ready to submit' },
];

const faqItems = [
  {
    q: 'What is resume tailoring?',
    a: 'Resume tailoring is the process of customising your resume to match a specific job description. It involves adjusting your skills, experience, and keywords so that your application aligns with what the employer is looking for. JobTick automates this entire process using AI, turning hours of manual work into seconds.'
  },
  {
    q: 'What is an ATS and why does it reject resumes?',
    a: 'An Applicant Tracking System (ATS) is software that employers use to filter and rank resumes before a human ever sees them. It scans for relevant keywords, formatting consistency, and job-title matches. Resumes get rejected when they are missing critical keywords, use incompatible formatting, or do not align closely enough with the job description.'
  },
  {
    q: 'Does tailoring your resume for every job actually make a difference?',
    a: 'Yes. Studies show that tailored resumes are up to 3x more likely to result in an interview compared to generic ones. Recruiters spend an average of 6\u20137 seconds scanning a resume, so having the right keywords and relevant experience front and centre dramatically improves your chances of getting past both ATS filters and human reviewers.'
  },
  {
    q: 'What is the best tool to tailor my resume for job applications?',
    a: 'The best resume tailoring tool actually rewrites and optimises your resume, not just scores it. JobTick analyses your resume against the job description, rewrites bullet points to highlight relevant experience, injects missing keywords naturally, and gives you a side-by-side comparison with an ATS compatibility score \u2014 all in under 60 seconds.'
  },
  {
    q: 'How does JobTick work?',
    a: 'JobTick works in three simple steps. First, upload your existing resume or build one using our form creator. Second, paste the job description you are applying for. Third, JobTick\u2019s AI analyses every requirement and keyword, then generates a tailored, ATS-optimised resume ready to submit \u2014 with a full explanation of every change made.'
  },
  {
    q: 'How long does it take to tailor a resume with JobTick?',
    a: 'Under 60 seconds. Once you paste a job description, JobTick analyses the requirements, rewrites your resume to match, scores it for ATS compatibility, and delivers a ready-to-submit version \u2014 all in less than a minute. Compare that to the 30\u201345 minutes it typically takes to tailor a resume manually.'
  },
  {
    q: 'Is JobTick free to use?',
    a: 'Yes. JobTick offers a free tier that includes 3 resume tailorings per month, 10 application tracking slots, 2 resume uploads, 1 interview prep session per month, and unlimited access to the resume creator. For unlimited resume tailoring, unlimited application tracking with URL parsing, unlimited interview prep, Company Intelligence Briefings, and analytics, the Pro plan is $18/month or $12/month when billed quarterly.'
  },
  {
    q: 'How is JobTick different from Jobscan or Teal?',
    a: 'Most resume tools only score your resume and tell you what is missing. JobTick goes further by actually rewriting your resume to match the job description. You get a fully optimised, ready-to-submit resume with a side-by-side comparison, ATS score, and a detailed explanation of every change \u2014 not just a checklist of suggestions you have to implement yourself.'
  },
  {
    q: 'Who is JobTick designed for?',
    a: 'JobTick is built for anyone actively applying for jobs \u2014 including recent graduates entering the job market, professionals looking to switch careers, and experienced candidates who want to save time on applications. If you are applying to multiple roles and want every resume to be perfectly tailored without spending hours on each one, JobTick is for you.'
  },
  {
    q: 'How do I make my resume pass ATS screening?',
    a: 'To pass ATS screening, use a clean single-column format, include keywords from the job description naturally throughout your resume, use standard section headings, and avoid tables, images, or complex formatting. JobTick handles all of this automatically \u2014 analysing the job description and restructuring your resume to maximise ATS compatibility.'
  },
  {
    q: 'How do I tailor my resume for a job application?',
    a: 'Manually, you would read the job description, identify key skills and requirements, then rewrite your bullet points to emphasise relevant experience using the same language. This typically takes 30\u201345 minutes per application. With JobTick, you paste the job description and receive a fully tailored resume in under 60 seconds, with every change explained so you stay in control.'
  },
];

const ease = [0.16, 1, 0.3, 1];

function LandingPage() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [isQuarterly, setIsQuarterly] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const featureRefs = useRef([]);
  const [openFaqs, setOpenFaqs] = useState(new Set());

  const toggleFaq = (index) => {
    setOpenFaqs(prev => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  };

  // Scroll detection for sticky header
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Mouse parallax for background blobs
  useEffect(() => {
    const onMouseMove = (e) => {
      setMousePos({
        x: (e.clientX / window.innerWidth - 0.5) * 20,
        y: (e.clientY / window.innerHeight - 0.5) * 20,
      });
    };
    window.addEventListener('mousemove', onMouseMove);
    return () => window.removeEventListener('mousemove', onMouseMove);
  }, []);

  // IntersectionObserver for feature cards fade-in
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('visible');
          }
        });
      },
      { threshold: 0.1, rootMargin: '-50px' }
    );
    featureRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });
    return () => observer.disconnect();
  }, []);

  return (
    <div className="lp-root">
      {/* Background Parallax Blobs */}
      <motion.div
        className="lp-blob lp-blob-1"
        animate={{ x: mousePos.x * 2, y: mousePos.y * 2 }}
        transition={{ type: 'spring', stiffness: 50, damping: 20 }}
      />
      <motion.div
        className="lp-blob lp-blob-2"
        animate={{ x: -mousePos.x * 3, y: -mousePos.y * 3 }}
        transition={{ type: 'spring', stiffness: 50, damping: 20 }}
      />

      {/* Header */}
      <header className={`lp-header lp-header-animate${scrolled ? ' scrolled' : ''}`}>
        <div className="lp-header-inner">
          <div className="lp-header-left">
            <div className="lp-logo" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
              <img src="/logo.png" alt="JobTick" className="lp-logo-img" />
            </div>

            <nav className="lp-nav">
              <button onClick={() => window.scrollTo({ top: document.getElementById('about').getBoundingClientRect().top + window.scrollY + 20, behavior: 'smooth' })}>About</button>
              <button onClick={() => window.scrollTo({ top: document.getElementById('features').getBoundingClientRect().top + window.scrollY - 200, behavior: 'smooth' })}>Features</button>
              <button onClick={() => window.scrollTo({ top: document.getElementById('pricing').getBoundingClientRect().top + window.scrollY + 45, behavior: 'smooth' })}>Pricing</button>
            </nav>
          </div>

          <div className="lp-header-actions">
            <button className="lp-btn-ghost" onClick={() => navigate('/login')}>
              Log In
            </button>
            <button className="lp-btn-dark" onClick={() => navigate('/register')}>
              Sign Up
            </button>
          </div>
        </div>
      </header>

      <main className="lp-main">
        {/* Hero */}
        <section className="lp-hero">
          <motion.div
            className="lp-glass-card lp-hero-card"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease }}
          >
            <div className="lp-hero-glow" />

            <div className="lp-hero-content">
              <div className="lp-hero-text">
                <motion.h1
                  className="lp-hero-title"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2, duration: 0.8, ease }}
                >
                  Land the Next Role <br />
                  <span className="lp-hero-title-gradient">You Want.</span>
                </motion.h1>

                <motion.p
                  className="lp-hero-sub"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.4, duration: 0.8 }}
                >
                  Go from job description to tailored, ATS-optimised resume in seconds, not hours — injecting the right keywords, explaining every change, and keeping you in control. The <span className="lp-hero-sub-bold">AI-powered workspace</span> where every application is your best one.
                </motion.p>

                <motion.div
                  className="lp-hero-actions"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.6, duration: 0.8 }}
                >
                  <button className="lp-btn-start" onClick={() => navigate('/register')}>
                    Start Free <ArrowRightIcon />
                  </button>
                </motion.div>
              </div>

              <motion.div
                className="lp-hero-demo-wrap"
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.4, duration: 1, ease }}
              >
                <ResumeTailorDemo />
              </motion.div>
            </div>
          </motion.div>
        </section>

        {/* Workflow Section */}
        <section className="lp-workflow" id="about">
          <div className="lp-workflow-grid">
            <div className="lp-workflow-left">
              <p className="lp-workflow-eyebrow">Built to facilitate you</p>
              <h2 className="lp-workflow-heading">
                Everything connects.<br />Nothing slows you down.
              </h2>
              <ul className="lp-workflow-feats">
                <li><div className="lp-workflow-feat-icon"><DashboardIcon /></div><span>Never miss an opportunity again</span></li>
                <li><div className="lp-workflow-feat-icon"><BriefcaseIcon /></div><span>Job insights to find your match</span></li>
                <li><div className="lp-workflow-feat-icon"><LayersIcon /></div><span>Smart ATS resume building</span></li>
                <li><div className="lp-workflow-feat-icon"><ClipboardIcon /></div><span>Your entire pipeline here in one place</span></li>
              </ul>
            </div>
            <div className="lp-workflow-steps">
              <div className="lp-workflow-line" />
              {workflowSteps.map((step, idx) => (
                <motion.div
                  key={idx}
                  className="lp-workflow-step"
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, margin: '-100px' }}
                  transition={{ duration: 0.6, delay: idx * 0.15, ease: [0.16, 1, 0.3, 1] }}
                >
                  <div className="lp-workflow-step-num">{step.num}</div>
                  <div className="lp-workflow-step-card">
                    <h3>{step.title}</h3>
                    <p>{step.desc}</p>
                  </div>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* Feature Cards */}
        <section className="lp-features" id="features">
          <div className="lp-features-header">
            <h2 className="lp-features-title">Crafted for precision</h2>
            <p className="lp-features-sub">Everything you need, nothing you don't. Your unfair advantage.</p>
          </div>
          <div className="lp-features-grid">
            {featureCards.map((feat, i) => (
              <div
                key={i}
                ref={(el) => (featureRefs.current[i] = el)}
                className="lp-glass-card lp-feature-card lp-fade-in"
                style={{ transitionDelay: `${i * 0.1}s` }}
              >
                <div className="lp-feature-icon">
                  <feat.Icon />
                </div>
                <h3 className="lp-feature-title">{feat.title}</h3>
                <p className="lp-feature-desc">{feat.description}</p>
              </div>
            ))}
          </div>
        </section>
        {/* Pricing Section */}
        <section className="lp-pricing" id="pricing">
          <div className="lp-pricing-header">
            <motion.h2
              className="lp-pricing-title"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
            >
              Simple, transparent pricing.
            </motion.h2>
            <motion.p
              className="lp-pricing-sub"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.1 }}
            >
              Start free, upgrade when you're ready.
            </motion.p>
            <motion.div
              className="lp-pricing-toggle-wrap"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.2 }}
            >
              <div className="lp-pricing-toggle">
                <button
                  className={`lp-pricing-toggle-btn${!isQuarterly ? ' active' : ''}`}
                  onClick={() => setIsQuarterly(false)}
                >
                  Monthly
                </button>
                <button
                  className={`lp-pricing-toggle-btn lp-pricing-toggle-btn-quarterly${isQuarterly ? ' active' : ''}`}
                  onClick={() => setIsQuarterly(true)}
                >
                  Quarterly <span className="lp-pricing-discount">-33%</span>
                </button>
                <div
                  className="lp-pricing-toggle-pill"
                  style={{ transform: isQuarterly ? 'translateX(140px)' : 'translateX(0)' }}
                />
              </div>
            </motion.div>
          </div>

          <div className="lp-pricing-cards">
            <motion.div
              className="lp-pricing-card"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={{ y: -8, transition: { type: 'tween', duration: 0.25, ease: [0.16, 1, 0.3, 1] } }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, y: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
            >
              <h3 className="lp-pricing-plan-name">Free</h3>
              <div className="lp-pricing-price">
                <span className="lp-pricing-amount">$0</span>
              </div>
              <p className="lp-pricing-features-label">INCLUDED FEATURES</p>
              <ul className="lp-pricing-features">
                <li><CheckIcon /> 10 applications, manual only</li>
                <li><CheckIcon /> Resume creator (unlimited)</li>
                <li><CheckIcon /> 2 resume uploads</li>
                <li><CheckIcon /> 3 resume tailors / month</li>
                <li><CheckIcon /> ATS score + comparison (3 uses)</li>
                <li><CheckIcon /> 1 interview prep / month</li>
                <li><CheckIcon /> Engineering blogs (curated list)</li>
                <li><CheckIcon /> Daily Actions</li>
                <li><CheckIcon /> Email Templates</li>
                <li><CheckIcon /> PDF export</li>
              </ul>
              <button className="lp-pricing-btn-primary" onClick={() => navigate('/register')}>
                Get started
              </button>
            </motion.div>

            <motion.div
              className="lp-pricing-card lp-pricing-card-pro"
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              whileHover={{ y: -8, transition: { type: 'tween', duration: 0.25, ease: [0.16, 1, 0.3, 1] } }}
              viewport={{ once: true }}
              transition={{ duration: 0.6, delay: 0.1, y: { duration: 0.35, ease: [0.22, 1, 0.36, 1] } }}
            >
              <div className="lp-pricing-badge">Most popular</div>
              <h3 className="lp-pricing-plan-name">Pro</h3>
              <div className="lp-pricing-price">
                <span className="lp-pricing-amount">${isQuarterly ? '12' : '18'}</span>
                <span className="lp-pricing-period">/mo</span>
              </div>
              <p className="lp-pricing-features-label">EVERYTHING IN FREE, PLUS</p>
              <ul className="lp-pricing-features">
                <li><CheckIcon /> Unlimited applications + URL parsing</li>
                <li><CheckIcon /> Unlimited resume uploads</li>
                <li><CheckIcon /> Unlimited resume tailoring</li>
                <li><CheckIcon /> Unlimited ATS scores + comparison</li>
                <li><CheckIcon /> Unlimited interview prep</li>
                <li><CheckIcon /> Career gap analysis</li>
                <li><CheckIcon /> Company insights</li>
                <li><CheckIcon /> Sankey diagram analytics</li>
                <li><CheckIcon /> Conversion rate stats</li>
              </ul>
              <button className="lp-pricing-btn-primary" onClick={() => navigate(`/register?plan=pro&interval=${isQuarterly ? 'quarterly' : 'monthly'}`)}>
                Get started
              </button>
            </motion.div>
          </div>
        </section>

        {/* FAQ Section */}
        <section className="lp-faq" id="faq">
          <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            "@id": "https://jobtick.com/#faq",
            "mainEntity": faqItems.map(item => ({
              "@type": "Question",
              "name": item.q,
              "acceptedAnswer": {
                "@type": "Answer",
                "text": item.a
              }
            }))
          }) }} />
          <h2 className="lp-faq-title">Frequently asked questions</h2>
          <div className="lp-faq-list">
            {faqItems.map((item, index) => (
              <div key={index} className={`lp-faq-item${openFaqs.has(index) ? ' open' : ''}`}>
                <button className="lp-faq-question" onClick={() => toggleFaq(index)}>
                  <span className="lp-faq-question-text">{item.q}</span>
                  <span className="lp-faq-chevron"><ChevronIcon /></span>
                </button>
                <div className="lp-faq-answer">
                  <p className="lp-faq-answer-inner">{item.a}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </main>

    </div>
  );
}

export default LandingPage;
