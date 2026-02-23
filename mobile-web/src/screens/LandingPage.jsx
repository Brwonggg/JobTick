import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import '../styles/LandingPage.css';

// SVG Icons
const BriefcaseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="2" y="7" width="20" height="14" rx="2" ry="2"/>
    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>
  </svg>
);

const ArrowRightIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="5" y1="12" x2="19" y2="12"/>
    <polyline points="12 5 19 12 12 19"/>
  </svg>
);

const LayoutDashboardIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="9"/>
    <rect x="14" y="3" width="7" height="5"/>
    <rect x="14" y="12" width="7" height="9"/>
    <rect x="3" y="16" width="7" height="5"/>
  </svg>
);

const LayersIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="12 2 2 7 12 12 22 7 12 2"/>
    <polyline points="2 17 12 22 22 17"/>
    <polyline points="2 12 12 17 22 12"/>
  </svg>
);

const FocusIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3"/>
    <path d="M3 12h1M20 12h1M12 3v1M12 20v1"/>
    <path d="M5.6 5.6l.7.7M17.7 17.7l.7.7M17.7 6.3l-.7.7M6.3 17.7l-.7.7"/>
  </svg>
);

const featureCards = [
  {
    title: 'Smart Tracker',
    description: 'Visualize every application with status lanes and clear actions.',
    Icon: LayoutDashboardIcon,
  },
  {
    title: 'Tailor Effortlessly',
    description: 'Customize templates for each company – fast. No friction.',
    Icon: LayersIcon,
  },
  {
    title: 'Stay Focused',
    description: 'Smooth transitions, no clutter. Your serene productivity zone.',
    Icon: FocusIcon,
  },
];

const ease = [0.16, 1, 0.3, 1];

function LandingPage() {
  const navigate = useNavigate();
  const [scrolled, setScrolled] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const featureRefs = useRef([]);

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
          <div className="lp-logo" onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}>
            <div className="lp-logo-icon">
              <BriefcaseIcon />
            </div>
            <span className="lp-logo-name">JobTailor</span>
          </div>

          <nav className="lp-nav">
            <a href="#about">About</a>
            <a href="#features">Features</a>
            <a href="#pricing">Pricing</a>
          </nav>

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
        <section className="lp-hero" id="about">
          <motion.div
            className="lp-glass-card lp-hero-card"
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease }}
          >
            <div className="lp-hero-glow" />

            <motion.h1
              className="lp-hero-title"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2, duration: 0.8, ease }}
            >
              Land your next role <br />
              <span className="lp-hero-title-gradient">beautifully.</span>
            </motion.h1>

            <motion.p
              className="lp-hero-sub"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.4, duration: 0.8 }}
            >
              Track your job hunt, tailor your applications, and stay calm doing it.
              A workspace designed for peace in progress.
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
              <span className="lp-hero-note">Complete your setup to unlock your theme.</span>
            </motion.div>
          </motion.div>
        </section>

        {/* Dashboard Preview */}
        <section className="lp-preview-section">
          <motion.div
            className="lp-glass-card lp-preview-panel"
            initial={{ opacity: 0, rotateX: 10, y: 100 }}
            whileInView={{ opacity: 1, rotateX: 0, y: 0 }}
            viewport={{ once: true, margin: '-100px' }}
            transition={{ duration: 1, ease }}
          >
            <div className="lp-preview-inner">
              {/* Sidebar */}
              <div className="lp-preview-sidebar">
                <div className="lp-preview-sidebar-title" />
                {[...Array(5)].map((_, i) => (
                  <div key={i} className="lp-preview-sidebar-item" />
                ))}
              </div>
              {/* Main Content */}
              <div className="lp-preview-main">
                <div className="lp-preview-toolbar">
                  <div className="lp-preview-toolbar-title" />
                  <div className="lp-preview-toolbar-btn" />
                </div>
                <div className="lp-preview-kanban">
                  {[...Array(3)].map((_, i) => (
                    <div key={i} className="lp-preview-col">
                      <div className="lp-preview-col-label" />
                      <div className="lp-preview-card">
                        <div className="lp-preview-card-line" style={{ width: '64px' }} />
                      </div>
                      {i === 0 && (
                        <div className="lp-preview-card">
                          <div className="lp-preview-card-line" style={{ width: '80px' }} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className="lp-preview-gradient" />
          </motion.div>
        </section>

        {/* Feature Cards */}
        <section className="lp-features" id="features">
          <div className="lp-features-header">
            <h2 className="lp-features-title">Crafted for flow</h2>
            <p className="lp-features-sub">Everything you need, nothing you don't. A quiet workspace.</p>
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
      </main>

      {/* Footer */}
      <footer className="lp-footer">
        <div className="lp-footer-inner">
          <div className="lp-footer-logo">
            <BriefcaseIcon />
            <span className="lp-footer-logo-text">JobTailor</span>
          </div>
          <div className="lp-footer-links">
            <a href="#">Privacy</a>
            <a href="#">Terms</a>
            <a href="#">Twitter</a>
          </div>
          <p className="lp-footer-copy">Made with intention · Built for flow.</p>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
