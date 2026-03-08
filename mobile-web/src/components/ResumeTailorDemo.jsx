import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import './ResumeTailorDemo.css';

const stageVariants = {
  enter: { opacity: 0, y: 18 },
  center: { opacity: 1, y: 0, transition: { duration: 0.4, ease: [0.16, 1, 0.3, 1] } },
  exit: { opacity: 0, scale: 0.97, transition: { duration: 0.25 } },
};

const ResumeTailorDemo = () => {
  const [stage, setStage] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setStage((prev) => (prev + 1) % 5);
    }, 4000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="rtd-container">
      <div className="rtd-window">
        {/* Title bar */}
        <div className="rtd-titlebar">
          <div className="rtd-dots">
            <span className="rtd-dot rtd-dot-red" />
            <span className="rtd-dot rtd-dot-yellow" />
            <span className="rtd-dot rtd-dot-green" />
          </div>
          <span className="rtd-label">Resume Tailor Engine</span>
        </div>

        {/* Stage indicator */}
        <div className="rtd-stage-bar">
          {['Upload', 'Job URL', 'Analyse', 'Results', 'Done'].map((s, i) => (
            <div key={i} className={`rtd-stage-pill${stage === i ? ' active' : stage > i ? ' done' : ''}`}>
              {stage > i ? '✓ ' : ''}{s}
            </div>
          ))}
        </div>

        {/* Content area */}
        <div className="rtd-content">
          <AnimatePresence mode="wait">
            {/* ── Stage 0: Upload ── */}
            {stage === 0 && (
              <motion.div key="upload" variants={stageVariants} initial="enter" animate="center" exit="exit" className="rtd-stage">
                <div className="rtd-upload-box">
                  <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#8A8DFF" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" />
                  </svg>
                  <p className="rtd-upload-hint">Drop your resume here</p>
                  <motion.div className="rtd-file-pill" initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.9 }}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /></svg>
                    dummy_resume.pdf <span className="rtd-file-size">240 KB</span>
                  </motion.div>
                </div>
              </motion.div>
            )}

            {/* ── Stage 1: Job URL ── */}
            {stage === 1 && (
              <motion.div key="job" variants={stageVariants} initial="enter" animate="center" exit="exit" className="rtd-stage">
                <div className="rtd-input-group">
                  <label className="rtd-input-label">Target Job URL</label>
                  <div className="rtd-mock-input">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#8A8DFF" strokeWidth="2" strokeLinecap="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
                    <motion.span className="rtd-mock-url" initial={{ width: 0 }} animate={{ width: '100%' }} transition={{ duration: 2, ease: 'linear' }}>
                      https://google.com/jobs/search/software-engineer
                    </motion.span>
                    <motion.span className="rtd-cursor" animate={{ opacity: [0, 1] }} transition={{ repeat: Infinity, duration: 0.7 }}>|</motion.span>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ── Stage 2: Analysis ── */}
            {stage === 2 && (
              <motion.div key="analysis" variants={stageVariants} initial="enter" animate="center" exit="exit" className="rtd-stage">
                <div className="rtd-scan-wrap">
                  <motion.div className="rtd-scan-ring" animate={{ scale: [1, 1.15, 1], opacity: [0.4, 0.8, 0.4] }} transition={{ repeat: Infinity, duration: 2.2 }} />
                  <motion.div className="rtd-scan-ring rtd-scan-ring-2" animate={{ scale: [1, 1.3, 1], opacity: [0.2, 0.5, 0.2] }} transition={{ repeat: Infinity, duration: 2.2, delay: 0.4 }} />
                  <div className="rtd-scan-icon">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8A8DFF" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
                  </div>
                </div>
                <div className="rtd-analysis-log">
                  {[
                    { delay: 0.2, text: 'Extracting job keywords & requirements...' },
                    { delay: 1.0, text: 'Analysing ATS scoring criteria...' },
                    { delay: 1.8, text: 'Web-crawling company culture & values...' },
                    { delay: 2.6, text: 'Matching skills to role requirements...' },
                  ].map(({ delay, text }) => (
                    <motion.div key={text} className="rtd-log-line" initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay }}>
                      <span className="rtd-log-dot" />
                      {text}
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}

            {/* ── Stage 3: Diff + Scores ── */}
            {stage === 3 && (
              <motion.div key="diff" variants={stageVariants} initial="enter" animate="center" exit="exit" className="rtd-stage">
                <div className="rtd-scores-row">
                  <div className="rtd-score-block">
                    <div className="rtd-score-label">Original ATS</div>
                    <div className="rtd-score-bar-wrap">
                      <motion.div className="rtd-score-bar rtd-score-bar-bad" style={{ width: '45%' }} initial={{ width: 0 }} animate={{ width: '45%' }} transition={{ duration: 0.8, delay: 0.2 }} />
                    </div>
                    <div className="rtd-score-num rtd-score-num-bad">45%</div>
                  </div>
                  <div className="rtd-score-arrow">→</div>
                  <div className="rtd-score-block">
                    <div className="rtd-score-label">Tailored ATS</div>
                    <div className="rtd-score-bar-wrap">
                      <motion.div className="rtd-score-bar rtd-score-bar-good" initial={{ width: 0 }} animate={{ width: '98%' }} transition={{ duration: 0.9, delay: 0.5 }} />
                    </div>
                    <motion.div className="rtd-score-num rtd-score-num-good" initial={{ scale: 0.7 }} animate={{ scale: 1 }} transition={{ delay: 1.4, type: 'spring', stiffness: 300 }}>98%</motion.div>
                  </div>
                </div>
                <div className="rtd-diff-view">
                  <motion.div className="rtd-diff-line rtd-diff-removed" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.3 }}>
                    Designed and implemented complex features using modern frameworks
                  </motion.div>
                  <motion.div className="rtd-diff-line rtd-diff-added" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.6 }}>
                    + Architected scalable microservices using Go &amp; Kubernetes (GKE)
                  </motion.div>
                  <motion.div className="rtd-diff-line rtd-diff-added" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.9 }}>
                    + Reduced query latency by 40% via BigQuery optimisation
                  </motion.div>
                </div>
              </motion.div>
            )}

            {/* ── Stage 4: Complete ── */}
            {stage === 4 && (
              <motion.div key="complete" variants={stageVariants} initial="enter" animate="center" exit="exit" className="rtd-stage rtd-complete-stage">
                <motion.svg viewBox="0 0 52 52" width="64" height="64" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }}>
                  <motion.circle cx="26" cy="26" r="25" fill="none" stroke="#22c55e" strokeWidth="2"
                    initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6 }} />
                  <motion.path fill="none" stroke="#22c55e" strokeWidth="3" strokeLinecap="round" d="M14 27l8 8 16-16"
                    initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.5, delay: 0.5 }} />
                </motion.svg>
                <h3 className="rtd-complete-title">Resume Perfectly Tailored</h3>
                <p className="rtd-complete-sub">ATS score: <strong>45% → 98%</strong> · Readability: <strong>62% → 95%</strong></p>
                <button className="lp-btn-dark rtd-download-btn">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3" /></svg>
                  Download PDF
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
};

export default ResumeTailorDemo;
