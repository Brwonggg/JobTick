import { useState, useEffect, useRef, useContext } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useQuery, useMutation, useAction } from 'convex/react';
import { TailoringContext } from '../App';
import { api } from '../../convex/_generated/api';
import ScoreDisplay from '../components/ScoreDisplay';
import SuggestionCard from '../components/SuggestionCard';
import LinkArrow from '../components/LinkArrow';
import ResumeCreator from '../components/ResumeCreator';
import ResumeViewer from '../components/ResumeViewer';
import { useSubscription } from '../hooks/useSubscription';
import { useErrorToast, cleanErrorMessage } from '../hooks/useErrorToast';
import UpgradePrompt from '../components/UpgradePrompt';
import { skillLabel, skillsHeading, orderedSkillEntries, tidyLibraryNames } from '../utils/skillSections';

function ProfileScreen() {
  const { isPremium, canUploadResume, canTailor, canUsePdfParsing, usage } = useSubscription();
  const { showErrorToast } = useErrorToast();
  const [searchParams, setSearchParams] = useSearchParams();
  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'resumes');

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab) setActiveTab(tab);
  }, [searchParams]);

  // Upload state
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadTitle, setUploadTitle] = useState('');
  const [uploading, setUploading] = useState(false);
  const [parsing, setParsing] = useState(false);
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

  // Tailor state (tailoring/tailorResult/originalResumeData live in TailoringContext)
  const { tailoring, tailorResult, tailorError, originalResumeData, startTailor, clearTailorResult } = useContext(TailoringContext);
  const [selectedResume, setSelectedResume] = useState('');
  const [jobUrl, setJobUrl] = useState('');
  const [jobText, setJobText] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const [tailorTip, setTailorTip] = useState(0);
  const [tailorTipAnim, setTailorTipAnim] = useState('');
  const [suggestionsReviewed, setSuggestionsReviewed] = useState(false);
  const [suggestionDecisions, setSuggestionDecisions] = useState({});

  // Toast notification state
  const [toast, setToast] = useState({ show: false, message: '', exiting: false });

  // Ref for scrolling to results
  const tailorResultRef = useRef(null);

  // Convex reactive queries
  const resumesQuery = useQuery(api.resumes.list);
  const resumes = resumesQuery ?? [];
  const jobs = useQuery(api.jobs.list, { limit: 100 }) ?? [];
  const applications = useQuery(api.applications.list) ?? [];
  const loading = resumesQuery === undefined;

  // Applied jobs with URLs (for tailor dropdown, same order as applied jobs table)
  const appliedJobOptions = applications
    .filter(a => a.status !== 'saved')
    .map(a => jobs.find(j => j._id === a.jobId))
    .filter(j => j && j.sourceUrl);

  // Convex mutations
  const generateUploadUrl = useMutation(api.resumes.generateUploadUrl);
  const createResume = useMutation(api.resumes.create);
  const updateResume = useMutation(api.resumes.update);
  const removeResume = useMutation(api.resumes.remove);
  const recordFeedback = useMutation(api.outcomes.recordFeedback);
  const uploadAndParseResume = useAction(api.resumeActions.uploadAndParse);

  // Set initial selectedResume when resumes load
  useEffect(() => {
    if (resumes.length > 0 && !selectedResume) {
      setSelectedResume(resumes[0]._id);
    }
  }, [resumes]);

  // Sync master resume from DB (source of truth) into local state
  useEffect(() => {
    if (resumes.length > 0) {
      const dbMaster = resumes.find(r => r.isMaster);
      if (dbMaster) {
        setMasterResumeId(dbMaster._id);
        localStorage.setItem('masterResumeId', dbMaster._id);
      }
    }
  }, [resumes]);

  const showToast = (message) => {
    setToast({ show: true, message, exiting: false });
    setTimeout(() => setToast(prev => ({ ...prev, exiting: true })), 2500);
    setTimeout(() => setToast({ show: false, message: '', exiting: false }), 3000);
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
      // 1. Get Convex storage upload URL
      const uploadUrl = await generateUploadUrl();

      // 2. Upload file to Convex storage
      const result = await fetch(uploadUrl, {
        method: 'POST',
        headers: { 'Content-Type': uploadFile.type },
        body: uploadFile,
      });
      const { storageId } = await result.json();

      // 3. Parse the PDF and create resume with structured data
      setParsing(true);
      await uploadAndParseResume({
        storageId,
        title: uploadTitle || uploadFile.name.replace(/\.[^/.]+$/, ''),
        isMaster: false,
      });

      setUploadFile(null);
      setUploadTitle('');
      showToast('Resume uploaded and parsed!');
    } catch (err) {
      console.error('Upload failed:', err);
      setUploadError(cleanErrorMessage(err.message) || 'Upload failed. Please try again.');
      setUploadFile(null);
    } finally {
      setUploading(false);
      setParsing(false);
    }
  };

  const handleRename = async (id) => {
    if (!renameValue.trim()) return;
    try {
      await updateResume({ id, title: renameValue.trim() });
      setRenamingId(null);
      setRenameValue('');
    } catch (err) {
      console.error('Rename failed:', err);
      showErrorToast('Rename failed. Please try again.');
    }
  };

  const handleDelete = async (id) => {
    try {
      await removeResume({ id });
      setSelectedIds(prev => prev.filter(sid => sid !== id));
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Delete failed:', err);
      showErrorToast('Delete failed. Please try again.');
    }
  };

  const handleBulkDelete = async () => {
    try {
      await Promise.all(selectedIds.map(id => removeResume({ id })));
      setSelectedIds([]);
      setDeleteConfirm(null);
    } catch (err) {
      console.error('Bulk delete failed:', err);
      showErrorToast('Delete failed. Please try again.');
    }
  };

  const toggleSelect = (id) => {
    setSelectedIds(prev => prev.includes(id) ? prev.filter(sid => sid !== id) : [...prev, id]);
  };

  const toggleSelectAll = () => {
    setSelectedIds(prev => prev.length === resumes.length ? [] : resumes.map(r => r._id));
  };

  const setAsMasterResume = async (resumeId) => {
    const prevMasterId = masterResumeId;
    const isToggleOff = masterResumeId === resumeId;
    try {
      if (isToggleOff) {
        setMasterResumeId(null);
        localStorage.removeItem('masterResumeId');
        await updateResume({ id: resumeId, isMaster: false });
      } else {
        // Unset previous master
        if (masterResumeId && masterResumeId !== resumeId) {
          await updateResume({ id: masterResumeId, isMaster: false });
        }
        setMasterResumeId(resumeId);
        localStorage.setItem('masterResumeId', resumeId);
        await updateResume({ id: resumeId, isMaster: true });
      }
    } catch (err) {
      // Revert on failure
      setMasterResumeId(prevMasterId);
      if (prevMasterId) localStorage.setItem('masterResumeId', prevMasterId);
      else localStorage.removeItem('masterResumeId');
      showErrorToast('Failed to update master resume');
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

  const handleTailor = (e) => {
    e.preventDefault();
    if (!selectedResume) return;
    const resume = resumes.find((r) => r._id === selectedResume);
    startTailor(selectedResume, jobUrl.trim(), jobText.trim(), resume?.parsedData || null);
  };

  // Cycle tips while tailoring is in progress (cleanup on unmount or when tailoring ends)
  useEffect(() => {
    if (!tailoring) { setTailorTip(0); setTailorTipAnim(''); return; }
    let tipIndex = 0;
    const tipInterval = setInterval(() => {
      tipIndex = (tipIndex + 1) % TAILOR_TIPS.length;
      setTailorTipAnim('exiting');
      setTimeout(() => { setTailorTip(tipIndex); setTailorTipAnim('entering'); }, 300);
    }, 2500);
    return () => clearInterval(tipInterval);
  }, [tailoring]);

  const finalizeAllSuggestions = (decisions, allSuggestions) => {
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

    if (updated.saved_resume_id && updated.tailored_resume) {
      updateResume({ id: updated.saved_resume_id, parsedData: data }).catch(() => {});
    }
  };

  useEffect(() => {
    if (suggestions.length > 0 && Object.keys(suggestionDecisions).length === suggestions.length && !suggestionsReviewed) {
      finalizeAllSuggestions(suggestionDecisions, suggestions);
    }
  }, [suggestionDecisions, suggestions, suggestionsReviewed]);

  const handleAcceptSuggestion = async (suggestion) => {
    setSuggestionDecisions(prev => ({ ...prev, [suggestion.section]: 'accepted' }));
    try {
      await recordFeedback({
        resumeId: selectedResume,
        suggestionSection: suggestion.section,
        suggestionText: suggestion.suggested,
        action: 'accepted',
        originalText: suggestion.original,
      });
    } catch (err) {
      console.error('Failed to record feedback:', err);
    }
  };

  const handleRejectSuggestion = async (suggestion) => {
    setSuggestionDecisions(prev => ({ ...prev, [suggestion.section]: 'rejected' }));
    try {
      await recordFeedback({
        resumeId: selectedResume,
        suggestionSection: suggestion.section,
        suggestionText: suggestion.suggested,
        action: 'rejected',
        originalText: suggestion.original,
      });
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

      {/* Mobile tab switcher */}
      <div className="profile-tab-bar">
        <button className={`profile-tab-btn${activeTab === 'resumes' ? ' active' : ''}`} onClick={() => { setActiveTab('resumes'); setSearchParams({ tab: 'resumes' }); }}>Resumes</button>
        <button className={`profile-tab-btn${activeTab === 'tailor' ? ' active' : ''}`} onClick={() => { setActiveTab('tailor'); setSearchParams({ tab: 'tailor' }); }}>Tailor</button>
        <button className={`profile-tab-btn${activeTab === 'create' ? ' active' : ''}`} onClick={() => { setActiveTab('create'); setSearchParams({ tab: 'create' }); }}>Create</button>
      </div>

      {/* Resumes Tab */}
      {activeTab === 'resumes' && (
        <>
          {viewingResume ? (
            <ResumeViewer
              resume={viewingResume}
              onUpdate={() => {}}
              onClose={() => setViewingResume(null)}
            />
          ) : (
            <>
              <div className="card">
                <div className="card-title">Upload New Resume</div>
                {!isPremium && usage?.resumeUploads && (
                  <div style={{ marginBottom: '12px' }}>
                    <UpgradePrompt
                      feature="resume uploads"
                      remaining={usage.resumeUploads.remaining}
                      limit={usage.resumeUploads.limit}
                      compact
                      lifetime
                    />
                  </div>
                )}
                {!canUsePdfParsing && (
                  <div style={{ marginBottom: '12px', fontSize: '12px', color: 'var(--text-muted)', background: 'var(--blue-100)', padding: '8px 12px', borderRadius: 'var(--radius)' }}>
                    AI PDF parsing is a Pro feature. Free users can use the Create tab instead.
                  </div>
                )}
                {uploadError && <div className="alert alert-error">{uploadError}</div>}

                <div
                  className={`modern-upload-area ${dragover ? 'dragover' : ''}`}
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
                    <div style={{ fontWeight: 600, fontSize: '15px' }}>{uploadFile.name}</div>
                  ) : (
                    <>
                      <div className="modern-upload-icon">
                        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></svg>
                      </div>
                      <div style={{ fontWeight: 500, fontSize: '14px' }}>Drag & drop your resume here, or click to browse (PDF)</div>
                    </>
                  )}
                </div>
                <input
                  id="resume-file"
                  type="file"
                  accept=".pdf"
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
                      {uploading ? 'Uploading & Parsing...' : 'Upload Resume'}
                    </button>
                  </form>
                )}
              </div>

              <div className="card">
                <div className="card-header">
                  <div className="card-title">My Resumes ({resumes.length})</div>
                  {selectedIds.length > 0 && (
                    <button
                      className="delete-icon-btn"
                      onClick={() => setDeleteConfirm('bulk')}
                      title={`Delete ${selectedIds.length} selected`}
                      style={{ position: 'relative' }}
                    >
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2">
                        <polyline points="3 6 5 6 21 6"/>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                      </svg>
                      <span style={{ position: 'absolute', top: '-6px', right: '-6px', background: '#EF4444', color: '#fff', borderRadius: '50%', width: '16px', height: '16px', fontSize: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600 }}>
                        {selectedIds.length}
                      </span>
                    </button>
                  )}
                </div>
                <p className="master-resume-hint">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="#F59E0B" stroke="#F59E0B" strokeWidth="2" style={{ verticalAlign: 'middle', marginRight: '6px' }}>
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                  </svg>
                  Click the star to set your master resume — this pre-fills your details in email templates so you don't have to type them every time.
                </p>
                {resumes.length === 0 ? (
                  <p style={{ color: '#64748B' }}>No resumes uploaded yet</p>
                ) : (
                  <div className="resume-list">
                    {resumes.map((resume) => (
                      <div key={resume._id} className="premium-resume-card">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', width: '100%' }}>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(resume._id)}
                            onChange={() => toggleSelect(resume._id)}
                          />
                          {renamingId === resume._id ? (
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                              <div style={{ display: 'inline-grid', minWidth: '60px', maxWidth: '320px' }}>
                                <span style={{ gridArea: '1/1', visibility: 'hidden', whiteSpace: 'pre', fontSize: '14px', fontFamily: 'inherit', padding: '0 10px', fontWeight: '600' }}>{renameValue || ' '}</span>
                                <input
                                  type="text"
                                  value={renameValue}
                                  onChange={(e) => setRenameValue(e.target.value)}
                                  onKeyDown={(e) => { if (e.key === 'Enter') handleRename(resume._id); if (e.key === 'Escape') setRenamingId(null); }}
                                  autoFocus
                                  style={{ gridArea: '1/1', width: '100%', height: '32px', padding: '0 10px', fontSize: '14px', fontWeight: '600', border: '1.5px solid #CBD5E1', borderRadius: '8px', outline: 'none', background: '#fff', color: '#111', fontFamily: 'inherit' }}
                                />
                              </div>
                              <button onClick={() => handleRename(resume._id)} style={{ height: '32px', padding: '0 14px', fontSize: '13px', fontWeight: '500', background: '#111', color: '#fff', border: 'none', borderRadius: '8px', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>Save</button>
                              <button onClick={() => setRenamingId(null)} style={{ height: '32px', padding: '0 4px', fontSize: '13px', fontWeight: '400', background: 'none', color: '#94A3B8', border: 'none', cursor: 'pointer', fontFamily: 'inherit', whiteSpace: 'nowrap' }}>Cancel</button>
                            </div>
                          ) : (
                            <>
                              <button
                                className={`master-star-btn ${masterResumeId === resume._id ? 'is-master' : ''}`}
                                onClick={() => setAsMasterResume(resume._id)}
                                title={masterResumeId === resume._id ? 'Remove as master resume' : 'Set as master resume'}
                              >
                                <svg width="16" height="16" viewBox="0 0 24 24" fill={masterResumeId === resume._id ? '#F59E0B' : 'none'} stroke={masterResumeId === resume._id ? '#F59E0B' : '#94A3B8'} strokeWidth="2">
                                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
                                </svg>
                              </button>
                              <div
                                className="resume-item-clickable"
                                style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px' }}
                                onClick={() => setViewingResume(resume)}
                              >
                                <span className="resume-title">{resume.title}</span>
                                {masterResumeId === resume._id && (
                                  <span className="master-badge">Master</span>
                                )}
                              </div>
                              <button
                                className="rename-icon-btn"
                                onClick={() => { setRenamingId(resume._id); setRenameValue(resume.title); }}
                                title="Rename"
                              >
                                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                  <path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>
                                </svg>
                              </button>
                              <div className="resume-meta" style={{ marginLeft: '4px', flex: 1 }}>
                                <span>{new Date(resume.createdAt).toLocaleDateString()}</span>
                              </div>
                            </>
                          )}
                          <button
                            className="delete-icon-btn"
                            onClick={() => setDeleteConfirm({ id: resume._id, title: resume.title })}
                            title="Delete"
                          >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#DC2626" strokeWidth="2">
                              <polyline points="3 6 5 6 21 6"/>
                              <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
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
          onComplete={async (preview) => {
            if (preview?.parsed_data) {
              try {
                await createResume({
                  title: preview.title || 'My Resume',
                  parsedData: preview.parsed_data,
                });
              } catch (e) {
                showErrorToast(e.message);
              }
            }
            setActiveTab('resumes');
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
                <div className="card-title">{tailorResult.scores?.mode === 'polish' ? 'Polish Complete' : 'Tailoring Complete'}</div>
                <ScoreDisplay scores={tailorResult.scores} />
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

              {/* Side-by-side comparison */}
              {originalResumeData && tailorResult.tailored_resume && (() => {
                const orig = originalResumeData;
                const tailored = tailorResult.tailored_resume;

                const expChanged = JSON.stringify((orig.experience || []).map(e => e.achievements)) !== JSON.stringify((tailored.experience || []).map(e => e.achievements));
                const skillsChanged = JSON.stringify(orig.skills || {}) !== JSON.stringify(tailored.skills || {});
                const projChanged = JSON.stringify((orig.projects || []).map(p => p.achievements)) !== JSON.stringify((tailored.projects || []).map(p => p.achievements));

                if (!expChanged && !skillsChanged && !projChanged) return null;

                return (
                  <div className="tailor-compare">
                    <div className="tailor-diff-header">
                      <div className="tailor-diff-original">Original</div>
                      <div className="tailor-diff-tailored">Tailored</div>
                    </div>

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
                              const origExp = (orig.experience || []).find(o => o.title === exp.title && o.company === exp.company);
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

                    {skillsChanged && (
                      <div className="tailor-compare-section">
                        <div className="tailor-compare-section-title">Skills</div>
                        <div className="tailor-compare-columns">
                          <div className="tailor-compare-col tailor-compare-col-old">
                            {orderedSkillEntries(orig.skills).map(([cat, items]) => {
                              if (!items || (Array.isArray(items) && items.length === 0)) return null;
                              const display = Array.isArray(items) ? items.join(', ') : items;
                              return <div key={cat} className="tailor-compare-bullet"><strong>{skillLabel(cat)}:</strong> {display}</div>;
                            })}
                          </div>
                          <div className="tailor-compare-col tailor-compare-col-new">
                            {orderedSkillEntries(tailored.skills).map(([cat, items]) => {
                              if (!items || (Array.isArray(items) && items.length === 0)) return null;
                              const display = Array.isArray(items) ? items.join(', ') : items;
                              const origItems = orig.skills?.[cat];
                              const origDisplay = origItems ? (Array.isArray(origItems) ? origItems.join(', ') : origItems) : '';
                              const changed = display !== origDisplay;
                              return <div key={cat} className={`tailor-compare-bullet ${changed ? 'tailor-changed' : ''}`}><strong>{skillLabel(cat)}:</strong> {display}</div>;
                            })}
                          </div>
                        </div>
                      </div>
                    )}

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
                              const origProj = (orig.projects || []).find(o => o.name === proj.name);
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

              {/* Recommendations */}
              {tailorResult.insights?.recommendations && tailorResult.insights.recommendations.length > 0 && (() => {
                const recs = tailorResult.insights.recommendations.filter(r => typeof r !== 'string');
                const typeLabels = { certification: 'Certification', course: 'Course', project: 'Project' };
                return (
                  <div className="card">
                    <div className="card-title">Career Gap Analysis</div>
                    <p style={{ fontSize: '13px', color: '#64748B', margin: '0 0 12px 0' }}>
                      Skills and experience gaps to close for this role:
                    </p>
                    {recs.map((rec, i) => (
                      <div key={i} className="insight-card">
                        <div className="insight-pill">{typeLabels[rec.type] || rec.type}</div>
                        <div className="insight-title">
                          {rec.item}
                        </div>
                        {rec.time_investment && <div style={{ fontSize: '13px', color: 'var(--text-muted)', marginBottom: '8px' }}><svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{verticalAlign: 'middle', marginRight: '4px'}}><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>{rec.time_investment}</div>}
                        {rec.rationale && <div style={{ fontSize: '14px', lineHeight: '1.5', margin: '12px 0', color: 'var(--slate-700)' }}>{rec.rationale}</div>}
                        {rec.action_step && (
                          <div style={{ marginTop: '16px', paddingTop: '16px', borderTop: '1px solid var(--border)', fontSize: '14px' }}>
                            <span style={{ fontWeight: 600, color: 'var(--charcoal)' }}>Next step: </span>
                            {rec.action_step.startsWith('http') ? (
                              <a href={rec.action_step} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--blue-600)', textDecoration: 'none' }}>{rec.action_step}</a>
                            ) : (
                              <span style={{ color: 'var(--slate-600)' }}>{rec.action_step}</span>
                            )}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                );
              })()}

              {/* ATS keywords added */}
              {tailorResult.insights?.ats_keywords_added && tailorResult.insights.ats_keywords_added.length > 0 && (
                <div className="card">
                  <div className="card-title">ATS Keywords Highlighted</div>
                  <div className="tailor-keywords">
                    {tailorResult.insights.ats_keywords_added.map((kw, i) => (
                      <span key={i} className="tailor-keyword-tag">
                        {kw.split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase()).join(' ')}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Final resume view */}
              {tailorResult.tailored_resume && (
                <div className="card">
                  <div className="card-title">Your Tailored Resume</div>
                  <p style={{ color: '#059669', fontSize: '14px', margin: '0 0 16px 0' }}>
                    Here is your final resume.
                  </p>

                  {tailorResult.tailored_resume.personal_info && (
                    <div className="preview-section">
                      <div className="preview-personal">
                        {tailorResult.tailored_resume.personal_info.name && <div className="preview-name">{tailorResult.tailored_resume.personal_info.name}</div>}
                        <div className="preview-contact-row">
                          {[tailorResult.tailored_resume.personal_info.email, tailorResult.tailored_resume.personal_info.phone, tailorResult.tailored_resume.personal_info.linkedin, tailorResult.tailored_resume.personal_info.github].filter(Boolean).join(' | ')}
                        </div>
                      </div>
                    </div>
                  )}

                  {tailorResult.tailored_resume.education?.length > 0 && (
                    <div className="preview-section">
                      <div className="preview-section-title">Education</div>
                      {tailorResult.tailored_resume.education.map((edu, i) => (
                        <div key={i} className="preview-item">
                          <div className="preview-item-header">
                            <div><strong>{edu.institution}</strong>{edu.location ? ` — ${edu.location}` : ''}</div>
                            {edu.dates && <div className="preview-dates">{edu.dates}</div>}
                          </div>
                          <div className="preview-item-sub">
                            <em>{edu.degree}{edu.field ? ` in ${edu.field}` : ''}</em>
                          </div>
                          {edu.achievements?.length > 0 && (
                            <ul className="preview-bullets">
                              {edu.achievements.map((a, j) => <li key={j}>{a}</li>)}
                            </ul>
                          )}
                        </div>
                      ))}
                    </div>
                  )}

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

                  {tailorResult.tailored_resume.projects?.length > 0 && (
                    <div className="preview-section">
                      <div className="preview-section-title">Projects</div>
                      {tailorResult.tailored_resume.projects.map((proj, i) => (
                        <div key={i} className="preview-item">
                          <div className="preview-item-header">
                            <div><strong className={proj.link ? 'linked-name' : undefined}>{proj.name}</strong><LinkArrow url={proj.link} />{proj.technologies?.length > 0 ? ` | ${tidyLibraryNames(proj.technologies).join(', ')}` : ''}</div>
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

                  {tailorResult.tailored_resume.skills && (
                    <div className="preview-section">
                      <div className="preview-section-title">{skillsHeading(tailorResult.tailored_resume.skills)}</div>
                      {orderedSkillEntries(tailorResult.tailored_resume.skills).map(([cat, items]) => {
                        if (!items || (Array.isArray(items) && items.length === 0)) return null;
                        const display = Array.isArray(items) ? items.join(', ') : items;
                        if (!display) return null;
                        return <div key={cat} className="preview-skill-row"><strong>{skillLabel(cat)}:</strong> {display}</div>;
                      })}
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '12px', marginTop: '16px' }}>
                    <button
                      className="btn btn-primary"
                      onClick={async () => {
                        try {
                          await createResume({
                            title: `${tailorResult.scores?.mode === 'polish' ? 'Polished' : 'Tailored'} — ${new Date().toLocaleDateString()}`,
                            parsedData: { ...tailorResult.tailored_resume, scores: tailorResult.scores },
                          });
                          setActiveTab('resumes');
                          setSearchParams({ tab: 'resumes' });
                        } catch (e) {
                          showErrorToast(e.message);
                        }
                      }}
                    >
                      Save Tailored Resume
                    </button>
                    <button
                      className="btn btn-outline"
                      onClick={() => { clearTailorResult(); setSuggestions([]); setSuggestionsReviewed(false); setSuggestionDecisions({}); }}
                    >
                      Start New Tailoring
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Tailor error */}
          {tailorError && !tailoring && (
            <div className="card" style={{ borderLeft: '3px solid #EF4444', marginBottom: '16px' }}>
              <p style={{ color: '#EF4444', margin: 0, fontSize: '14px' }}>{tailorError}</p>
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
                        <option key={r._id} value={r._id}>
                          {r.title}{!r.parsedData ? ' (no data — use Create tab)' : ''}
                        </option>
                      ))}
                    </select>
                    {selectedResume && !resumes.find(r => r._id === selectedResume)?.parsedData && (
                      <p style={{ color: '#EF4444', marginTop: '8px', fontSize: '14px' }}>
                        This resume has no data. Go to the <button type="button" style={{ background: 'none', border: 'none', color: '#6366F1', cursor: 'pointer', padding: 0, fontSize: '14px', textDecoration: 'underline' }} onClick={() => setActiveTab('create')}>Create tab</button> to build a tailorable resume.
                      </p>
                    )}
                  </div>

                  <p style={{ fontSize: '13px', color: '#64748B', margin: '0 0 12px 0', padding: '0 4px' }}>
                    {jobUrl.trim() || jobText.trim()
                      ? 'If your resume has more than 3 experiences or projects, the AI will select the top 3 most relevant for the job.'
                      : 'Without a job, your whole resume is polished and scored for strength. This is free.'}
                  </p>

                  <div className="card">
                    <div className="card-title">Job (optional)</div>
                    {appliedJobOptions.length > 0 && (
                      <div style={{
                        maxHeight: '180px',
                        overflowY: 'auto',
                        border: '1.5px solid var(--border)',
                        borderRadius: 'var(--radius)',
                        marginBottom: '8px',
                        fontSize: '15px',
                      }}>
                        {appliedJobOptions.map(j => (
                          <div
                            key={j._id}
                            onClick={() => setJobUrl(j.sourceUrl)}
                            style={{
                              padding: '10px 16px',
                              cursor: 'pointer',
                              borderBottom: '1px solid var(--border)',
                            }}
                            onMouseEnter={e => e.currentTarget.style.background = 'var(--bg-secondary, #f5f5f5)'}
                            onMouseLeave={e => e.currentTarget.style.background = 'transparent'}
                          >
                            {j.company} — {j.title}
                          </div>
                        ))}
                      </div>
                    )}
                    <input
                      type="url"
                      className="form-input"
                      placeholder="Paste job posting URL (e.g. LinkedIn, Indeed)..."
                      value={jobUrl}
                      onChange={(e) => setJobUrl(e.target.value)}
                    />
                    <textarea
                      className="form-textarea"
                      placeholder="Or paste the job description here (used instead of the link)"
                      value={jobText}
                      onChange={(e) => setJobText(e.target.value)}
                      maxLength={15000}
                      rows={5}
                      style={{ marginTop: '8px' }}
                    />
                  </div>

                  {!isPremium && usage?.resumeTailoring && (
                    <div style={{ marginBottom: '12px' }}>
                      <UpgradePrompt
                        feature="resume tailors"
                        remaining={usage.resumeTailoring.remaining}
                        limit={usage.resumeTailoring.limit}
                        compact
                      />
                    </div>
                  )}

                  <button
                    type="submit"
                    className="btn btn-primary"
                    disabled={!selectedResume || !resumes.find(r => r._id === selectedResume)?.parsedData || (!canTailor && Boolean(jobUrl.trim() || jobText.trim()))}
                  >
                    {jobUrl.trim() || jobText.trim() ? 'Tailor Resume' : 'Polish Resume'}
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
            <p className="upload-loading-title">{parsing ? 'Parsing Resume' : 'Uploading Resume'}</p>
            <p className="upload-loading-sub">{parsing ? 'Extracting your info with AI...' : 'Storing your file...'}</p>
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
