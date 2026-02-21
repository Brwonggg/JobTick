import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { authAPI, resumeAPI, outcomeAPI } from '../services/api';
import ScoreDisplay from '../components/ScoreDisplay';
import SuggestionCard from '../components/SuggestionCard';
import ResumeCreator from '../components/ResumeCreator';
import ResumeViewer from '../components/ResumeViewer';

function ProfileScreen() {
  const navigate = useNavigate();
  const [user, setUser] = useState(null);
  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('resumes');
  const [editMode, setEditMode] = useState(false);
  const [profileData, setProfileData] = useState({
    name: '',
    email: '',
    phone: '',
    location: '',
    userType: '',
  });

  // Upload state
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState('');
  const [dragover, setDragover] = useState(false);

  // Viewer state
  const [viewingResume, setViewingResume] = useState(null);

  // Resume management state
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleteConfirm, setDeleteConfirm] = useState(null); // { id, title } or 'bulk'
  const [masterResumeId, setMasterResumeId] = useState(() => localStorage.getItem('masterResumeId') || null);

  // Tailor state
  const [selectedResume, setSelectedResume] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [tailoring, setTailoring] = useState(false);
  const [tailorResult, setTailorResult] = useState(null);
  const [originalResumeData, setOriginalResumeData] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [tailorTip, setTailorTip] = useState(0);
  const [tailorTipAnim, setTailorTipAnim] = useState(''); // 'entering', 'exiting', ''
  const [suggestionsReviewed, setSuggestionsReviewed] = useState(false);
  const [suggestionDecisions, setSuggestionDecisions] = useState({}); // { section: 'accepted' | 'rejected' }

  // Toast notification state
  const [toast, setToast] = useState({ show: false, message: '', exiting: false });

  // Ref for scrolling to results
  const tailorResultRef = useRef(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [userData, resumeData] = await Promise.all([
        authAPI.getCurrentUser(),
        resumeAPI.list(),
      ]);
      setUser(userData);
      setResumes(resumeData);
      setProfileData({
        name: userData.name || userData.email?.split('@')[0] || '',
        email: userData.email || '',
        phone: userData.phone || '',
        location: userData.location || 'Singapore',
        userType: userData.user_type || 'graduate',
      });
      if (resumeData.length > 0) {
        setSelectedResume(resumeData[0].id);
      }
    } catch (err) {
      console.error('Failed to load data:', err);
      if (err.response?.status === 401) {
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploadFile(file);
      if (!uploadTitle) {
        setUploadTitle(file.name.replace(/\.[^/.]+$/, ''));
      }
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadFile) {
      setUploadError('Please select a file');
      return;
    }

    setUploading(true);
    setUploadError('');

    try {
      await resumeAPI.upload(uploadFile, uploadTitle, true);
      setUploadFile(null);
      setUploadTitle('');
      loadData();
      // Show success toast
      setToast({ show: true, message: 'Resume uploaded successfully!', exiting: false });
      setTimeout(() => setToast(prev => ({ ...prev, exiting: true })), 2500);
      setTimeout(() => setToast({ show: false, message: '', exiting: false }), 3000);
    } catch (err) {
      const detail = err.response?.data?.detail || '';
      let userMessage = 'Upload failed. Please try again.';

      if (detail.includes('file type') || detail.includes('Invalid file')) {
        userMessage = 'Invalid file type. Please upload a PDF or DOCX file.';
      } else if (detail.includes('too large') || detail.includes('size')) {
        userMessage = 'File is too large. Maximum size is 10MB.';
      } else if (detail.includes('API key') || detail.includes('OpenAI')) {
        userMessage = 'Resume processing is temporarily unavailable. Please try again later.';
      } else if (err.response?.status === 401) {
        userMessage = 'Please log in to upload a resume.';
      } else if (detail) {
        userMessage = detail;
      }

      setUploadError(userMessage);
      setUploadFile(null); // Reset file on error for better UX
    } finally {
      setUploading(false);
    }
  };

  const handleExportPdf = async (resumeId) => {
    try {
      const blob = await resumeAPI.export(resumeId, 'pdf');
      const url = window.URL.createObjectURL(new Blob([blob]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'resume.pdf');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Export failed:', err);
      alert('Failed to export PDF');
    }
  };

  const handleRename = async (id) => {
    if (!renameValue.trim()) return;
    try {
      await resumeAPI.update(id, { title: renameValue.trim() });
      setResumes(prev => prev.map(r => r.id === id ? { ...r, title: renameValue.trim() } : r));
      setRenamingId(null);
      setRenameValue('');
    } catch (err) {
      console.error('Rename failed:', err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await resumeAPI.delete(id);
      setResumes(prev => prev.filter(r => r.id !== id));
      setSelectedIds(prev => prev.filter(sid => sid !== id));
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Delete failed:', err);
    }
  };

  const handleBulkDelete = async () => {
    try {
      await Promise.all(selectedIds.map(id => resumeAPI.delete(id)));
      setResumes(prev => prev.filter(r => !selectedIds.includes(r.id)));
      setSelectedIds([]);
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Bulk delete failed:', err);
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(sid => sid !== id) : [...prev, id]);
  };

  const toggleSelectAll = () => {
    setSelectedIds(prev => prev.length === resumes.length ? [] : resumes.map(r => r.id));
  };

  const setAsMasterResume = (resumeId) => {
    const newMasterId = masterResumeId === resumeId ? null : resumeId;
    setMasterResumeId(newMasterId);
    if (newMasterId) {
      localStorage.setItem('masterResumeId', newMasterId);
    } else {
      localStorage.removeItem('masterResumeId');
    }
  };

  const TAILOR_TIPS = [
    'Researching company culture and values...',
    'Analyzing job requirements and ATS keywords...',
    'Identifying what makes candidates stand out...',
    'Rewriting bullet points for maximum impact...',
    'Optimizing for both ATS and human reviewers...',
    'Aligning your experience with the role...',
    'Scoring your tailored resume...',
  ];

  const handleTailor = async (e) => {
    e.preventDefault();
    if (!selectedResume || !jobDescription) {
      alert('Please select a resume and enter job description');
      return;
    }

    // Capture original resume data before tailoring
    const origResume = resumes.find(r => r.id === selectedResume);
    setOriginalResumeData(origResume?.parsed_data || null);

    setTailoring(true);
    setTailorResult(null);
    setSuggestions([]);
    setTailorTip(0);
    setTailorTipAnim('entering');
    setSuggestionsReviewed(false);

    // After entering animation completes, clear the animation class
    setTimeout(() => setTailorTipAnim(''), 500);

    // Rotate tips with drop-down animation
    const tipInterval = setInterval(() => {
      // Start exit animation
      setTailorTipAnim('exiting');

      // After exit completes, change tip and start enter animation
      setTimeout(() => {
        setTailorTip(prev => (prev + 1) % TAILOR_TIPS.length);
        setTailorTipAnim('entering');

        // Clear animation class after enter completes
        setTimeout(() => setTailorTipAnim(''), 500);
      }, 500);
    }, 3000);

    try {
      const result = await resumeAPI.tailor(selectedResume, jobDescription, 'rewrite', true);
      setTailorResult(result);

      // Refresh resume list (but stay on tailor tab to show results)
      const updatedResumes = await resumeAPI.list();
      setResumes(updatedResumes);

      // Scroll to results after a brief delay for render
      setTimeout(() => {
        if (tailorResultRef.current) {
          tailorResultRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      }, 100);
    } catch (err) {
      const detail = err.response?.data?.detail;
      const msg = typeof detail === 'string' ? detail : (detail ? JSON.stringify(detail) : 'Tailoring failed. Please try again.');
      alert(msg);
    } finally {
      clearInterval(tipInterval);
      setTailoring(false);
    }
  };

  const finalizeAllSuggestions = (decisions, allSuggestions) => {
    // Apply all decisions to the resume at once
    if (!tailorResult?.tailored_resume) return;
    const updated = JSON.parse(JSON.stringify(tailorResult));
    const data = updated.tailored_resume;

    allSuggestions.forEach(s => {
      const decision = decisions[s.section];
      if (!decision) return;
      const text = decision === 'accepted' ? s.suggested : s.original;
      const parts = s.section.split('_');

      if (parts[0] === 'skills' && parts.length >= 2) {
        const cat = parts.slice(1).join('_');
        if (data.skills) {
          data.skills[cat] = text.split(',').map(t => t.trim()).filter(Boolean);
        }
      } else if ((parts[0] === 'experience' || parts[0] === 'projects' || parts[0] === 'education') && parts.length >= 3) {
        const idx = parseInt(parts[1], 10);
        const field = parts.slice(2).join('_');
        if (data[parts[0]] && data[parts[0]][idx]) {
          data[parts[0]][idx][field] = text;
        }
      }
    });

    setTailorResult(updated);
    setSuggestionsReviewed(true);

    // Save to backend
    if (updated.saved_resume_id && updated.tailored_resume) {
      resumeAPI.update(updated.saved_resume_id, { parsed_data: data }).catch(() => {});
      loadData();
    }
  };

  // Watch for all suggestions decided — finalize when complete
  useEffect(() => {
    if (suggestions.length > 0 && Object.keys(suggestionDecisions).length === suggestions.length && !suggestionsReviewed) {
      finalizeAllSuggestions(suggestionDecisions, suggestions);
    }
  }, [suggestionDecisions, suggestions, suggestionsReviewed]);

  const handleAcceptSuggestion = async (suggestion) => {
    setSuggestionDecisions(prev => ({ ...prev, [suggestion.section]: 'accepted' }));
    try {
      await outcomeAPI.recordFeedback(
        selectedResume, suggestion.section, suggestion.suggested, 'accepted', suggestion.original
      );
    } catch (err) {
      console.error('Failed to record feedback:', err);
    }
  };

  const handleRejectSuggestion = async (suggestion) => {
    setSuggestionDecisions(prev => ({ ...prev, [suggestion.section]: 'rejected' }));
    try {
      await outcomeAPI.recordFeedback(
        selectedResume, suggestion.section, suggestion.suggested, 'rejected', suggestion.original
      );
    } catch (err) {
      console.error('Failed to record feedback:', err);
    }
  };

  if (loading) {
    return (
      <div className="screen">
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading profile...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      {/* Tab Navigation */}
      <div className="tab-nav">
        <button
          className={`tab-btn ${activeTab === 'create' ? 'active' : ''}`}
          onClick={() => setActiveTab('create')}
        >
          Create
        </button>
        <button
          className={`tab-btn ${activeTab === 'tailor' ? 'active' : ''}`}
          onClick={() => setActiveTab('tailor')}
        >
          Tailor
        </button>
        <button
          className={`tab-btn ${activeTab === 'resumes' ? 'active' : ''}`}
          onClick={() => setActiveTab('resumes')}
        >
          Resumes
        </button>
      </div>

      {/* Resumes Tab */}
      {activeTab === 'resumes' && (
        <>
          {viewingResume ? (
            <ResumeViewer
              resume={viewingResume}
              onUpdate={() => {
                resumeAPI.list().then(setResumes).catch(() => {});
                // Refresh the viewing resume data
                resumeAPI.get(viewingResume.id).then(setViewingResume).catch(() => {});
              }}
              onClose={() => setViewingResume(null)}
              onExportPdf={handleExportPdf}
            />
          ) : (
            <>
              <div className="card">
                <div className="card-title">Upload New Resume</div>
                {uploadError && <div className="alert alert-error">{uploadError}</div>}

                <div
                  className={`upload-area ${dragover ? 'dragover' : ''}`}
                  onClick={() => document.getElementById('resume-file').click()}
                  onDragOver={(e) => { e.preventDefault(); setDragover(true); }}
                  onDragLeave={() => setDragover(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragover(false);
                    const file = e.dataTransfer.files[0];
                    if (file) setUploadFile(file);
                  }}
                >
                  {uploadFile ? (
                    <>{uploadFile.name}</>
                  ) : (
                    <>Drag & drop your resume here, or click to browse (PDF, DOCX)</>
                  )}
                </div>
                <input
                  id="resume-file"
                  type="file"
                  accept=".pdf,.doc,.docx"
                  onChange={handleFileChange}
                  style={{ display: 'none' }}
                />

                {uploadFile && (
                  <form onSubmit={handleUpload} style={{ marginTop: '16px' }}>
                    <input
                      type="text"
                      className="form-input"
                      placeholder="Resume title"
                      value={uploadTitle}
                      onChange={(e) => setUploadTitle(e.target.value)}
                      required
                    />
                    <button
                      type="submit"
                      className="btn btn-primary btn-block"
                      disabled={uploading}
                      style={{ marginTop: '12px' }}
                    >
                      {uploading ? 'Uploading...' : 'Upload Resume'}
                    </button>
                  </form>
                )}
              </div>

              <div className="card">
                <div className="card-header">
                  <div className="card-title">My Resumes ({resumes.length})</div>
                  {selectedIds.length > 0 && (
                    <button
                      className="btn btn-sm"
                      style={{ color: '#EF4444', border: '1px solid #EF4444', background: 'transparent', fontSize: '12px', padding: '4px 10px' }}
                      onClick={() => setDeleteConfirm('bulk')}
                    >
                      Delete ({selectedIds.length})
                    </button>
                  )}
                </div>
                <p className="master-resume-hint">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="#F59E0B" stroke="#F59E0B" strokeWidth="2" style={{ verticalAlign: 'middle', marginRight: '6px' }}>
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                  </svg>
                  Click the star to set your master resume — this helps us find jobs that match all your skills.
                </p>
                {resumes.length === 0 ? (
                  <p style={{ color: '#64748B' }}>No resumes uploaded yet</p>
                ) : (
                  <div className="resume-list">
                    {resumes.map((resume) => (
                      <div key={resume.id} className="resume-item-card">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', width: '100%' }}>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(resume.id)}
                            onChange={() => toggleSelect(resume.id)}
                          />
                          {renamingId === resume.id ? (
                            <div style={{ flex: 1, display: 'flex', gap: '6px', alignItems: 'center' }}>
                              <input
                                type="text"
                                className="form-input"
                                value={renameValue}
                                onChange={(e) => setRenameValue(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleRename(resume.id); if (e.key === 'Escape') setRenamingId(null); }}
                                autoFocus
                                style={{ padding: '4px 8px', fontSize: '14px' }}
                              />
                              <button className="btn btn-sm btn-primary" style={{ padding: '4px 8px', fontSize: '12px' }} onClick={() => handleRename(resume.id)}>Save</button>
                              <button className="btn btn-sm btn-outline" style={{ padding: '4px 8px', fontSize: '12px' }} onClick={() => setRenamingId(null)}>Cancel</button>
                            </div>
                          ) : (
                            <>
                              <button
                                className={`master-star-btn ${masterResumeId === resume.id ? 'is-master' : ''}`}
                                onClick={() => setAsMasterResume(resume.id)}
                                title={masterResumeId === resume.id ? 'Remove as master resume' : 'Set as master resume'}
                              >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill={masterResumeId === resume.id ? '#F59E0B' : 'none'} stroke={masterResumeId === resume.id ? '#F59E0B' : '#94A3B8'} strokeWidth="2">
                                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                                </svg>
                              </button>
                              <div
                                className="resume-item-clickable"
                                style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
                                onClick={() => resume.parsed_data && setViewingResume(resume)}
                              >
                                <span className="resume-title">{resume.title}</span>
                                {masterResumeId === resume.id && (
                                  <span className="master-badge">Master</span>
                                )}
                              </div>
                              <button
                                className="rename-icon-btn"
                                onClick={() => { setRenamingId(resume.id); setRenameValue(resume.title); }}
                                title="Rename"
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
                                </svg>
                              </button>
                              <div className="resume-meta" style={{ marginLeft: '4px', flex: 1 }}>
                                <span>{new Date(resume.created_at).toLocaleDateString()}</span>
                              </div>
                            </>
                          )}
                          <button
                            className="delete-icon-btn"
                            onClick={() => setDeleteConfirm({ id: resume.id, title: resume.title })}
                            title="Delete"
                          >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2.5">
                              <path d="M18 6L6 18M6 6l12 12"/>
                            </svg>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Delete Confirmation Dialog */}
              {deleteConfirm && (
                <div className="modal-overlay" onClick={() => setDeleteConfirm(null)}>
                  <div className="modal-content" onClick={(e) => e.stopPropagation()}>
                    <div className="modal-title">Confirm Delete</div>
                    <p style={{ color: '#64748B', margin: '12px 0' }}>
                      {deleteConfirm === 'bulk'
                        ? `Are you sure you want to delete ${selectedIds.length} selected resume${selectedIds.length > 1 ? 's' : ''}? This cannot be undone.`
                        : `Are you sure you want to delete "${deleteConfirm.title}"? This cannot be undone.`}
                    </p>
                    <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                      <button className="btn btn-outline btn-sm" onClick={() => setDeleteConfirm(null)}>Cancel</button>
                      <button
                        className="btn btn-sm"
                        style={{ background: '#DC2626', color: 'white', border: 'none' }}
                        onClick={() => deleteConfirm === 'bulk' ? handleBulkDelete() : handleDelete(deleteConfirm.id)}
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </>
      )}

      {/* Create Tab */}
      <div style={{ display: activeTab === 'create' ? 'block' : 'none' }}>
        <ResumeCreator
          onComplete={(resume) => {
            // Switch to resumes tab to show the new resume
            setActiveTab('resumes');
            // Refresh resumes list
            resumeAPI.list().then(setResumes).catch(() => {});
          }}
        />
      </div>

      {/* Tailor Tab */}
      {activeTab === 'tailor' && (
        <>
          {/* Loading state */}
          {tailoring && (
            <div className="tailor-loading">
              <div className="spinner" style={{ width: '48px', height: '48px', borderWidth: '4px' }}></div>
              <p className="tailor-loading-title">Tailoring your resume...</p>
              <div className="tailor-tip-container">
                <p className={`tailor-tip-text ${tailorTipAnim}`}>{TAILOR_TIPS[tailorTip]}</p>
              </div>
              <div className="tailor-loading-progress">
                {TAILOR_TIPS.map((_, i) => (
                  <div key={i} className={`tailor-progress-dot ${i <= tailorTip ? 'active' : ''}`} />
                ))}
              </div>
            </div>
          )}

          {/* Result: side-by-side comparison */}
          {!tailoring && tailorResult && (
            <div ref={tailorResultRef}>
              {/* Score summary */}
              <div className="card">
                <div className="card-title">Tailoring Complete</div>
                {tailorResult.score ? (
                  <ScoreDisplay
                    combinedScore={tailorResult.score.combined_score}
                    atsScore={tailorResult.score.ats_score}
                    readabilityScore={tailorResult.score.readability_score}
                  />
                ) : (
                  <div className="result-score">
                    <div className="score-value">{tailorResult.insights?.match_score || 85}%</div>
                    <div className="score-label">Match Score</div>
                  </div>
                )}
              </div>

              {/* Key changes explanation */}
              {tailorResult.insights?.key_changes && (
                <div className="card">
                  <div className="card-title">What Changed & Why</div>
                  <ul className="tailor-changes-list">
                    {tailorResult.insights.key_changes.map((change, i) => (
                      <li key={i}>{change}</li>
                    ))}
                  </ul>
                  {tailorResult.insights?.company_alignment_notes && (
                    <div className="tailor-alignment-note">
                      <strong>Company alignment:</strong> {tailorResult.insights.company_alignment_notes}
                    </div>
                  )}
                </div>
              )}

              {/* Side-by-side comparison - only show sections with changes */}
              {originalResumeData && tailorResult.tailored_resume && (() => {
                const orig = originalResumeData;
                const tailored = tailorResult.tailored_resume;

                // Check if experience changed
                const expChanged = JSON.stringify((orig.experience || []).map(e => e.achievements)) !== JSON.stringify((tailored.experience || []).map(e => e.achievements));
                // Check if skills changed
                const skillsChanged = JSON.stringify(orig.skills || {}) !== JSON.stringify(tailored.skills || {});
                // Check if projects changed
                const projChanged = JSON.stringify((orig.projects || []).map(p => p.achievements)) !== JSON.stringify((tailored.projects || []).map(p => p.achievements));

                if (!expChanged && !skillsChanged && !projChanged) return null;

                return (
                  <div className="tailor-compare">
                    <div className="tailor-compare-header">
                      <div className="tailor-compare-label tailor-compare-label-old">Original</div>
                      <div className="tailor-compare-label tailor-compare-label-new">Tailored</div>
                    </div>

                    {/* Experience comparison */}
                    {expChanged && (
                      <div className="tailor-compare-section">
                        <div className="tailor-compare-section-title">Experience</div>
                        <div className="tailor-compare-columns">
                          <div className="tailor-compare-col tailor-compare-col-old">
                            {(orig.experience || []).map((exp, i) => (
                              <div key={i} className="tailor-compare-item">
                                <div className="tailor-compare-item-title">{exp.title}{exp.company ? ` — ${exp.company}` : ''}</div>
                                {exp.achievements?.map((a, j) => <div key={j} className="tailor-compare-bullet">{a}</div>)}
                              </div>
                            ))}
                          </div>
                          <div className="tailor-compare-col tailor-compare-col-new">
                            {(tailored.experience || []).map((exp, i) => {
                              const origExp = orig.experience?.[i];
                              return (
                                <div key={i} className="tailor-compare-item">
                                  <div className="tailor-compare-item-title">{exp.title}{exp.company ? ` — ${exp.company}` : ''}</div>
                                  {exp.achievements?.map((a, j) => {
                                    const origBullet = origExp?.achievements?.[j];
                                    const changed = !origBullet || origBullet !== a;
                                    return <div key={j} className={`tailor-compare-bullet ${changed ? 'tailor-changed' : ''}`}>{a}</div>;
                                  })}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Skills comparison */}
                    {skillsChanged && (
                      <div className="tailor-compare-section">
                        <div className="tailor-compare-section-title">Skills</div>
                        <div className="tailor-compare-columns">
                          <div className="tailor-compare-col tailor-compare-col-old">
                            {Object.entries(orig.skills || {}).map(([cat, items]) => {
                              if (!items || (Array.isArray(items) && items.length === 0)) return null;
                              const display = Array.isArray(items) ? items.join(', ') : items;
                              return <div key={cat} className="tailor-compare-bullet"><strong>{cat}:</strong> {display}</div>;
                            })}
                          </div>
                          <div className="tailor-compare-col tailor-compare-col-new">
                            {Object.entries(tailored.skills || {}).map(([cat, items]) => {
                              if (!items || (Array.isArray(items) && items.length === 0)) return null;
                              const display = Array.isArray(items) ? items.join(', ') : items;
                              const origItems = orig.skills?.[cat];
                              const origDisplay = origItems ? (Array.isArray(origItems) ? origItems.join(', ') : origItems) : '';
                              const changed = display !== origDisplay;
                              return <div key={cat} className={`tailor-compare-bullet ${changed ? 'tailor-changed' : ''}`}><strong>{cat}:</strong> {display}</div>;
                            })}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Projects comparison */}
                    {projChanged && (
                      <div className="tailor-compare-section">
                        <div className="tailor-compare-section-title">Projects</div>
                        <div className="tailor-compare-columns">
                          <div className="tailor-compare-col tailor-compare-col-old">
                            {(orig.projects || []).map((proj, i) => (
                              <div key={i} className="tailor-compare-item">
                                <div className="tailor-compare-item-title">{proj.name}</div>
                                {proj.achievements?.map((a, j) => <div key={j} className="tailor-compare-bullet">{a}</div>)}
                              </div>
                            ))}
                          </div>
                          <div className="tailor-compare-col tailor-compare-col-new">
                            {(tailored.projects || []).map((proj, i) => {
                              const origProj = orig.projects?.[i];
                              return (
                                <div key={i} className="tailor-compare-item">
                                  <div className="tailor-compare-item-title">{proj.name}</div>
                                  {proj.achievements?.map((a, j) => {
                                    const origBullet = origProj?.achievements?.[j];
                                    const changed = !origBullet || origBullet !== a;
                                    return <div key={j} className={`tailor-compare-bullet ${changed ? 'tailor-changed' : ''}`}>{a}</div>;
                                  })}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })()}

              {/* Recommendations - Career Development Roadmap */}
              {tailorResult.insights?.recommendations && tailorResult.insights.recommendations.length > 0 && (() => {
                const recs = tailorResult.insights.recommendations.filter(r => typeof r !== 'string');
                const stringRecs = tailorResult.insights.recommendations.filter(r => typeof r === 'string');
                // Parse duration to minutes for sorting (e.g., "4-6 weeks" -> 300)
                const parseDuration = (t) => {
                  if (!t) return 9999;
                  const match = t.match(/(\d+)/);
                  if (!match) return 9999;
                  const num = parseInt(match[1]);
                  if (t.includes('week')) return num * 7 * 24 * 60;
                  if (t.includes('month')) return num * 30 * 24 * 60;
                  if (t.includes('day')) return num * 24 * 60;
                  return num;
                };
                // Group by type
                const typeOrder = ['certification', 'course', 'project', 'open-source', 'skill'];
                const typeLabels = { certification: 'Certifications', course: 'Courses', project: 'Projects', 'open-source': 'Open Source', skill: 'Skills' };
                const groups = {};
                recs.forEach(rec => {
                  const type = rec.type || 'skill';
                  if (!groups[type]) groups[type] = [];
                  groups[type].push(rec);
                });
                // Sort each group: by priority (leverage) first, then by duration
                Object.values(groups).forEach(g => g.sort((a, b) => (a.priority || 99) - (b.priority || 99) || parseDuration(a.time_investment) - parseDuration(b.time_investment)));
                // Order groups by the best priority in each group
                const sortedTypes = Object.keys(groups).sort((a, b) => {
                  const bestA = Math.min(...groups[a].map(r => r.priority || 99));
                  const bestB = Math.min(...groups[b].map(r => r.priority || 99));
                  return bestA - bestB;
                });
                return (
                  <div className="card">
                    <div className="card-title">Recommendations</div>
                    <p style={{ fontSize: '13px', color: '#64748B', margin: '0 0 12px 0' }}>
                      Career development roadmap to strengthen your candidacy:
                    </p>
                    {sortedTypes.map(type => (
                      <div key={type} style={{ marginBottom: '16px' }}>
                        <div className="recommendation-group-title">{typeLabels[type] || type}</div>
                        {groups[type].map((rec, i) => (
                          <div key={i} className="recommendation-item">
                            <div className="recommendation-header">
                              <strong>{rec.item}</strong>
                              {rec.time_investment && <span className="recommendation-time">{rec.time_investment}</span>}
                            </div>
                            {rec.rationale && <div className="recommendation-rationale">{rec.rationale}</div>}
                            {rec.action_step && (
                              <div className="recommendation-action">
                                <span style={{ fontWeight: 600 }}>Next step: </span>
                                {rec.action_step.startsWith('http') ? (
                                  <a href={rec.action_step} target="_blank" rel="noopener noreferrer">{rec.action_step}</a>
                                ) : (
                                  <span>{rec.action_step}</span>
                                )}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    ))}
                    {stringRecs.map((rec, i) => (
                      <div key={`str-${i}`} className="recommendation-item">
                        <div className="recommendation-rationale">{rec}</div>
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* ATS keywords added */}
              {tailorResult.insights?.ats_keywords_added && tailorResult.insights.ats_keywords_added.length > 0 && (
                <div className="card">
                  <div className="card-title">ATS Keywords Added</div>
                  <div className="tailor-keywords">
                    {tailorResult.insights.ats_keywords_added.map((kw, i) => (
                      <span key={i} className="tailor-keyword-tag">
                        {kw.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ')}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Section Suggestions - review phase */}
              {!suggestionsReviewed && (
                <>
                  {loadingSuggestions && (
                    <div className="card" style={{ textAlign: 'center', color: '#64748B' }}>
                      Loading suggestions...
                    </div>
                  )}
                  {suggestions.length > 0 && (
                    <div className="card">
                      <div className="card-title">Review Suggestions ({suggestions.length - Object.keys(suggestionDecisions).length} remaining)</div>
                      <p style={{ color: '#64748B', fontSize: '13px', margin: '0 0 12px 0' }}>
                        Accept or reject each suggestion. Your final resume will update after all decisions.
                      </p>
                      {suggestions.map((s, i) => (
                        <SuggestionCard
                          key={s.section}
                          suggestion={s}
                          onAccept={handleAcceptSuggestion}
                          onReject={handleRejectSuggestion}
                          decision={suggestionDecisions[s.section] || null}
                        />
                      ))}
                    </div>
                  )}
                  {!loadingSuggestions && suggestions.length === 0 && (
                    <div className="card" style={{ textAlign: 'center' }}>
                      <p style={{ color: '#64748B' }}>No additional suggestions.</p>
                      <button
                        className="btn btn-primary"
                        onClick={() => setSuggestionsReviewed(true)}
                        style={{ marginTop: '8px' }}
                      >
                        View Final Resume
                      </button>
                    </div>
                  )}
                </>
              )}

              {/* Final resume view - after all suggestions reviewed */}
              {suggestionsReviewed && tailorResult.tailored_resume && (
                <div className="card">
                  <div className="card-title">Your Tailored Resume</div>
                  <p style={{ color: '#059669', fontSize: '14px', margin: '0 0 16px 0' }}>
                    All suggestions reviewed. Here is your final tailored resume.
                  </p>

                  {/* Personal Info */}
                  {tailorResult.tailored_resume.personal_info && (
                    <div className="preview-section">
                      <div className="preview-personal">
                        {tailorResult.tailored_resume.personal_info.name && <div className="preview-name">{tailorResult.tailored_resume.personal_info.name}</div>}
                        <div className="preview-contact-row">
                          {[tailorResult.tailored_resume.personal_info.email, tailorResult.tailored_resume.personal_info.phone, tailorResult.tailored_resume.personal_info.location].filter(Boolean).join(' | ')}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Experience */}
                  {tailorResult.tailored_resume.experience?.length > 0 && (
                    <div className="preview-section">
                      <div className="preview-section-title">Experience</div>
                      {tailorResult.tailored_resume.experience.map((exp, i) => (
                        <div key={i} className="preview-item">
                          <div className="preview-item-header">
                            <div><strong>{exp.title}</strong>{exp.company ? ` — ${exp.company}` : ''}</div>
                            {exp.dates && <div className="preview-dates">{exp.dates}</div>}
                          </div>
                          {exp.achievements?.length > 0 && (
                            <ul className="preview-bullets">
                              {exp.achievements.map((a, j) => <li key={j}>{a}</li>)}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Projects */}
                  {tailorResult.tailored_resume.projects?.length > 0 && (
                    <div className="preview-section">
                      <div className="preview-section-title">Projects</div>
                      {tailorResult.tailored_resume.projects.map((proj, i) => (
                        <div key={i} className="preview-item">
                          <div className="preview-item-header">
                            <div><strong>{proj.name}</strong>{proj.technologies?.length > 0 ? ` | ${proj.technologies.join(', ')}` : ''}</div>
                            {proj.dates && <div className="preview-dates">{proj.dates}</div>}
                          </div>
                          {proj.achievements?.length > 0 && (
                            <ul className="preview-bullets">
                              {proj.achievements.map((a, j) => <li key={j}>{a}</li>)}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Skills */}
                  {tailorResult.tailored_resume.skills && (
                    <div className="preview-section">
                      <div className="preview-section-title">Technical Skills</div>
                      {Object.entries(tailorResult.tailored_resume.skills).map(([cat, items]) => {
                        if (!items || (Array.isArray(items) && items.length === 0)) return null;
                        const display = Array.isArray(items) ? items.join(', ') : items;
                        if (!display) return null;
                        return <div key={cat} className="preview-skill-row"><strong>{cat.charAt(0).toUpperCase() + cat.slice(1)}:</strong> {display}</div>;
                      })}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                    <button
                      className="btn btn-primary"
                      onClick={() => tailorResult.saved_resume_id && handleExportPdf(tailorResult.saved_resume_id)}
                    >
                      Export PDF
                    </button>
                    <button
                      className="btn btn-outline"
                      onClick={() => { setTailorResult(null); setSuggestions([]); setOriginalResumeData(null); setSuggestionsReviewed(false); setSuggestionDecisions({}); }}
                    >
                      Start New Tailoring
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Input form */}
          {!tailoring && !tailorResult && (
            <>
              {resumes.length === 0 ? (
                <div className="card">
                  <p style={{ color: '#64748B' }}>Upload a resume first to start tailoring.</p>
                  <button className="btn btn-primary" onClick={() => setActiveTab('resumes')}>
                    Upload Resume
                  </button>
                </div>
              ) : (
                <form onSubmit={handleTailor}>
                  <div className="card">
                    <div className="card-title">Select Resume</div>
                    <select
                      className="form-select"
                      value={selectedResume}
                      onChange={(e) => setSelectedResume(e.target.value)}
                    >
                      {resumes.map((r) => (
                        <option key={r.id} value={r.id}>{r.title}</option>
                      ))}
                    </select>
                  </div>

                  <div className="card">
                    <div className="card-title">Job Description</div>
                    <textarea
                      className="form-textarea"
                      placeholder="Paste the job description here... (Ctrl+Enter to submit)"
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && selectedResume && jobDescription) {
                          e.preventDefault();
                          e.target.form.requestSubmit();
                        }
                      }}
                      required
                    />
                  </div>

                  <button type="submit" className="btn btn-primary">
                    Tailor Resume
                  </button>
                </form>
              )}
            </>
          )}
        </>
      )}

      {/* Upload Loading Overlay */}
      {uploading && (
        <div className="upload-loading-overlay">
          <div className="upload-loading-content">
            <div className="spinner" style={{ width: '40px', height: '40px' }}></div>
            <p className="upload-loading-title">Uploading Resume</p>
            <p className="upload-loading-sub">Parsing and extracting your information...</p>
          </div>
        </div>
      )}

      {/* Success Toast Notification */}
      {toast.show && (
        <div className={`toast-notification ${toast.exiting ? 'toast-exit' : ''}`}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <polyline points="20 6 9 17 4 12"/>
          </svg>
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default ProfileScreen;
