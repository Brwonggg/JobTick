import { useState, useEffect } from 'react';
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
  const [activeTab, setActiveTab] = useState('profile');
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

  // Viewer state
  const [viewingResume, setViewingResume] = useState(null);

  // Resume management state
  const [renamingId, setRenamingId] = useState(null);
  const [renameValue, setRenameValue] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [deleteConfirm, setDeleteConfirm] = useState(null); // { id, title } or 'bulk'

  // Tailor state
  const [selectedResume, setSelectedResume] = useState('');
  const [jobDescription, setJobDescription] = useState('');
  const [tailorLevel, setTailorLevel] = useState('keyword');
  const [tailoring, setTailoring] = useState(false);
  const [tailorResult, setTailorResult] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);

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
      alert('Resume uploaded successfully!');
    } catch (err) {
      setUploadError(err.response?.data?.detail || 'Upload failed');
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

  const handleTailor = async (e) => {
    e.preventDefault();
    if (!selectedResume || !jobDescription) {
      alert('Please select a resume and enter job description');
      return;
    }

    setTailoring(true);
    setTailorResult(null);
    setSuggestions([]);

    try {
      const result = await resumeAPI.tailor(selectedResume, jobDescription, tailorLevel, true);
      setTailorResult(result);
      loadData();

      // Fetch section-by-section suggestions in parallel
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
      alert(err.response?.data?.detail || 'Tailoring failed');
    } finally {
      setTailoring(false);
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

  const tailorLevels = [
    { id: 'keyword', name: 'Keyword Optimization', desc: 'Quick ATS optimization' },
    { id: 'rewrite', name: 'Full Rewrite', desc: 'Complete restructure' },
    { id: 'coaching', name: 'Coaching Mode', desc: 'With career tips' },
  ];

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
          className={`tab-btn ${activeTab === 'profile' ? 'active' : ''}`}
          onClick={() => setActiveTab('profile')}
        >
          Details
        </button>
        <button
          className={`tab-btn ${activeTab === 'resumes' ? 'active' : ''}`}
          onClick={() => setActiveTab('resumes')}
        >
          Resumes
        </button>
        <button
          className={`tab-btn ${activeTab === 'tailor' ? 'active' : ''}`}
          onClick={() => setActiveTab('tailor')}
        >
          Tailor
        </button>
        <button
          className={`tab-btn ${activeTab === 'create' ? 'active' : ''}`}
          onClick={() => setActiveTab('create')}
        >
          Create
        </button>
      </div>

      {/* Profile Tab */}
      {activeTab === 'profile' && (
        <>
          <div className="card">
            <div className="card-header">
              <div className="card-title">Personal Information</div>
              <button
                className="edit-btn"
                onClick={() => setEditMode(!editMode)}
              >
                {editMode ? 'Cancel' : 'Edit'}
              </button>
            </div>

            {editMode ? (
              <form>
                <div className="form-group">
                  <label className="form-label">Name</label>
                  <input
                    type="text"
                    className="form-input"
                    value={profileData.name}
                    onChange={(e) => setProfileData({ ...profileData, name: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Email</label>
                  <input
                    type="email"
                    className="form-input"
                    value={profileData.email}
                    disabled
                    style={{ background: '#F1F5F9' }}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Phone</label>
                  <input
                    type="tel"
                    className="form-input"
                    value={profileData.phone}
                    onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                    placeholder="+65 9XXX XXXX"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">Location</label>
                  <input
                    type="text"
                    className="form-input"
                    value={profileData.location}
                    onChange={(e) => setProfileData({ ...profileData, location: e.target.value })}
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">I am a</label>
                  <select
                    className="form-select"
                    value={profileData.userType}
                    onChange={(e) => setProfileData({ ...profileData, userType: e.target.value })}
                  >
                    <option value="teenager">Teenager (14-17)</option>
                    <option value="student">Student (18-24)</option>
                    <option value="graduate">Graduate (25+)</option>
                  </select>
                </div>
                <button type="button" className="btn btn-primary" onClick={() => setEditMode(false)}>
                  Save Changes
                </button>
              </form>
            ) : (
              <div className="profile-info">
                <div className="info-row">
                  <span className="info-label">Name</span>
                  <span className="info-value">{profileData.name || '-'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Email</span>
                  <span className="info-value">{profileData.email}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Phone</span>
                  <span className="info-value">{profileData.phone || '-'}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Location</span>
                  <span className="info-value">{profileData.location}</span>
                </div>
                <div className="info-row">
                  <span className="info-label">Type</span>
                  <span className="info-value" style={{ textTransform: 'capitalize' }}>{profileData.userType}</span>
                </div>
              </div>
            )}
          </div>

          <div className="card">
            <div className="card-title">Subscription</div>
            <div className={`subscription-badge ${user?.subscription_tier === 'premium' ? 'premium' : 'free'}`}>
              {user?.subscription_tier === 'premium' ? 'Premium' : 'Free Tier'}
            </div>
            {user?.subscription_tier !== 'premium' && (
              <button className="btn btn-primary" style={{ marginTop: '16px' }}>
                Upgrade to Premium - $9.99/mo
              </button>
            )}
          </div>
        </>
      )}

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
                  className="upload-area"
                  onClick={() => document.getElementById('resume-file').click()}
                >
                  {uploadFile ? (
                    <>{uploadFile.name}</>
                  ) : (
                    <>Click to upload PDF or DOCX</>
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
                      className="btn btn-primary"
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
                  {resumes.length > 0 && (
                    <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                      <label style={{ fontSize: '13px', color: '#64748B', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <input type="checkbox" checked={selectedIds.length === resumes.length} onChange={toggleSelectAll} />
                        Select All
                      </label>
                      {selectedIds.length > 0 && (
                        <button
                          className="btn btn-sm"
                          style={{ color: '#DC2626', border: '1px solid #DC2626', background: 'white', fontSize: '12px', padding: '4px 10px' }}
                          onClick={() => setDeleteConfirm('bulk')}
                        >
                          Delete ({selectedIds.length})
                        </button>
                      )}
                    </div>
                  )}
                </div>
                {resumes.length === 0 ? (
                  <p style={{ color: '#64748B' }}>No resumes uploaded yet</p>
                ) : (
                  <div className="resume-list">
                    {resumes.map((resume) => (
                      <div key={resume.id} className="resume-item-card">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input
                            type="checkbox"
                            checked={selectedIds.includes(resume.id)}
                            onChange={() => toggleSelect(resume.id)}
                          />
                          <div
                            className="resume-item-clickable"
                            style={{ flex: 1 }}
                            onClick={() => resume.parsed_data && setViewingResume(resume)}
                          >
                            {renamingId === resume.id ? (
                              <div onClick={(e) => e.stopPropagation()} style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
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
                                <div className="resume-title">{resume.title}</div>
                                <div className="resume-meta">
                                  <span>{new Date(resume.created_at).toLocaleDateString()}</span>
                                </div>
                              </>
                            )}
                          </div>
                          <div style={{ display: 'flex', gap: '4px', flexShrink: 0 }}>
                            <button
                              className="btn btn-sm"
                              style={{ padding: '4px 8px', fontSize: '12px', background: 'none', border: 'none', color: '#1E40AF' }}
                              onClick={(e) => { e.stopPropagation(); setRenamingId(resume.id); setRenameValue(resume.title); }}
                              title="Rename"
                            >
                              Rename
                            </button>
                            <button
                              className="btn btn-sm"
                              style={{ padding: '4px 8px', fontSize: '12px', background: 'none', border: 'none', color: '#DC2626' }}
                              onClick={(e) => { e.stopPropagation(); setDeleteConfirm({ id: resume.id, title: resume.title }); }}
                              title="Delete"
                            >
                              Delete
                            </button>
                          </div>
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
      {activeTab === 'create' && (
        <ResumeCreator
          onComplete={(resume) => {
            // Switch to resumes tab to show the new resume
            setActiveTab('resumes');
            // Refresh resumes list
            resumeAPI.list().then(setResumes).catch(() => {});
          }}
        />
      )}

      {/* Tailor Tab */}
      {activeTab === 'tailor' && (
        <>
          {tailorResult ? (
            <>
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
                {tailorResult.insights?.strengths && (
                  <div style={{ marginTop: '16px' }}>
                    <strong>Strengths:</strong>
                    <ul style={{ color: '#059669', marginTop: '8px' }}>
                      {tailorResult.insights.strengths.map((s, i) => <li key={i}>{s}</li>)}
                    </ul>
                  </div>
                )}
              </div>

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

              <button
                className="btn btn-primary"
                onClick={() => { setTailorResult(null); setSuggestions([]); }}
                style={{ marginTop: '8px' }}
              >
                Tailor Another
              </button>
            </>
          ) : (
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
                      placeholder="Paste the job description here..."
                      value={jobDescription}
                      onChange={(e) => setJobDescription(e.target.value)}
                      required
                    />
                  </div>

                  <div className="card">
                    <div className="card-title">Tailoring Level</div>
                    <div className="level-selector">
                      {tailorLevels.map((l) => (
                        <div
                          key={l.id}
                          className={`level-option ${tailorLevel === l.id ? 'selected' : ''}`}
                          onClick={() => setTailorLevel(l.id)}
                        >
                          <div className="level-name">{l.name}</div>
                          <div className="level-desc">{l.desc}</div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary" disabled={tailoring}>
                    {tailoring ? 'Tailoring with AI...' : 'Tailor Resume'}
                  </button>
                </form>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

export default ProfileScreen;
