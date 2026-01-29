import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { resumeAPI, outcomeAPI } from '../services/api';
import ScoreDisplay from '../components/ScoreDisplay';
import SuggestionCard from '../components/SuggestionCard';

function TailorScreen() {
  const navigate = useNavigate();
  const [resumes, setResumes] = useState([]);
  const [selectedResume, setSelectedResume] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [level, setLevel] = useState('keyword');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

  useEffect(() => {
    loadResumes();
  }, []);

  const loadResumes = async () => {
    try {
      const data = await resumeAPI.list();
      setResumes(data.filter(r => r.parsed_data)); // Only resumes with data
      if (data.length > 0 && data[0].parsed_data) {
        setSelectedResume(data[0].id);
      }
    } catch (err) {
      console.error('Failed to load resumes:', err);
    }
  };

  const handleTailor = async (e) => {
    e.preventDefault();
    if (!selectedResume || !jobDescription) {
      setError('Please select a resume and enter a job description');
      return;
    }

    setError('');
    setLoading(true);
    setResult(null);
    setSuggestions([]);

    try {
      const data = await resumeAPI.tailor(selectedResume, jobDescription, level, true);
      setResult(data);

      // Fetch suggestions in parallel
      setLoadingSuggestions(true);
      try {
        const editorResult = await resumeAPI.editor(selectedResume, jobDescription, 'suggestions');
        setSuggestions(editorResult.suggestions || []);
      } catch (sugErr) {
        console.error('Failed to load suggestions:', sugErr);
      } finally {
        setLoadingSuggestions(false);
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Tailoring failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptSuggestion = async (suggestion) => {
    try {
      await outcomeAPI.recordFeedback(
        selectedResume, suggestion.section, suggestion.suggested, 'accepted', suggestion.original
      );
      setSuggestions(prev => prev.filter(s => s.section !== suggestion.section));
    } catch (err) {
      console.error('Failed to record feedback:', err);
    }
  };

  const handleRejectSuggestion = async (suggestion) => {
    try {
      await outcomeAPI.recordFeedback(
        selectedResume, suggestion.section, suggestion.suggested, 'rejected', suggestion.original
      );
      setSuggestions(prev => prev.filter(s => s.section !== suggestion.section));
    } catch (err) {
      console.error('Failed to record feedback:', err);
    }
  };

  const levels = [
    {
      id: 'keyword',
      name: 'Keyword Optimization',
      desc: 'Quick ATS optimization with keyword matching',
      cost: 'Uses GPT-3.5 (~$0.02)'
    },
    {
      id: 'rewrite',
      name: 'Full Rewrite',
      desc: 'Complete rewrite to match job requirements',
      cost: 'Uses GPT-4 (~$0.15)'
    },
    {
      id: 'coaching',
      name: 'Coaching Mode',
      desc: 'Full rewrite + explanations and career coaching',
      cost: 'Uses GPT-4 (~$0.30)'
    }
  ];

  if (resumes.length === 0) {
    return (
      <div className="screen">
        <div className="header">
          <h1>Tailor Resume</h1>
          <p>Use AI to customize your resume</p>
        </div>

        <div className="card">
          <div className="card-title">No Resumes Found</div>
          <p style={{ color: '#64748B', marginBottom: '20px' }}>
            You need to upload a resume first before you can tailor it.
          </p>
          <button
            className="btn btn-primary"
            onClick={() => navigate('/upload')}
          >
            Upload Resume
          </button>
        </div>
      </div>
    );
  }

  if (result) {
    return (
      <div className="screen">
        <div className="header">
          <h1>Tailoring Results</h1>
          <p>Your resume has been tailored!</p>
        </div>

        <div className="alert alert-success">
          ✓ Resume tailored successfully and saved!
        </div>

        {/* Score Display */}
        {result.score ? (
          <div className="card">
            <div className="card-title">Resume Score</div>
            <ScoreDisplay
              combinedScore={result.score.combined_score}
              atsScore={result.score.ats_score}
              readabilityScore={result.score.readability_score}
            />
          </div>
        ) : result.insights && (
          <div className="card">
            <div className="card-title">Match Score</div>
            <div className="stat-value" style={{ textAlign: 'center', marginBottom: '16px' }}>
              {result.insights.match_score || result.insights.ats_score || 'N/A'}%
            </div>
          </div>
        )}

        {result.insights && (
          <div className="card">
            <div className="card-title">Insights</div>
            {result.insights.strengths && (
              <>
                <p style={{ fontWeight: 600 }}>Strengths:</p>
                <ul style={{ paddingLeft: '20px', color: '#059669' }}>
                  {result.insights.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </>
            )}
            {result.insights.recommendations && (
              <>
                <p style={{ fontWeight: 600, marginTop: '16px' }}>Recommendations:</p>
                <ul style={{ paddingLeft: '20px', color: '#64748B' }}>
                  {result.insights.recommendations.map((r, i) => (
                    <li key={i}>{r}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}

        {/* Section Suggestions */}
        {loadingSuggestions && (
          <div className="card" style={{ textAlign: 'center', color: '#64748B' }}>
            Loading suggestions...
          </div>
        )}
        {suggestions.length > 0 && (
          <div className="card">
            <div className="card-title">Suggestions ({suggestions.length})</div>
            {suggestions.map((s, i) => (
              <SuggestionCard
                key={i}
                suggestion={s}
                onAccept={handleAcceptSuggestion}
                onReject={handleRejectSuggestion}
              />
            ))}
          </div>
        )}

        {result.coaching && (
          <div className="card">
            <div className="card-title">Coaching Insights</div>

            {result.coaching.changes_explained && result.coaching.changes_explained.length > 0 && (
              <>
                <p style={{ fontWeight: 600, marginTop: '12px' }}>Changes Explained:</p>
                {result.coaching.changes_explained.map((change, i) => (
                  <div key={i} style={{
                    background: '#F8FAFC',
                    padding: '12px',
                    borderRadius: '8px',
                    marginTop: '8px'
                  }}>
                    <p style={{ fontWeight: 600, fontSize: '14px' }}>{change.change}</p>
                    <p style={{ fontSize: '14px', color: '#64748B', marginTop: '4px' }}>
                      {change.reason}
                    </p>
                  </div>
                ))}
              </>
            )}

            {result.coaching.interview_tips && (
              <>
                <p style={{ fontWeight: 600, marginTop: '16px' }}>Interview Tips:</p>
                <ul style={{ paddingLeft: '20px', color: '#1E40AF', fontSize: '14px' }}>
                  {result.coaching.interview_tips.map((tip, i) => (
                    <li key={i} style={{ marginTop: '6px' }}>{tip}</li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}

        <button
          className="btn btn-primary"
          onClick={() => navigate('/resumes')}
          style={{ marginBottom: '12px' }}
        >
          View All Resumes
        </button>

        <button
          className="btn btn-outline"
          onClick={() => {
            setResult(null);
            setSuggestions([]);
            setJobDescription('');
          }}
        >
          Tailor Another Resume
        </button>
      </div>
    );
  }

  return (
    <div className="screen">
      <div className="header">
        <h1>Tailor Resume</h1>
        <p>Use AI to customize your resume for a job</p>
      </div>

      {error && (
        <div className="alert alert-error">{error}</div>
      )}

      <form onSubmit={handleTailor}>
        <div className="card">
          <div className="card-title">Select Resume</div>
          <select
            className="form-select"
            value={selectedResume}
            onChange={(e) => setSelectedResume(e.target.value)}
            required
          >
            {resumes.map((resume) => (
              <option key={resume.id} value={resume.id}>
                {resume.title}
              </option>
            ))}
          </select>
        </div>

        <div className="card">
          <div className="card-title">Job Description</div>
          <textarea
            className="form-textarea"
            value={jobDescription}
            onChange={(e) => setJobDescription(e.target.value)}
            placeholder="Paste the job description here..."
            required
            style={{ minHeight: '150px' }}
          />
        </div>

        <div className="card">
          <div className="card-title">Tailoring Level</div>
          <div className="level-selector">
            {levels.map((l) => (
              <div
                key={l.id}
                className={`level-option ${level === l.id ? 'selected' : ''}`}
                onClick={() => setLevel(l.id)}
              >
                <div className="level-name">{l.name}</div>
                <div className="level-desc">{l.desc}</div>
                <div className="level-cost">{l.cost}</div>
              </div>
            ))}
          </div>
        </div>

        <button
          type="submit"
          className="btn btn-primary"
          disabled={loading}
        >
          {loading ? 'Tailoring with AI...' : 'Tailor Resume'}
        </button>
      </form>
    </div>
  );
}

export default TailorScreen;
