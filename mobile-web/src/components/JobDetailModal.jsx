import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { jobAPI, applicationAPI } from '../services/api';

/**
 * Parse a structured description (with **Headers** and - bullet points) into React elements.
 */
function renderFormattedDescription(text) {
  if (!text) return null;
  const lines = text.split('\n');
  const elements = [];
  let bulletBuffer = [];
  let key = 0;

  const flushBullets = () => {
    if (bulletBuffer.length > 0) {
      elements.push(
        <ul key={key++} className="desc-list">
          {bulletBuffer.map((item, i) => <li key={i}>{item}</li>)}
        </ul>
      );
      bulletBuffer = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushBullets();
      continue;
    }

    // Detect **Header** lines (with or without trailing **)
    const headerMatch = trimmed.match(/^\*\*(.+?)\*\*\s*$/);
    if (headerMatch) {
      flushBullets();
      elements.push(<h4 key={key++} className="desc-section-header">{headerMatch[1]}</h4>);
      continue;
    }

    // Detect bullet points (- item or * item)
    const bulletMatch = trimmed.match(/^[-*]\s+(.+)/);
    if (bulletMatch) {
      bulletBuffer.push(bulletMatch[1]);
      continue;
    }

    // Regular paragraph text
    flushBullets();
    elements.push(<p key={key++} className="desc-paragraph">{trimmed}</p>);
  }
  flushBullets();
  return elements;
}

function JobDetailModal({ job, isOpen, onClose, isBookmarked, onBookmarkToggle }) {
  const [loading, setLoading] = useState(false);
  const [matchData, setMatchData] = useState(null);
  const [applicationStatus, setApplicationStatus] = useState(null);
  const [isApplying, setIsApplying] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    // Close on escape key
    const handleEscape = (e) => {
      if (e.key === 'Escape') onClose();
    };
    if (isOpen) {
      document.addEventListener('keydown', handleEscape);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleEscape);
      document.body.style.overflow = '';
    };
  }, [isOpen, onClose]);

  // Fetch match score when modal opens
  useEffect(() => {
    if (isOpen && job?.id) {
      setMatchData(null);
      jobAPI.getMatch(job.id)
        .then(data => setMatchData(data))
        .catch(() => setMatchData(null)); // Silently fail if not logged in
    }
  }, [isOpen, job?.id]);

  // Fetch application status when modal opens
  useEffect(() => {
    if (isOpen && job?.id) {
      setApplicationStatus(null);
      applicationAPI.getByJobId(job.id)
        .then(app => setApplicationStatus(app))
        .catch(() => setApplicationStatus(null)); // Silently fail if not logged in
    }
  }, [isOpen, job?.id]);

  if (!isOpen || !job) return null;

  const handleApply = async () => {
    setIsApplying(true);
    try {
      if (!applicationStatus) {
        await applicationAPI.create({
          job_id: job.id,
        });
      }
    } catch (error) {
      console.error('Failed to track application:', error);
      alert('Failed to track application. Please try again.');
      setIsApplying(false);
      return;
    }
    setIsApplying(false);

    // Navigate to apply screen with full job details
    onClose();
    navigate(`/apply/${job.id}`, { state: { job } });
  };

  const handleBookmark = async () => {
    if (onBookmarkToggle) {
      onBookmarkToggle(job);
    }
  };


  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content job-detail-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="modal-header">
          <div>
            <h2 className="job-detail-title">{job.title}</h2>
            <div className="job-detail-company">{job.company}</div>
          </div>
          <button className="modal-close-btn" onClick={onClose}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M18 6L6 18M6 6l12 12"/>
            </svg>
          </button>
        </div>

        {/* Meta info */}
        <div className="job-detail-meta">
          {job.location && (
            <span className="meta-item">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/>
                <circle cx="12" cy="10" r="3"/>
              </svg>
              {job.location}
            </span>
          )}
          {(job.type || job.job_type) && (
            <span className="meta-item job-type-badge">
              {(job.type || job.job_type || '').split(/[-_]/).map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join('-')}
            </span>
          )}
          {(job.salary || job.salary_range) && (
            <span className="meta-item salary">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <line x1="12" y1="1" x2="12" y2="23"/>
                <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>
              </svg>
              {job.salary || job.salary_range}
            </span>
          )}
        </div>

        {/* Match Score */}
        {matchData?.match_score !== null && matchData?.match_score !== undefined && (
          <div className="job-match-section">
            <div className="match-score-badge" style={{
              background: matchData.match_score >= 70 ? 'rgba(16, 185, 129, 0.1)' : matchData.match_score >= 40 ? 'rgba(245, 158, 11, 0.1)' : 'rgba(239, 68, 68, 0.1)',
              color: matchData.match_score >= 70 ? '#059669' : matchData.match_score >= 40 ? '#D97706' : '#DC2626',
              padding: '8px 16px',
              borderRadius: '8px',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              fontWeight: 600,
              marginBottom: '16px'
            }}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
                <polyline points="22 4 12 14.01 9 11.01"/>
              </svg>
              {matchData.match_score}% Match
            </div>
          </div>
        )}

        {/* Application Status Badge */}
        {applicationStatus && (
          <div className="application-status-badge">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
              <polyline points="22 4 12 14.01 9 11.01"/>
            </svg>
            Applied {new Date(applicationStatus.created_at).toLocaleDateString()}
          </div>
        )}

        {/* Skills */}
        {job.skills && job.skills.length > 0 && (() => {
          // Get matching skills from either matchData (API response), or job object (sample jobs or search results)
          const matchingSkillsList = matchData?.matching_skills || job.matchingSkills || job.matching_skills || [];

          // Sort skills: matched (green) first, then unmatched
          const sortedSkills = [...job.skills].sort((a, b) => {
            const aMatches = matchingSkillsList.includes(a);
            const bMatches = matchingSkillsList.includes(b);
            if (aMatches && !bMatches) return -1;
            if (!aMatches && bMatches) return 1;
            return 0;
          });

          return (
            <div className="job-detail-section">
              <h4>Skills Required</h4>
              <div className="skills-list">
                {sortedSkills.map((skill, i) => (
                  <span key={i} className={`skill-badge ${matchingSkillsList.includes(skill) ? 'skill-match' : ''}`}>{skill}</span>
                ))}
              </div>
            </div>
          );
        })()}

        {/* Description */}
        <div className="job-detail-section">
          <div className="job-detail-description formatted">
            {renderFormattedDescription(job.ai_description || job.description)}
          </div>
        </div>

        {/* Requirements - only show separately if no AI description (since AI description includes requirements) */}
        {!job.ai_description && job.requirements && (
          <div className="job-detail-section">
            <h4>Requirements</h4>
            <p className="job-detail-description">{job.requirements}</p>
          </div>
        )}

        {/* Experience */}
        {job.experience && (
          <div className="job-detail-section">
            <h4>Experience Level</h4>
            <p>{job.experience}</p>
          </div>
        )}

        {/* Posted date */}
        {job.posted_at && (
          <div className="job-detail-posted">
            Posted {new Date(job.posted_at).toLocaleDateString()}
          </div>
        )}

        {/* Actions */}
        <div className="modal-actions">
          <button
            className="btn btn-primary"
            onClick={handleApply}
            disabled={isApplying}
          >
            {isApplying ? 'Tracking...' : 'Apply Now'}
          </button>
          <button
            className={`btn ${isBookmarked ? 'btn-bookmarked' : 'btn-outline'}`}
            onClick={handleBookmark}
          >
            {isBookmarked ? (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="#3B82F6" stroke="#3B82F6" strokeWidth="2">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
                </svg>
                Saved
              </>
            ) : (
              <>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
                </svg>
                Save Job
              </>
            )}
          </button>
        </div>

      </div>
    </div>
  );
}

export default JobDetailModal;
