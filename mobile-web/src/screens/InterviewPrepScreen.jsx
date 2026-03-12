import { useState, useMemo, useEffect } from 'react';
import { useQuery, useAction, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useSubscription } from '../hooks/useSubscription';
import UpgradePrompt from '../components/UpgradePrompt';
import SuggestionCard from '../components/SuggestionCard';
import { QUESTION_BANK } from '../data/interviewQuestions';

const CATEGORY_LABELS = {
  behavioral: 'Behavioral',
  situational: 'Situational',
  tough: 'Tough / Tricky',
  technical_culture: 'Technical & Culture',
};

const FIXED_ASK_QUESTIONS = [
  {
    category: 'general',
    question: 'What are the biggest challenges the team is currently facing?',
    why_its_good: 'This question demonstrates your proactive approach and interest in contributing to solutions.',
  },
  {
    category: 'role_specific',
    question: 'Can you describe the types of projects I would be working on if I were hired?',
    why_its_good: 'This helps you gauge if the role aligns with your skills and interests.',
  },
  {
    category: 'role_specific',
    question: 'In your eyes, what would a high achiever of this role look like or what would they be doing?',
    why_its_good: 'Shows you\'re already thinking about excelling, not just meeting expectations.',
  },
  {
    category: 'role_specific',
    question: 'Let\'s say I do get the job, in a year\'s time, what would I have done to make you say that you made the right choice?',
    why_its_good: 'Demonstrates forward-thinking commitment and a results-oriented mindset.',
  },
  {
    category: 'company_specific',
    question: 'How does the company support professional development for its employees?',
    why_its_good: 'This indicates your commitment to growth and helps you assess the company culture.',
  },
  {
    category: 'company_specific',
    question: 'What are the company\'s goals for the next few years, and how does this role contribute to those goals?',
    why_its_good: 'This question shows your interest in the company\'s future and your desire to be a part of it.',
  },
];

const PREP_TIPS = [
  'Analyzing your resume for red flags...',
  'Identifying potential tough questions...',
  'Crafting personalized behavioral questions...',
  'Preparing STAR method hints for each question...',
  'Researching common interview patterns...',
  'Building questions for you to ask them...',
  'Finalizing your interview prep package...',
];

const STORAGE_KEY = 'jobtailor-interview-prep';

function loadSaved() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch { return {}; }
}

function InterviewPrepScreen() {
  const { canInterviewPrep, canInterviewCoach, isPremium, usage } = useSubscription();
  const resumesQuery = useQuery(api.resumes.list);
  const applicationsQuery = useQuery(api.applications.list);
  const allJobsQuery = useQuery(api.jobs.list, { limit: 100 });

  const resumes = resumesQuery ?? [];
  const applications = applicationsQuery ?? [];
  const allJobs = allJobsQuery ?? [];

  const generatePrep = useAction(api.interviewPrepActions.generate);
  const assessResponse = useAction(api.interviewCoachActions.assessResponse);
  const savedScripts = useQuery(api.interviewScripts.list);
  const saveScript = useMutation(api.interviewScripts.save);
  const removeScript = useMutation(api.interviewScripts.remove);

  const [saved] = useState(loadSaved);
  const [selectedResumeId, setSelectedResumeId] = useState(saved.selectedResumeId ?? null);
  const [selectedJobId, setSelectedJobId] = useState(saved.selectedJobId ?? null);
  const [generating, setGenerating] = useState(false);
  const [prepData, setPrepData] = useState(saved.prepData ?? null);
  const [activeTab, setActiveTab] = useState(saved.activeTab ?? 'coach');
  const [error, setError] = useState(null);
  const [prepTip, setPrepTip] = useState(0);
  const [prepTipAnim, setPrepTipAnim] = useState('');

  // Coach state
  const [coachQuestion, setCoachQuestion] = useState(saved.coachQuestion ?? null);
  const [coachResponse, setCoachResponse] = useState(saved.coachResponse ?? '');
  const [coachAssessment, setCoachAssessment] = useState(saved.coachAssessment ?? null);
  const [coachLoading, setCoachLoading] = useState(false);
  const [coachDecisions, setCoachDecisions] = useState(saved.coachDecisions ?? {});
  const [coachView, setCoachView] = useState(saved.coachView ?? 'pick'); // 'pick' | 'write' | 'results' | 'scripts'

  // Persist state to sessionStorage
  useEffect(() => {
    if (generating) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
        prepData, activeTab, coachView, coachQuestion, coachResponse,
        coachAssessment, coachDecisions, selectedResumeId, selectedJobId,
      }));
    } catch {}
  }, [prepData, activeTab, coachView, coachQuestion, coachResponse, coachAssessment, coachDecisions, selectedResumeId, selectedJobId, generating]);

  // Flashcard state
  const [flashcardMode, setFlashcardMode] = useState(false);
  const [flashcardIndex, setFlashcardIndex] = useState(0);
  const [flashcardFlipped, setFlashcardFlipped] = useState(false);

  const masterResume = resumes.find(r => r.isMaster);
  const effectiveResumeId = selectedResumeId || masterResume?._id || resumes[0]?._id;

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
      setActiveTab('coach');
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
    setCoachQuestion(null);
    setCoachResponse('');
    setCoachAssessment(null);
    setCoachDecisions({});
    setCoachView('pick');
    try { sessionStorage.removeItem(STORAGE_KEY); } catch {}
  };

  // Coach handlers
  const handleAssess = async () => {
    if (!coachResponse.trim() || !coachQuestion) return;
    setCoachLoading(true);
    setCoachAssessment(null);
    setCoachDecisions({});
    setError(null);
    try {
      const result = await assessResponse({
        question: coachQuestion.question,
        response: coachResponse,
        category: coachQuestion.category,
        resumeId: effectiveResumeId || undefined,
        jobId: selectedJobId || undefined,
      });
      setCoachAssessment(result);
      setCoachView('results');
    } catch (err) {
      setError(err.message || 'Failed to assess response.');
    } finally {
      setCoachLoading(false);
    }
  };

  const handleSaveScript = async () => {
    if (!coachQuestion || !coachAssessment) return;
    const hasAccepted = Object.values(coachDecisions).includes('accepted');
    try {
      await saveScript({
        question: coachQuestion.question,
        category: coachQuestion.category || 'behavioral',
        originalResponse: coachResponse,
        improvedResponse: hasAccepted ? coachAssessment.improved_full_response : undefined,
        assessment: coachAssessment,
        jobId: selectedJobId || undefined,
      });
      setCoachView('scripts');
    } catch (err) {
      setError(err.message || 'Failed to save script.');
    }
  };

  const handleCoachAccept = (suggestion) => {
    setCoachDecisions(prev => ({ ...prev, [suggestion.section]: 'accepted' }));
  };

  const handleCoachReject = (suggestion) => {
    setCoachDecisions(prev => ({ ...prev, [suggestion.section]: 'rejected' }));
  };

  const resetCoach = () => {
    setCoachQuestion(null);
    setCoachResponse('');
    setCoachAssessment(null);
    setCoachDecisions({});
    setCoachView('pick');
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

  // Loading overlay helper
  const loadingOverlay = (show, title, subtitle) => show ? (
    <div className="upload-loading-overlay">
      <div className="upload-loading-content">
        <div className="spinner" style={{ width: '40px', height: '40px' }}></div>
        <p className="upload-loading-title">{title}</p>
        <p className="upload-loading-sub">{subtitle}</p>
      </div>
    </div>
  ) : null;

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
            className={`prep-tab ${activeTab === 'coach' ? 'active' : ''}`}
            onClick={() => { setActiveTab('coach'); setError(null); }}
          >
            Coach
          </button>
          <button
            className={`prep-tab ${activeTab === 'ask_them' ? 'active' : ''}`}
            onClick={() => setActiveTab('ask_them')}
          >
            Ask Them ({FIXED_ASK_QUESTIONS.length})
          </button>
        </div>

        {/* Questions to Ask */}
        {activeTab === 'ask_them' && (
          <div className="prep-results-section">
            {['general', 'role_specific', 'company_specific'].map(cat => {
              const questions = FIXED_ASK_QUESTIONS.filter(q => q.category === cat);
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

        {/* Coach - Question Picker */}
        {activeTab === 'coach' && coachView === 'pick' && (
          <div className="prep-results-section">
            {(savedScripts || []).length > 0 && (
              <button className="btn btn-outline" style={{ fontSize: '13px', marginBottom: '8px' }}
                onClick={() => setCoachView('scripts')}>
                View Saved Scripts ({savedScripts.length})
              </button>
            )}

            {Object.entries(CATEGORY_LABELS).map(([key, label]) => {
              const bankQs = QUESTION_BANK.filter(q => q.category === key);
              const genQs = (prepData?.personalized_questions || []).filter(q => q.category === key);
              const seen = new Set();
              const unique = [...genQs, ...bankQs].filter(q => {
                const k = q.question.toLowerCase().trim();
                if (seen.has(k)) return false;
                seen.add(k);
                return true;
              });
              if (unique.length === 0) return null;
              return (
                <div key={key}>
                  <div className="prep-category-label">{label}</div>
                  {unique.map((q, i) => (
                    <div key={i} className="card prep-question-card" style={{ cursor: 'pointer' }}
                      onClick={() => { setCoachQuestion(q); setCoachView('write'); setError(null); }}>
                      <div style={{ fontWeight: 600, fontSize: '14px' }}>{q.question}</div>
                      <p style={{ color: 'var(--text-muted)', fontSize: '12px', margin: '4px 0 0' }}>
                        {q.why_they_ask}
                      </p>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        )}

        {/* Coach - Write Response */}
        {activeTab === 'coach' && coachView === 'write' && coachQuestion && (
          <div className="prep-results-section">
            <button className="btn btn-outline" style={{ fontSize: '13px', alignSelf: 'flex-start' }}
              onClick={() => setCoachView('pick')}>
              &larr; Back to questions
            </button>

            <div className="card" style={{ padding: '16px 20px' }}>
              <div style={{ fontWeight: 600, fontSize: '15px', marginBottom: '8px' }}>{coachQuestion.question}</div>
              <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '0 0 4px', lineHeight: '1.5' }}>
                <strong>Why they ask:</strong> {coachQuestion.why_they_ask}
              </p>
              {coachQuestion.star_hint && (
                <p style={{ color: 'var(--text-muted)', fontSize: '13px', margin: '0', lineHeight: '1.5' }}>
                  <strong>STAR hint:</strong> {coachQuestion.star_hint}
                </p>
              )}
            </div>

            <textarea
              className="premium-textarea"
              placeholder="Type your answer here... Try to use the STAR method (Situation, Task, Action, Result)."
              value={coachResponse}
              onChange={(e) => setCoachResponse(e.target.value)}
              rows={8}
              style={{ marginTop: '12px' }}
            />

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px', color: 'var(--text-muted)' }}>
              <span>{coachResponse.split(/\s+/).filter(Boolean).length} words</span>
              <span>Aim for 150-225 words (60-90 sec)</span>
            </div>

            {error && <div style={{ color: '#ef4444', fontSize: '13px' }}>{error}</div>}

            <button
              className="btn btn-primary"
              style={{ width: '100%', marginTop: '8px' }}
              onClick={handleAssess}
              disabled={coachLoading || coachResponse.trim().length < 20 || !canInterviewCoach}
            >
              {coachLoading ? 'Analyzing your response...' : 'Get AI Assessment'}
            </button>

            {!isPremium && (
              <div style={{ marginTop: '8px' }}>
                <UpgradePrompt feature="interview coaching" remaining={usage?.interviewCoach?.remaining} limit={usage?.interviewCoach?.limit} compact />
              </div>
            )}

            {loadingOverlay(coachLoading, 'Analyzing Your Response', 'Our AI coach is reviewing your answer...')}
          </div>
        )}

        {/* Coach - Assessment Results */}
        {activeTab === 'coach' && coachView === 'results' && coachAssessment && (
          <div className="prep-results-section">
            <div style={{ display: 'flex', gap: '8px' }}>
              <button className="btn btn-outline" style={{ fontSize: '13px' }} onClick={resetCoach}>
                &larr; New Question
              </button>
              <button className="btn btn-outline" style={{ fontSize: '13px' }}
                onClick={() => { setCoachAssessment(null); setCoachDecisions({}); setCoachView('write'); }}>
                Revise & Retry
              </button>
            </div>

            {/* Overall Score */}
            <div className="card" style={{ padding: '16px 20px', textAlign: 'center' }}>
              <div style={{ fontSize: '36px', fontWeight: 700, color: coachAssessment.overall_score >= 7 ? '#059669' : coachAssessment.overall_score >= 5 ? '#f59e0b' : '#ef4444' }}>
                {coachAssessment.overall_score}/10
              </div>
              <div style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
                {coachAssessment.word_count} words &middot; ~{Math.round((coachAssessment.estimated_duration_seconds || 0) / 6) / 10} min
                {coachAssessment.framework_detected && coachAssessment.framework_detected !== 'none'
                  ? ` \u00B7 ${coachAssessment.framework_detected} detected`
                  : ' \u00B7 No framework detected'}
              </div>
            </div>

            {/* Criteria Scores */}
            <div className="card" style={{ padding: '16px 20px' }}>
              <div className="prep-category-label" style={{ marginTop: 0 }}>Assessment Breakdown</div>
              {Object.entries(coachAssessment.criteria_scores || {}).map(([key, val]) => (
                <div key={key} style={{ marginBottom: '10px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 600, marginBottom: '2px' }}>
                    <span style={{ textTransform: 'capitalize' }}>{key.replace(/_/g, ' ')}</span>
                    <span style={{ color: val.score >= 7 ? '#059669' : val.score >= 5 ? '#f59e0b' : '#ef4444' }}>{val.score}/10</span>
                  </div>
                  <p style={{ fontSize: '12px', color: 'var(--text-muted)', margin: 0, lineHeight: '1.4' }}>{val.feedback}</p>
                </div>
              ))}
            </div>

            {/* Red Flags */}
            {coachAssessment.red_flags?.length > 0 && (
              <div className="card" style={{ padding: '16px 20px', borderLeft: '3px solid #ef4444' }}>
                <div className="prep-category-label" style={{ marginTop: 0, color: '#ef4444' }}>Issues Found</div>
                {coachAssessment.red_flags.map((flag, i) => (
                  <div key={i} style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '6px', lineHeight: '1.5' }}>
                    &bull; {flag}
                  </div>
                ))}
              </div>
            )}

            {/* Suggestions via SuggestionCard */}
            {coachAssessment.suggestions?.length > 0 && (
              <div>
                <div className="prep-category-label">Improvement Suggestions</div>
                {coachAssessment.suggestions.map((s, i) => (
                  <SuggestionCard
                    key={i}
                    suggestion={s}
                    onAccept={handleCoachAccept}
                    onReject={handleCoachReject}
                    disabled={false}
                    decision={coachDecisions[s.section]}
                  />
                ))}
              </div>
            )}

            {error && <div style={{ color: '#ef4444', fontSize: '13px' }}>{error}</div>}

            <button className="btn btn-primary" style={{ width: '100%' }} onClick={handleSaveScript}>
              Save to Scripts
            </button>
          </div>
        )}

        {/* Coach - Saved Scripts */}
        {activeTab === 'coach' && coachView === 'scripts' && (
          <div className="prep-results-section">
            <button className="btn btn-outline" style={{ fontSize: '13px', alignSelf: 'flex-start' }}
              onClick={() => setCoachView('pick')}>
              &larr; Back to questions
            </button>

            <div className="prep-category-label">Your Saved Scripts</div>

            {(!savedScripts || savedScripts.length === 0) ? (
              <div className="card" style={{ textAlign: 'center', padding: '32px' }}>
                <p style={{ color: 'var(--text-muted)', margin: 0 }}>
                  No saved scripts yet. Practice a question and save your polished answer!
                </p>
              </div>
            ) : (
              savedScripts.map((script) => (
                <ScriptCard key={script._id} script={script} onDelete={() => removeScript({ id: script._id })} />
              ))
            )}
          </div>
        )}
      </div>
    );
  }

  // Flashcard view
  if (flashcardMode && savedScripts?.length > 0) {
    const script = savedScripts[flashcardIndex];
    const answer = script.improvedResponse || script.originalResponse;
    return (
      <div className="screen">
        <h1 className="page-title">Flashcards</h1>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
          <button className="btn btn-outline" style={{ fontSize: '13px' }}
            onClick={() => { setFlashcardMode(false); setFlashcardIndex(0); setFlashcardFlipped(false); }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>
            Back
          </button>
          <span style={{ fontSize: '13px', color: 'var(--text-muted)' }}>
            {flashcardIndex + 1} / {savedScripts.length}
          </span>
        </div>

        <div className="flashcard-perspective">
          <div
            className={`flashcard flashcard-premium ${flashcardFlipped ? 'flipped' : ''}`}
            onClick={() => setFlashcardFlipped(!flashcardFlipped)}
          >
            <div className="flashcard-face flashcard-front">
              <div style={{ display: 'flex', gap: '6px', marginBottom: '12px' }}>
                <span className="prep-severity-badge" style={{ background: '#6366f1', textTransform: 'capitalize' }}>
                  {CATEGORY_LABELS[script.category] || script.category}
                </span>
                {script.assessment?.overall_score && (
                  <span className="prep-severity-badge" style={{
                    background: script.assessment.overall_score >= 7 ? '#059669' : script.assessment.overall_score >= 5 ? '#f59e0b' : '#ef4444',
                  }}>
                    {script.assessment.overall_score}/10
                  </span>
                )}
              </div>
              <div style={{ fontSize: '16px', fontWeight: 600, lineHeight: '1.5', flex: 1 }}>
                {script.question}
              </div>
              <div className="flashcard-flip-hint">
                <span>Tap to reveal answer</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 3 21 3 21 9"/><path d="M21 3l-7 7"/><polyline points="9 21 3 21 3 15"/><path d="M3 21l7-7"/></svg>
              </div>
            </div>
            <div className="flashcard-face flashcard-back">
              <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                Your Script
              </div>
              <div style={{ fontSize: '13px', lineHeight: '1.7', whiteSpace: 'pre-wrap', overflow: 'auto', flex: 1 }}>
                {answer}
              </div>
              <div className="flashcard-flip-hint">
                <span>Tap to see question</span>
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 3 21 3 21 9"/><path d="M21 3l-7 7"/><polyline points="9 21 3 21 3 15"/><path d="M3 21l7-7"/></svg>
              </div>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '16px' }}>
          <button
            className="btn btn-outline"
            style={{ fontSize: '13px', padding: '8px 20px' }}
            disabled={flashcardIndex === 0}
            onClick={(e) => { e.stopPropagation(); setFlashcardIndex(i => i - 1); setFlashcardFlipped(false); }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 12H5"/><path d="M12 19l-7-7 7-7"/></svg>
            Prev
          </button>
          <button
            className="btn btn-outline"
            style={{ fontSize: '13px', padding: '8px 20px' }}
            disabled={flashcardIndex === savedScripts.length - 1}
            onClick={(e) => { e.stopPropagation(); setFlashcardIndex(i => i + 1); setFlashcardFlipped(false); }}
          >
            Next
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12h14"/><path d="M12 5l7 7-7 7"/></svg>
          </button>
        </div>
      </div>
    );
  }

  // Setup view
  return (
    <div className="screen">
      {/* Centered setup content */}
      <div style={{
        minHeight: 'calc(100vh - 120px)',
        display: 'flex', flexDirection: 'column',
        alignItems: 'center', justifyContent: 'center',
      }}>
        <div style={{ width: '100%', maxWidth: '400px', position: 'relative' }}>
          {/* Flashcard icon - top right of form area */}
          {savedScripts?.length > 0 && (
            <div style={{ position: 'absolute', top: '-48px', right: '0', zIndex: 1 }}>
              <button
                onClick={() => { setFlashcardMode(true); setFlashcardIndex(0); setFlashcardFlipped(false); }}
                style={{
                  position: 'relative',
                  background: 'var(--bg-card)', border: '1px solid var(--border)',
                  borderRadius: '10px', padding: '8px', cursor: 'pointer',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  boxShadow: '0 1px 3px rgba(0,0,0,0.08)',
                }}
                title={`Review Flashcards (${savedScripts.length})`}
              >
                <svg width="24" height="24" viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <defs>
                    <linearGradient id="fcGrad" x1="0" y1="0" x2="1" y2="1">
                      <stop offset="0%" stopColor="#1e3a5f"/>
                      <stop offset="50%" stopColor="#2563eb"/>
                      <stop offset="100%" stopColor="#60a5fa"/>
                    </linearGradient>
                  </defs>
                  <rect x="30" y="50" width="42" height="52" rx="6" transform="rotate(-35 30 50)" fill="url(#fcGrad)" stroke="#fff" strokeWidth="3"/>
                  <rect x="22" y="18" width="42" height="52" rx="6" transform="rotate(-12 22 18)" fill="url(#fcGrad)" stroke="#fff" strokeWidth="3"/>
                  <rect x="30" y="8" width="42" height="52" rx="6" transform="rotate(8 30 8)" fill="url(#fcGrad)" stroke="#fff" strokeWidth="3"/>
                </svg>
              </button>
              <span style={{
                position: 'absolute', top: '-7px', right: '-7px',
                background: '#2563eb', color: '#fff',
                fontSize: '11px', fontWeight: 700,
                minWidth: '20px', height: '20px', borderRadius: '50%',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                border: '2px solid var(--bg)', zIndex: 2,
                pointerEvents: 'none',
              }}>
                {savedScripts.length}
              </span>
            </div>
          )}

          {/* Resume selector */}
          <div className="card">
            <div className="card-title">Select Resume</div>
            <select
              className="form-select"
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
            <div className="card">
              <div className="card-title">Target Job (optional)</div>
              <select
                className="form-select"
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
            <div style={{ color: '#EF4444', fontSize: '14px', marginTop: '8px' }}>{error}</div>
          )}

          {!isPremium && (
            <div style={{ marginBottom: '12px' }}>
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
            onClick={handleGenerate}
            disabled={generating || !effectiveResumeId}
          >
            {generating ? 'Generating prep...' : 'Generate Interview Prep'}
          </button>
        </div>
      </div>

      {loadingOverlay(generating, 'Preparing Interview Prep', PREP_TIPS[prepTip])}
    </div>
  );
}

function ScriptCard({ script, onDelete }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <div className="card prep-question-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ fontWeight: 600, fontSize: '14px', marginBottom: '6px', flex: 1 }}>{script.question}</div>
        {script.assessment?.overall_score && (
          <span className="prep-severity-badge" style={{
            background: script.assessment.overall_score >= 7 ? '#059669' : script.assessment.overall_score >= 5 ? '#f59e0b' : '#ef4444',
            marginLeft: '8px', flexShrink: 0,
          }}>
            {script.assessment.overall_score}/10
          </span>
        )}
      </div>
      <span style={{ fontSize: '11px', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
        {CATEGORY_LABELS[script.category] || script.category}
      </span>
      <button className="btn btn-secondary" style={{ fontSize: '12px', padding: '4px 10px', marginTop: '8px', display: 'block' }}
        onClick={() => setExpanded(!expanded)}>
        {expanded ? 'Hide' : 'View Script'}
      </button>
      {expanded && (
        <div style={{ marginTop: '10px' }}>
          <div style={{ fontSize: '13px', lineHeight: '1.6', color: 'var(--text-primary)', marginBottom: '10px', whiteSpace: 'pre-wrap' }}>
            {script.improvedResponse || script.originalResponse}
          </div>
          <button className="btn btn-outline" style={{ fontSize: '12px', padding: '4px 10px', color: '#ef4444', borderColor: '#ef4444' }}
            onClick={onDelete}>
            Delete
          </button>
        </div>
      )}
    </div>
  );
}

export default InterviewPrepScreen;
