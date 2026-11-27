import { useState, useMemo, useRef, useEffect, useContext } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';
import OutcomePrompt from '../components/OutcomePrompt';
import { JobAddingContext } from '../App';
import { useSubscription } from '../hooks/useSubscription';
import { useErrorToast } from '../hooks/useErrorToast';
import UpgradePrompt from '../components/UpgradePrompt';

const _pendingDeletes = new Set();

const TYPE_OPTIONS = [
  { value: 'Full-time', label: 'Full-time', color: '#DBEAFE', textColor: '#1E40AF' },
  { value: 'Part-time', label: 'Part-time', color: '#FEF3C7', textColor: '#92400E' },
  { value: 'Internship', label: 'Internship', color: '#D1FAE5', textColor: '#065F46' },
  { value: 'Contract', label: 'Contract', color: '#EDE9FE', textColor: '#5B21B6' },
];

const STATUS_OPTIONS = [
  { value: 'not_started', label: 'Not Started', color: '#E2E2E2', textColor: '#555' },
  { value: 'applied', label: 'Applied', color: '#D3E5FF', textColor: '#1A56DB' },
  { value: 'interview_scheduled', label: 'Interview Scheduled', color: '#FFD4D4', textColor: '#C53030' },
  { value: 'interviewed', label: 'Interviewed', color: '#FFEAB6', textColor: '#B45309' },
  { value: 'accepted', label: 'Accepted', color: '#D1FAE5', textColor: '#065F46' },
  { value: 'rejected', label: 'Rejected', color: '#FEE2E2', textColor: '#991B1B' },
  { value: 'no_reply', label: 'No Reply', color: '#F0F0F0', textColor: '#777' },
];

function TrackerRow({ app, job, index, isMobile, onStatusChange, onTypeChange, onSalaryChange, onTitleChange, onLocationChange, onCompanyChange, onLinkChange, onNoteSave, onDeleteRequest }) {
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);
  const [showTypeDropdown, setShowTypeDropdown] = useState(false);
  const [notes, setNotes] = useState(app.notes || '');
  const [editingNotes, setEditingNotes] = useState(false);
  const [salary, setSalary] = useState(job?.salaryRange || '');
  const [editingSalary, setEditingSalary] = useState(false);
  const [title, setTitle] = useState(job?.title || '');
  const [editingTitle, setEditingTitle] = useState(false);
  const [company, setCompany] = useState(job?.company || '');
  const [editingCompany, setEditingCompany] = useState(false);
  const [linkUrl, setLinkUrl] = useState(job?.sourceUrl || '');
  const [editingLink, setEditingLink] = useState(false);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });
  const [typeDropdownPos, setTypeDropdownPos] = useState({ top: 0, left: 0 });
  const badgeRef = useRef(null);
  const dropdownRef = useRef(null);
  const typeBadgeRef = useRef(null);
  const typeDropdownRef = useRef(null);
  const [optimisticStatus, setOptimisticStatus] = useState(null);
  const [optimisticType, setOptimisticType] = useState(null);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);
  const [locationDropdownPos, setLocationDropdownPos] = useState({ top: 0, left: 0 });
  const locationBadgeRef = useRef(null);
  const locationDropdownRef = useRef(null);
  const [optimisticLocation, setOptimisticLocation] = useState(null);

  const currentStatus = STATUS_OPTIONS.find(s => s.value === (optimisticStatus || app.status)) || STATUS_OPTIONS[0];
  const currentType = TYPE_OPTIONS.find(t => t.value === (optimisticType || job?.jobType)) || TYPE_OPTIONS[0];

  // Clear optimistic state when server data catches up
  useEffect(() => { setOptimisticStatus(null); }, [app.status]);
  useEffect(() => { setOptimisticType(null); }, [job?.jobType]);
  useEffect(() => { setOptimisticLocation(null); }, [job?.location]);

  // Sync local state when props change (e.g. after editing in JobDetailScreen)
  useEffect(() => { setCompany(job?.company || ''); }, [job?.company]);
  useEffect(() => { setTitle(job?.title || ''); }, [job?.title]);
  useEffect(() => { setSalary(job?.salaryRange || ''); }, [job?.salaryRange]);
  useEffect(() => { setNotes(app.notes || ''); }, [app.notes]);
  useEffect(() => { setLinkUrl(job?.sourceUrl || ''); }, [job?.sourceUrl]);

  // Close dropdowns on outside click or scroll
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (showDropdown && dropdownRef.current && !dropdownRef.current.contains(e.target) &&
          badgeRef.current && !badgeRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
      if (showTypeDropdown && typeDropdownRef.current && !typeDropdownRef.current.contains(e.target) &&
          typeBadgeRef.current && !typeBadgeRef.current.contains(e.target)) {
        setShowTypeDropdown(false);
      }
      if (showLocationDropdown && locationDropdownRef.current && !locationDropdownRef.current.contains(e.target) &&
          locationBadgeRef.current && !locationBadgeRef.current.contains(e.target)) {
        setShowLocationDropdown(false);
      }
    };
    const handleScroll = () => {
      if (showDropdown) setShowDropdown(false);
      if (showTypeDropdown) setShowTypeDropdown(false);
      if (showLocationDropdown) setShowLocationDropdown(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('scroll', handleScroll, true);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('scroll', handleScroll, true);
    };
  }, [showDropdown, showTypeDropdown, showLocationDropdown]);

  const handleBadgeClick = () => {
    if (!showDropdown && badgeRef.current) {
      const rect = badgeRef.current.getBoundingClientRect();
      setDropdownPos({ top: rect.bottom + 4, left: rect.left });
    }
    setShowDropdown(!showDropdown);
    setShowTypeDropdown(false);
    setShowLocationDropdown(false);
  };

  const handleTypeBadgeClick = () => {
    if (!showTypeDropdown && typeBadgeRef.current) {
      const rect = typeBadgeRef.current.getBoundingClientRect();
      setTypeDropdownPos({ top: rect.bottom + 4, left: rect.left });
    }
    setShowTypeDropdown(!showTypeDropdown);
    setShowDropdown(false);
    setShowLocationDropdown(false);
  };

  const handleLocationBadgeClick = () => {
    if (!showLocationDropdown && locationBadgeRef.current) {
      const rect = locationBadgeRef.current.getBoundingClientRect();
      setLocationDropdownPos({ top: rect.bottom + 4, left: rect.left });
    }
    setShowLocationDropdown(!showLocationDropdown);
    setShowDropdown(false);
    setShowTypeDropdown(false);
  };

  const handleNoteClose = () => {
    setEditingNotes(false);
    if (notes !== (app.notes || '')) {
      onNoteSave(app._id, notes);
    }
  };

  const handleSalaryBlur = () => {
    setEditingSalary(false);
    if (salary !== (job?.salaryRange || '')) {
      onSalaryChange(app.jobId, salary);
    }
  };

  const handleTitleBlur = () => {
    setEditingTitle(false);
    if (title !== (job?.title || '')) {
      onTitleChange(app.jobId, title);
    }
  };

  const handleCompanyBlur = () => {
    setEditingCompany(false);
    if (company !== (job?.company || '')) {
      onCompanyChange(app.jobId, company);
    }
  };

  const handleLinkSave = () => {
    setEditingLink(false);
    if (linkUrl !== (job?.sourceUrl || '')) {
      onLinkChange(app.jobId, linkUrl);
    }
  };

  const handleLinkCancel = () => {
    setEditingLink(false);
    setLinkUrl(job?.sourceUrl || '');
  };

  return (
    <tr onClick={() => navigate(isMobile ? `/job/${app.jobId}` : `/apply/${app.jobId}`, { state: { job, app } })} style={{ cursor: 'pointer' }}>
      <td style={{ color: '#aaa', fontSize: '12px', textAlign: 'center' }}><div className="mobile-index-cell"><span className="mobile-status-dot" style={{ background: currentStatus.textColor }}></span>{index}</div></td>
      <td className="tracker-cell-type mobile-hide">
        <div className="status-badge-wrapper">
          <span
            ref={typeBadgeRef}
            className="status-badge"
            style={{ background: currentType.color, color: currentType.textColor }}
            onClick={e => { e.stopPropagation(); handleTypeBadgeClick(); }}
          >
            {currentType.label} ▾
          </span>
          {showTypeDropdown && (
            <div
              ref={typeDropdownRef}
              className="status-dropdown"
              style={{ position: 'fixed', top: typeDropdownPos.top, left: typeDropdownPos.left }}
            >
              {TYPE_OPTIONS.map(opt => (
                <div
                  key={opt.value}
                  className="status-dropdown-item"
                  style={{ background: opt.color, color: opt.textColor }}
                  onClick={e => { e.stopPropagation(); setOptimisticType(opt.value); onTypeChange(app.jobId, opt.value); setShowTypeDropdown(false); }}
                >
                  {opt.label}
                </div>
              ))}
            </div>
          )}
        </div>
      </td>
      <td className="tracker-cell-company">
        {editingCompany ? (
          <input
            className="notes-input"
            value={company}
            onChange={e => setCompany(e.target.value)}
            onBlur={handleCompanyBlur}
            onKeyDown={e => e.key === 'Enter' && e.target.blur()}
            onClick={e => e.stopPropagation()}
            autoFocus
          />
        ) : (
          <span className="notes-display" onClick={e => { if (!isMobile) { e.stopPropagation(); setEditingCompany(true); } }}>
            {company || '-'}
          </span>
        )}
      </td>
      <td className="tracker-cell-title mobile-hide">
        {editingTitle ? (
          <input
            className="notes-input"
            value={title}
            onChange={e => setTitle(e.target.value)}
            onBlur={handleTitleBlur}
            onKeyDown={e => e.key === 'Enter' && e.target.blur()}
            onClick={e => e.stopPropagation()}
            autoFocus
          />
        ) : (
          <span className="notes-display" onClick={e => { e.stopPropagation(); setEditingTitle(true); }}>
            {title || '-'}
          </span>
        )}
      </td>
      <td className="tracker-cell-salary mobile-hide">
        {editingSalary ? (
          <input
            className="notes-input"
            value={salary}
            onChange={e => setSalary(e.target.value)}
            onBlur={handleSalaryBlur}
            onKeyDown={e => e.key === 'Enter' && e.target.blur()}
            onClick={e => e.stopPropagation()}
            autoFocus
          />
        ) : (
          <span className="notes-display" onClick={e => { e.stopPropagation(); setEditingSalary(true); }}>
            {salary || '-'}
          </span>
        )}
      </td>
      <td className="tracker-cell-status mobile-hide">
        <div className="status-badge-wrapper">
          <span
            ref={badgeRef}
            className="status-badge"
            style={{ background: currentStatus.color, color: currentStatus.textColor }}
            onClick={e => { e.stopPropagation(); handleBadgeClick(); }}
          >
            {currentStatus.label} ▾
          </span>
          {showDropdown && (
            <div
              ref={dropdownRef}
              className="status-dropdown"
              style={{ position: 'fixed', top: dropdownPos.top, left: dropdownPos.left }}
            >
              {STATUS_OPTIONS.map(opt => (
                <div
                  key={opt.value}
                  className="status-dropdown-item"
                  style={{ background: opt.color, color: opt.textColor }}
                  onClick={e => { e.stopPropagation(); setOptimisticStatus(opt.value); onStatusChange(app._id, opt.value, app.appliedAt); setShowDropdown(false); }}
                >
                  {opt.label}
                </div>
              ))}
            </div>
          )}
        </div>
      </td>
      <td className="tracker-cell-location mobile-hide">
        <div className="status-badge-wrapper">
          <span
            ref={locationBadgeRef}
            className="location-text"
            style={{ cursor: 'pointer' }}
            onClick={e => { e.stopPropagation(); handleLocationBadgeClick(); }}
          >
            {optimisticLocation || job?.location || '-'}
          </span>
          {showLocationDropdown && (() => {
            const loc = optimisticLocation || job?.location || '';
            const options = ['Remote', 'Hybrid'];
            const customLoc = (loc && loc !== 'Remote' && loc !== 'Hybrid') ? loc : '';
            return (
              <div
                ref={locationDropdownRef}
                className="status-dropdown"
                style={{ position: 'fixed', top: locationDropdownPos.top, left: locationDropdownPos.left }}
              >
                {options.map(opt => (
                  <div
                    key={opt}
                    className="status-dropdown-item"
                    style={{ background: opt === loc ? '#E0E7FF' : '#fff', color: '#333' }}
                    onClick={e => { e.stopPropagation(); setOptimisticLocation(opt); onLocationChange(app.jobId, opt); setShowLocationDropdown(false); }}
                  >
                    {opt}
                  </div>
                ))}
                <div style={{ padding: '4px 8px', borderTop: '1px solid #eee' }}>
                  <input
                    type="text"
                    placeholder="Type location..."
                    defaultValue={customLoc}
                    autoFocus={false}
                    onClick={e => e.stopPropagation()}
                    onKeyDown={e => {
                      if (e.key === 'Enter' && e.target.value.trim()) {
                        const val = e.target.value.trim();
                        setOptimisticLocation(val);
                        onLocationChange(app.jobId, val);
                        setShowLocationDropdown(false);
                      }
                    }}
                    style={{
                      width: '100%', padding: '6px 8px', border: '1px solid #ddd',
                      borderRadius: '4px', fontSize: '12px', fontFamily: 'inherit',
                      boxSizing: 'border-box',
                    }}
                  />
                </div>
              </div>
            );
          })()}
        </div>
      </td>
      <td className="mobile-hide">{app.appliedAt ? new Date(app.appliedAt).toLocaleDateString(undefined, { year: '2-digit', month: 'numeric', day: 'numeric' }) : '-'}</td>
      <td className="tracker-cell-notes mobile-hide">
        <span className="notes-display" data-tooltip={notes || undefined} onClick={e => { e.stopPropagation(); setEditingNotes(true); }}>
          {notes ? notes.split('\n')[0] : 'Click to add...'}
        </span>
        {editingNotes && (
          <div className="confirm-overlay" onClick={handleNoteClose}>
            <div className="confirm-dialog notes-dialog" onClick={e => e.stopPropagation()}>
              <div className="confirm-title">Notes — {job?.title || 'Application'}</div>
              <textarea
                className="notes-textarea"
                value={notes}
                onChange={e => setNotes(e.target.value)}
                placeholder="Add your notes..."
                autoFocus
              />
              <div className="confirm-actions">
                <button className="confirm-btn notes-btn-done" onClick={handleNoteClose}>Done</button>
              </div>
            </div>
          </div>
        )}
      </td>
      <td style={{ textAlign: 'center' }}>
        {job?.sourceUrl ? (
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '4px' }}>
            <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer" title={job.sourceUrl} style={{ color: '#3B82F6' }} onClick={e => e.stopPropagation()}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
                <polyline points="15 3 21 3 21 9"/>
                <line x1="10" y1="14" x2="21" y2="3"/>
              </svg>
            </a>
          </div>
        ) : job?.source === 'manual' ? (
          <button onClick={e => { e.stopPropagation(); setEditingLink(true); }} title="Add link" style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '2px', color: '#94A3B8' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </button>
        ) : '-'}
        {editingLink && (
          <div className="confirm-overlay" onClick={handleLinkCancel}>
            <div className="confirm-dialog" onClick={e => e.stopPropagation()}>
              <div className="confirm-title">Add Link</div>
              <input
                className="form-input"
                value={linkUrl}
                onChange={e => setLinkUrl(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && handleLinkSave()}
                placeholder="Paste URL..."
                autoFocus
                style={{ marginBottom: '16px' }}
              />
              <div className="confirm-actions">
                <button className="confirm-btn confirm-btn-cancel" onClick={handleLinkCancel}>Cancel</button>
                <button className="confirm-btn confirm-btn-delete" style={{ background: '#3B82F6' }} onClick={handleLinkSave}>Save</button>
              </div>
            </div>
          </div>
        )}
      </td>
      <td className="tracker-cell-actions">
        <button
          className="delete-row-btn"
          onTouchEnd={e => { e.preventDefault(); e.stopPropagation(); onDeleteRequest(app._id, job?.title || '', job?.company || ''); }}
          onClick={e => { e.stopPropagation(); onDeleteRequest(app._id, job?.title || '', job?.company || ''); }}
          title="Delete"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <polyline points="3 6 5 6 21 6"/>
            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
          </svg>
        </button>
      </td>
    </tr>
  );
}

function HomeScreen() {
  const navigate = useNavigate();
  const { isPremium, canUseUrlParsing, canAddApplication, usage } = useSubscription();
  const { showErrorToast } = useErrorToast();
  const [deleteConfirm, setDeleteConfirm] = useState({ show: false, appId: null, jobTitle: '', company: '' });

  const [showConversionPopover, setShowConversionPopover] = useState(false);
  const [pendingManualRow, setPendingManualRow] = useState(null);
  const appCountBeforeAdd = useRef(null);
  const conversionRef = useRef(null);

  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 768);
  useEffect(() => {
    const mql = window.matchMedia('(max-width: 768px)');
    const handler = (e) => setIsMobile(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  // Close stats popover on outside click (mobile only)
  useEffect(() => {
    if (!isMobile || !showConversionPopover) return;
    const handler = (e) => {
      if (conversionRef.current && !conversionRef.current.contains(e.target)) {
        setShowConversionPopover(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [isMobile, showConversionPopover]);

  const { addingJob, addJobError, setAddJobError, linkUrl, setLinkUrl, handleAddFromUrl } = useContext(JobAddingContext);

  // Convex reactive queries
  const allJobsQuery = useQuery(api.jobs.list, { limit: 100 });
  const applicationsQuery = useQuery(api.applications.list);
  const followupApps = useQuery(api.applications.needsFollowup) ?? [];

  const allJobs = allJobsQuery ?? [];
  const applications = applicationsQuery ?? [];

  // Convex mutations
  const recordOutcome = useMutation(api.outcomes.record);
  const updateApplication = useMutation(api.applications.update);
  const removeApplication = useMutation(api.applications.remove);
  const updateJob = useMutation(api.jobs.updateJob);
  const createManualJob = useMutation(api.jobs.createManualJob);
  const createApplication = useMutation(api.applications.create);
  const abortManualAdd = useRef(false);

  const loading = allJobsQuery === undefined || applicationsQuery === undefined;

  // Map jobId → job for tracker
  const jobMap = useMemo(() => {
    const m = new Map();
    allJobs.forEach(j => m.set(j._id, j));
    return m;
  }, [allJobs]);

  // Applied jobs tracker data
  const appliedApps = applications.filter(a => a.status !== 'saved' && !_pendingDeletes.has(a._id));

  // Show optimistic pending row until real data arrives from Convex
  const showPendingRow = pendingManualRow && appCountBeforeAdd.current !== null
    && applications.length <= appCountBeforeAdd.current;

  const stats = useMemo(() => ({
    applied: appliedApps.filter(a => a.status === 'applied').length,
    interview: appliedApps.filter(a => ['interview_scheduled', 'interviewed'].includes(a.status)).length,
    offer: appliedApps.filter(a => a.status === 'accepted').length,
    rejected: appliedApps.filter(a => ['rejected', 'no_reply'].includes(a.status)).length,
  }), [appliedApps]);

  const total = stats.applied + stats.interview + stats.offer + stats.rejected;

  const handleStatusChange = async (appId, newStatus, existingAppliedAt) => {
    try {
      const updates = { id: appId, status: newStatus };
      if (!existingAppliedAt && newStatus !== 'not_started') {
        updates.appliedAt = Date.now();
      }
      await updateApplication(updates);
    } catch (err) {
      console.error('Failed to update status:', err);
      showErrorToast(err.message);
    }
  };

  const handleNoteSave = async (appId, notes) => {
    try {
      await updateApplication({ id: appId, notes });
    } catch (err) {
      console.error('Failed to save notes:', err);
      showErrorToast(err.message);
    }
  };

  const handleTypeChange = async (jobId, newType) => {
    try {
      await updateJob({ id: jobId, jobType: newType });
    } catch (err) {
      console.error('Failed to update type:', err);
      showErrorToast(err.message);
    }
  };

  const handleTitleChange = async (jobId, title) => {
    try {
      await updateJob({ id: jobId, title });
    } catch (err) {
      console.error('Failed to update title:', err);
      showErrorToast(err.message);
    }
  };

  const handleSalaryChange = async (jobId, salaryRange) => {
    try {
      await updateJob({ id: jobId, salaryRange });
    } catch (err) {
      console.error('Failed to update salary:', err);
      showErrorToast(err.message);
    }
  };

  const handleLocationChange = async (jobId, location) => {
    try {
      await updateJob({ id: jobId, location });
    } catch (err) {
      console.error('Failed to update location:', err);
      showErrorToast(err.message);
    }
  };

  const handleCompanyChange = async (jobId, company) => {
    try {
      await updateJob({ id: jobId, company });
    } catch (err) {
      console.error('Failed to update company:', err);
      showErrorToast(err.message);
    }
  };

  const handleLinkChange = async (jobId, sourceUrl) => {
    try {
      await updateJob({ id: jobId, sourceUrl });
    } catch (err) {
      console.error('Failed to update link:', err);
      showErrorToast(err.message);
    }
  };

  const handleAddManualRow = () => {
    abortManualAdd.current = false;
    appCountBeforeAdd.current = applications.length;
    const tempId = `pending-${Date.now()}`;
    setPendingManualRow({
      _id: tempId,
      jobId: tempId,
      status: 'not_started',
      notes: '',
      appliedAt: undefined,
    });
    createManualJob()
      .then(jobId => createApplication({ jobId, status: 'not_started' }))
      .then(appId => {
        if (abortManualAdd.current) {
          removeApplication({ id: appId });
          abortManualAdd.current = false;
        }
        setPendingManualRow(null);
        appCountBeforeAdd.current = null;
      })
      .catch(err => {
        console.error('Failed to add manual row:', err);
        showErrorToast(err.message);
        setPendingManualRow(null);
        appCountBeforeAdd.current = null;
      });
  };

  const handleDeleteRequest = (appId, jobTitle, company) => {
    setDeleteConfirm({ show: true, appId, jobTitle, company });
  };

  const handleDeleteConfirm = () => {
    const appId = deleteConfirm.appId;
    _pendingDeletes.add(appId);
    setDeleteConfirm({ show: false, appId: null, jobTitle: '', company: '' });
    removeApplication({ id: appId })
      .then(() => _pendingDeletes.delete(appId))
      .catch(err => {
        showErrorToast(err?.message || err);
      });
  };

  if (loading) {
    return (
      <div className="screen">
        <div className="loading">
          <div className="spinner"></div>
          <p>Finding jobs for you...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      {/* Mobile-only Daily Actions shortcut */}
      <button className="mobile-daily-btn" onClick={() => navigate('/daily')} title="Daily Actions">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/>
          <rect x="9" y="3" width="6" height="4" rx="1"/>
          <path d="M9 14l2 2 4-4"/>
        </svg>
      </button>
      {followupApps.length > 0 && (
        <div className="followup-section">
          {followupApps.map((app) => (
            <OutcomePrompt
              key={app._id}
              application={app}
              onRecord={async (appId, outcome) => {
                await recordOutcome({ applicationId: appId, outcome });
              }}
            />
          ))}
        </div>
      )}

      {/* Applied Jobs Tracker */}
      <div className="card card-compact" style={{ marginTop: '16px' }}>
        <div className="card-title" style={{ fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          Applied Jobs
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {isPremium && (
            <div
              ref={conversionRef}
              className="conversion-popover-trigger"
              onClick={isMobile ? () => setShowConversionPopover(v => !v) : undefined}
              onMouseEnter={!isMobile ? () => setShowConversionPopover(true) : undefined}
              onMouseLeave={!isMobile ? () => setShowConversionPopover(false) : undefined}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><rect x="3" y="12" width="4" height="9" rx="1"/><rect x="10" y="7" width="4" height="14" rx="1"/><rect x="17" y="3" width="4" height="18" rx="1"/></svg>
              <span style={{ fontSize: '12px', fontWeight: '600' }}>Stats</span>
              {showConversionPopover && (
                <div className="conversion-popover">
                  <div className="conversion-popover-title">Conversion Rates</div>
                  <div className="metrics-list compact">
                    <div className="metric-item">
                      <div className="metric-label">App → Interview</div>
                      <div className="metric-bar">
                        <div className="metric-fill interview" style={{ width: `${total > 0 ? (stats.interview / total) * 100 : 0}%` }}></div>
                      </div>
                      <div className="metric-value">{total > 0 ? Math.round((stats.interview / total) * 100) : 0}%</div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">Interview → Offer</div>
                      <div className="metric-bar">
                        <div className="metric-fill offer" style={{ width: `${stats.interview > 0 ? (stats.offer / stats.interview) * 100 : 0}%` }}></div>
                      </div>
                      <div className="metric-value">{stats.interview > 0 ? Math.round((stats.offer / stats.interview) * 100) : 0}%</div>
                    </div>
                    <div className="metric-item">
                      <div className="metric-label">Overall Success</div>
                      <div className="metric-bar">
                        <div className="metric-fill success" style={{ width: `${total > 0 ? (stats.offer / total) * 100 : 0}%` }}></div>
                      </div>
                      <div className="metric-value">{total > 0 ? Math.round((stats.offer / total) * 100) : 0}%</div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
          <button
            className="mobile-add-btn"
            onClick={handleAddManualRow}
            title="Add manually"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
              <line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </button>
          </div>
        </div>
        <div className="tracker-wrapper">
          <table className="tracker-table">
            <thead>
              <tr>
                <th style={{width:'3%'}}>#</th>
                <th className="mobile-hide" style={{width:'8%'}}>Type</th>
                <th style={{width:'15%'}}>Name</th>
                <th className="mobile-hide" style={{width:'15%'}}>Job Title</th>
                <th className="mobile-hide" style={{width:'7%'}}>Salary</th>
                <th className="mobile-hide" style={{width:'12%'}}>Status</th>
                <th className="mobile-hide" style={{width:'14%'}}>Location</th>
                <th className="mobile-hide" style={{width:'7%'}}>Date</th>
                <th className="mobile-hide" style={{width:'9%'}}>Notes</th>
                <th style={{width:'3%'}}>Link</th>
                <th style={{width:'7%'}}></th>
              </tr>
            </thead>
            <tbody>
              {appliedApps.map((app, i) => (
                <TrackerRow
                  key={app._id}
                  app={app}
                  job={jobMap.get(app.jobId)}
                  index={i + 1}
                  isMobile={isMobile}
                  onStatusChange={handleStatusChange}
                  onTypeChange={handleTypeChange}
                  onSalaryChange={handleSalaryChange}
                  onTitleChange={handleTitleChange}
                  onLocationChange={handleLocationChange}
                  onCompanyChange={handleCompanyChange}
                  onLinkChange={handleLinkChange}
                  onNoteSave={handleNoteSave}
                  onDeleteRequest={handleDeleteRequest}
                />
              ))}
              {showPendingRow && (
                <TrackerRow
                  key={pendingManualRow._id}
                  app={pendingManualRow}
                  job={{ _id: pendingManualRow._id, title: '', company: '', jobType: 'Full-time', source: 'manual' }}
                  index={appliedApps.length + 1}
                  isMobile={isMobile}
                  onStatusChange={() => {}}
                  onTypeChange={() => {}}
                  onSalaryChange={() => {}}
                  onTitleChange={() => {}}
                  onLocationChange={() => {}}
                  onCompanyChange={() => {}}
                  onLinkChange={() => {}}
                  onNoteSave={() => {}}
                  onDeleteRequest={() => { setPendingManualRow(null); appCountBeforeAdd.current = null; abortManualAdd.current = true; }}
                />
              )}
              {!isPremium && usage?.applications && (
                <tr>
                  <td colSpan="11" style={{ padding: '8px 12px' }}>
                    <UpgradePrompt
                      feature="applications"
                      remaining={usage.applications.remaining}
                      limit={usage.applications.limit}
                      compact
                      lifetime
                    />
                  </td>
                </tr>
              )}
              <tr>
                <td colSpan="11" style={{ padding: '0' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '8px 12px' }}>
                    {canUseUrlParsing ? (
                    <>
                    <input
                      type="url"
                      value={linkUrl}
                      onChange={e => { setLinkUrl(e.target.value); setAddJobError(''); }}
                      onKeyDown={e => e.key === 'Enter' && handleAddFromUrl()}
                      placeholder="Paste job URL to add..."
                      disabled={addingJob}
                      style={{
                        flex: 1, padding: '8px 12px', border: '1px solid #ddd',
                        borderRadius: '6px', fontSize: '13px', fontFamily: 'inherit',
                        background: addingJob ? '#f9f9f9' : '#fff',
                      }}
                    />
                    <button
                      onClick={handleAddFromUrl}
                      disabled={addingJob || !linkUrl.trim()}
                      style={{
                        padding: '8px 14px', borderRadius: '6px', border: 'none',
                        background: addingJob || !linkUrl.trim() ? '#e2e2e2' : '#3B82F6',
                        color: '#fff', cursor: addingJob || !linkUrl.trim() ? 'default' : 'pointer',
                        fontSize: '13px', fontWeight: '500', whiteSpace: 'nowrap',
                      }}
                    >
                      {addingJob ? 'Adding...' : '+ Add'}
                    </button>
                    </>
                    ) : (
                      <span style={{ flex: 1, fontSize: '13px', color: 'var(--text-muted)', padding: '8px 0' }}>
                        URL parsing is a Pro feature. <a href="/#pricing" style={{ color: 'var(--accent)' }}>Upgrade</a>
                      </span>
                    )}
                    <button
                      className="mobile-hide"
                      onClick={handleAddManualRow}
                      style={{
                        padding: '8px 14px', borderRadius: '6px', border: '1px solid #ddd',
                        background: '#fff', color: '#333', cursor: 'pointer',
                        fontSize: '13px', fontWeight: '500', whiteSpace: 'nowrap',
                      }}
                    >
                      + Manual
                    </button>
                  </div>
                  {addJobError && (
                    <div style={{ color: '#C53030', fontSize: '12px', padding: '0 12px 8px' }}>{addJobError}</div>
                  )}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {deleteConfirm.show && (
        <div className="confirm-overlay" onClick={() => setDeleteConfirm({ show: false, appId: null, jobTitle: '', company: '' })}>
          <div className="confirm-dialog" onTouchEnd={e => e.stopPropagation()} onClick={e => e.stopPropagation()}>
            <div className="confirm-title">Remove Application</div>
            <div className="confirm-message">Remove {deleteConfirm.jobTitle ? `"${deleteConfirm.jobTitle}"` : 'this application'}{deleteConfirm.company ? ` at ${deleteConfirm.company}` : ''} from tracker?</div>
            <div className="confirm-actions">
              <button className="confirm-btn confirm-btn-cancel" onClick={() => setDeleteConfirm({ show: false, appId: null, jobTitle: '', company: '' })}>Cancel</button>
              <button className="confirm-btn confirm-btn-delete" onTouchEnd={e => { e.preventDefault(); e.stopPropagation(); handleDeleteConfirm(); }} onClick={handleDeleteConfirm}>Delete</button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default HomeScreen;
