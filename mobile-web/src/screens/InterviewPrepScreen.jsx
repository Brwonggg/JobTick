import { useState, useMemo, useEffect } from 'react';
import { useQuery, useAction } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useSubscription } from '../hooks/useSubscription';
import UpgradePrompt from '../components/UpgradePrompt';

const CATEGORY_LABELS = {
  behavioral: 'Behavioral',
  situational: 'Situational',
  tough: 'Tough / Tricky',
  technical_culture: 'Technical & Culture',
};

const SEVERITY_COLORS = {
  low: '#3b82f6',
  medium: '#f59e0b',
  high: '#ef4444',
};

const PREP_TIPS = [
  'Analyzing your resume for red flags...',
  'Identifying potential tough questions...',
  'Crafting personalized behavioral questions...',
  'Preparing STAR method hints for each question...',
  'Researching common interview patterns...',
  'Building questions for you to ask them...',
  'Finalizing your interview prep package...',
];

function InterviewPrepScreen() {
  const { canInterviewPrep, isPremium, usage } = useSubscription();
  const resumesQuery = useQuery(api.resumes.list);
  const applicationsQuery = useQuery(api.applications.list);
  const allJobsQuery = useQuery(api.jobs.list, { limit: 100 });

  const resumes = resumesQuery ?? [];
  const applications = applicationsQuery ?? [];
  const allJobs = allJobsQuery ?? [];

  const generatePrep = useAction(api.interviewPrepActions.generate);

  const [selectedResumeId, setSelectedResumeId] = useState(null);
  const [selectedJobId, setSelectedJobId] = useState(null);
  const [generating, setGenerating] = useState(false);
  const [prepData, setPrepData] = useState(null);
  const [activeTab, setActiveTab] = useState('red_flags');
  const [error, setError] = useState(null);
  const [prepTip, setPrepTip] = useState(0);
  const [prepTipAnim, setPrepTipAnim] = useState('');

  const masterResume = resumes.find(r => r.isMaster);
  const effectiveResumeId = selectedResumeId || masterResume?._id;

  const interviewJobs = useMemo(() => {
    return applications
      .filter(a => ['interview_scheduled', 'interviewed'].includes(a.status))
      .map(a => allJobs.find(j => j._id === a.jobId))
      .filter(Boolean);
  }, [applications, allJobs]);

  const selectedJob = allJobs.find(j => j._id === selectedJobId);

  useEffect(() => {
    if (!generating) { setPrepTip(0); setPrepTipAnim(''); return; }
    let tipIndex = 0;
    const tipInterval = setInterval(() => {
      tipIndex = (tipIndex + 1) % PREP_TIPS.length;
      setPrepTipAnim('exiting');
      setTimeout(() => { setPrepTip(tipIndex); setPrepTipAnim('entering'); }, 300);
    }, 2500);
    return () => clearInterval(tipInterval);
  }, [generating]);

  const handleGenerate = async () => {
    if (!effectiveResumeId) return;
    setGenerating(true);
    setError(null);
    try {
      const result = await generatePrep({
        resumeId: effectiveResumeId,
        jobId: selectedJobId || undefined,
      });
      setPrepData(result);
      setActiveTab('red_flags');
    } catch (err) {
      const msg = err.message || 'Failed to generate prep. Please try again.';
      setError(msg.toLowerCase().includes('rate') || msg.toLowerCase().includes('too many')
        ? 'You\'ve generated prep too many times recently. Please wait a moment and try again.'
        : msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleBack = () => {
    setPrepData(null);
    setError(null);
  };

  const loading = resumesQuery === undefined;

  if (loading) {
    return (
      <div className="screen">
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading...</p>
        </div>
      </div>
    );
  }

  // No resume state
  if (resumes.length === 0) {
    return (
      <div className="screen">
        <h1 className="page-title">Interview Prep</h1>
        <div className="card" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <p style={{ color: 'var(--text-muted)', margin: 0 }}>
            Create or upload a resume first to get personalized interview prep.
          </p>
        </div>
      </div>
    );
  }

  // Results view
  if (prepData) {
    return (
      <div className="screen">
        <h1 className="page-title">Interview Prep</h1>
        {selectedJob && (
          <p className="page-subtitle">
            Prepping for <strong>{selectedJob.title}</strong> at <strong>{selectedJob.company}</strong>
          </p>
        )}

        <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
          <button className="btn btn-outline" onClick={handleBack} style={{ fontSize: '13px', gap: '6px' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>
            New Prep
          </button>
          <button
            className="btn btn-primary"
            onClick={handleGenerate}
            disabled={generating}
            style={{ fontSize: '13px', gap: '6px' }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M23 4v6h-6"/><path d="M1 20v-6h6"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>
            {generating ? 'Regenerating...' : 'Regenerate'}
          </button>
        </div>

        {/* Tab bar */}
        <div className="prep-tab-bar">
          <button
            className={`prep-tab ${activeTab === 'red_flags' ? 'active' : ''}`}
            onClick={() => setActiveTab('red_flags')}
          >
            Red Flags {prepData.resume_red_flags?.length > 0 && `(${prepData.resume_red_flags.length})`}
          </button>
          <button
            className={`prep-tab ${activeTab === 'questions' ? 'active' : ''}`}
            onClick={() => setActiveTab('questions')}
          >
            Questions ({prepData.personalized_questions?.length || 0})
          </button>
          <button
            className={`prep-tab ${activeTab === 'ask_them' ? 'active' : ''}`}
            onClick={() => setActiveTab('ask_them')}
          >
            Ask Them ({prepData.questions_to_ask?.length || 0})
          </button>
        </div>

        {/* Red Flags */}
        {activeTab === 'red_flags' && (
          <div className="prep-results-section">
            {(!prepData.resume_red_flags || prepData.resume_red_flags.length === 0) ? (
              <div className="card" style={{ textAlign: 'center', padding: '32px 24px' }}>
                <p style={{ color: 'var(--text-muted)', margin: 0 }}>
                  No red flags detected in your resume. Nice work!
                </p>
              </div>
            ) : (
              prepData.resume_red_flags.map((flag, i) => (
                <div key={i} className="card prep-flag-card">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                    <span
                      className="prep-severity-badge"
                      style={{ background: SEVERITY_COLORS[flag.severity] || SEVERITY_COLORS.medium }}
                    >
                      {flag.severity}
                    </span>
                    <span style={{ fontWeight: 600, fontSize: '14px' }}>{flag.flag}</span>
                  </div>
                  <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: 0, lineHeight: '1.5' }}>
                    <strong>How to address:</strong> {flag.suggested_response}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {/* Personalized Questions */}
        {activeTab === 'questions' && (
          <div className="prep-results-section">
            <StarReference />
            {Object.entries(CATEGORY_LABELS).map(([key, label]) => {
              const questions = (prepData.personalized_questions || []).filter(q => q.category === key);
              if (questions.length === 0) return null;
              return (
                <div key={key}>
                  <div className="prep-category-label">{label}</div>
                  {questions.map((q, i) => (
                    <QuestionCard key={`${key}-${i}`} question={q} />
                  ))}
                </div>
              );
            })}
          </div>
        )}

        {/* Questions to Ask */}
        {activeTab === 'ask_them' && (
          <div className="prep-results-section">
            {['general', 'role_specific', 'company_specific'].map(cat => {
              const questions = (prepData.questions_to_ask || []).filter(q => q.category === cat);
              if (questions.length === 0) return null;
              const label = cat === 'general' ? 'General' : cat === 'role_specific' ? 'Role-Specific' : 'Company-Specific';
              return (
                <div key={cat}>
                  <div className="prep-category-label">{label}</div>
                  {questions.map((q, i) => (
                    <div key={i} className="card prep-question-card">
                      <div style={{ fontWeight: 600, fontSize: '14px', marginBottom: '6px' }}>{q.question}</div>
                      <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: 0, lineHeight: '1.5' }}>
                        <strong>Why it's good:</strong> {q.why_its_good}
                      </p>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  // Generating loading screen
  if (generating) {
    return (
      <div className="screen">
        <div className="tailor-loading">
          <div className="spinner" style={{ width: '48px', height: '48px', borderWidth: '4px' }}></div>
          <p className="tailor-loading-title">Preparing your interview prep...</p>
          <div className="tailor-tip-container">
            <p className={`tailor-tip-text ${prepTipAnim}`}>{PREP_TIPS[prepTip]}</p>
          </div>
          <div className="tailor-loading-progress">
            {PREP_TIPS.map((_, i) => (
              <div key={i} className={`tailor-progress-dot ${i <= prepTip ? 'active' : ''}`} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Setup view
  return (
    <div className="screen">
      <h1 className="page-title">Interview Prep</h1>
      <p className="page-subtitle">
        AI-powered prep personalized to your resume and target jobs.
      </p>

      {/* Resume selector */}
      <div className="card" style={{ padding: '16px 20px' }}>
        <div className="prep-category-label" style={{ marginBottom: '8px' }}>Resume</div>
        <select
          className="prep-select"
          value={effectiveResumeId || ''}
          onChange={(e) => setSelectedResumeId(e.target.value || null)}
        >
          {resumes.map(r => (
            <option key={r._id} value={r._id}>
              {r.title}{r.isMaster ? ' (Master)' : ''}
            </option>
          ))}
        </select>
      </div>

      {/* Job selector */}
      {interviewJobs.length > 0 && (
        <div className="card" style={{ padding: '16px 20px', marginTop: '12px' }}>
          <div className="prep-category-label" style={{ marginBottom: '8px' }}>Target Job (optional)</div>
          <select
            className="prep-select"
            value={selectedJobId || ''}
            onChange={(e) => setSelectedJobId(e.target.value || null)}
          >
            <option value="">General prep (no specific job)</option>
            {interviewJobs.map(j => (
              <option key={j._id} value={j._id}>
                {j.title} at {j.company}
              </option>
            ))}
          </select>
        </div>
      )}

      {error && (
        <div style={{ color: '#ef4444', fontSize: '13px', marginTop: '12px' }}>{error}</div>
      )}

      {!isPremium && (
        <div style={{ marginTop: '12px' }}>
          <UpgradePrompt
            feature="interview preps"
            remaining={usage?.interviewPrep?.remaining}
            limit={usage?.interviewPrep?.limit}
            compact
          />
        </div>
      )}

      <button
        className="btn btn-primary"
        style={{ marginTop: '16px', width: '100%' }}
        onClick={handleGenerate}
        disabled={generating || !effectiveResumeId || !canInterviewPrep}
      >
        {generating ? 'Generating prep...' : 'Generate Interview Prep'}
      </button>

      <StarReference />
    </div>
  );
}

function StarReference() {
  return (
    <div className="card prep-star-reference" style={{ marginTop: '16px', padding: '16px 20px' }}>
      <div className="prep-category-label" style={{ marginBottom: '10px' }}>STAR Method</div>
      <div className="prep-star-grid">
        <div><strong>S</strong> — Situation: Set the scene and context</div>
        <div><strong>T</strong> — Task: Describe your responsibility</div>
        <div><strong>A</strong> — Action: Explain what you did specifically</div>
        <div><strong>R</strong> — Result: Share the outcome with metrics</div>
      </div>
    </div>
  );
}

function QuestionCard({ question }) {
  // Key on question text so drafts survive regeneration without colliding
  const questionHash = question.question.slice(0, 60).replace(/[^a-zA-Z0-9]/g, '');
  const storageKey = `jobtailor-star-${questionHash}`;
  const [draft, setDraft] = useState(() => {
    try { return localStorage.getItem(storageKey) || ''; } catch { return ''; }
  });
  const [expanded, setExpanded] = useState(false);

  const handleDraftChange = (value) => {
    setDraft(value);
    try { localStorage.setItem(storageKey, value); } catch {}
  };

  return (
    <div className="card prep-question-card">
      <div style={{ fontWeight: 600, fontSize: '14px', marginBottom: '6px' }}>{question.question}</div>
      <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '0 0 4px', lineHeight: '1.5' }}>
        <strong>Why they ask:</strong> {question.why_they_ask}
      </p>
      <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '0 0 8px', lineHeight: '1.5' }}>
        <strong>STAR hint:</strong> {question.star_hint}
      </p>
      <button
        className="btn btn-secondary"
        style={{ fontSize: '12px', padding: '4px 10px' }}
        onClick={() => setExpanded(!expanded)}
      >
        {expanded ? 'Hide notepad' : 'Draft response'}
      </button>
      {expanded && (
        <textarea
          className="prep-star-textarea"
          placeholder="Draft your STAR response here..."
          value={draft}
          onChange={(e) => handleDraftChange(e.target.value)}
          rows={5}
        />
      )}
    </div>
  );
}

export default InterviewPrepScreen;
