import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { applicationAPI, jobAPI } from '../services/api';

const STATUS_OPTIONS = [
  { value: 'not_started', label: 'Not Started', color: '#E2E2E2', textColor: '#555' },
  { value: 'applied', label: 'Applied', color: '#D3E5FF', textColor: '#1A56DB' },
  { value: 'interview_scheduled', label: 'Interview Scheduled', color: '#FFD4D4', textColor: '#C53030' },
  { value: 'interviewed', label: 'Interviewed', color: '#FFEAB6', textColor: '#B45309' },
  { value: 'accepted', label: 'Accepted', color: '#D1FAE5', textColor: '#065F46' },
  { value: 'rejected', label: 'Rejected', color: '#FEE2E2', textColor: '#991B1B' },
  { value: 'no_reply', label: 'No Reply', color: '#F0F0F0', textColor: '#777' },
];

function TrackerRow({ job, index, onStatusChange, onNoteSave, onDeleteRequest }) {
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);
  const [notes, setNotes] = useState(job.appNotes || '');
  const [editingNotes, setEditingNotes] = useState(false);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });
  const badgeRef = useRef(null);

  const dropdownRef = useRef(null);
  const currentStatus = STATUS_OPTIONS.find(s => s.value === job.appStatus) || STATUS_OPTIONS[0];

  useEffect(() => {
    if (!showDropdown) return;
    const handleClickOutside = (e) => {
      if (badgeRef.current && badgeRef.current.contains(e.target)) return;
      if (dropdownRef.current && dropdownRef.current.contains(e.target)) return;
      setShowDropdown(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [showDropdown]);

  const handleBadgeClick = () => {
    if (!showDropdown && badgeRef.current) {
      const rect = badgeRef.current.getBoundingClientRect();
      setDropdownPos({ top: rect.bottom + 4, left: rect.left });
    }
    setShowDropdown(!showDropdown);
  };

  const handleNoteBlur = () => {
    setEditingNotes(false);
    if (notes !== (job.appNotes || '')) {
      onNoteSave(job.appId, notes);
    }
  };

  return (
    <tr>
      <td style={{ color: '#aaa', fontSize: '12px', textAlign: 'center', width: '36px' }}>{index}</td>
      <td className="tracker-cell-company">
        <span
          style={{ cursor: 'pointer' }}
          onClick={() => navigate(`/apply/${job.id}`, { state: { job } })}
        >
          {job.company}
        </span>
      </td>
      <td>{job.title}</td>
      <td>{job.salary || job.salary_range || '-'}</td>
      <td className="tracker-cell-status">
        <div className="status-badge-wrapper">
          <span
            ref={badgeRef}
            className="status-badge"
            style={{ background: currentStatus.color, color: currentStatus.textColor }}
            onClick={handleBadgeClick}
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
                  onClick={() => {
                    onStatusChange(job.appId, opt.value);
                    setShowDropdown(false);
                  }}
                >
                  {opt.label}
                </div>
              ))}
            </div>
          )}
        </div>
      </td>
      <td>{job.location || '-'}</td>
      <td>{job.appStatus !== 'not_started' ? new Date(job.statusChangedAt || job.appliedAt).toLocaleDateString() : '-'}</td>
      <td className="tracker-cell-notes">
        {editingNotes ? (
          <input
            className="notes-input"
            value={notes}
            onChange={e => setNotes(e.target.value)}
            onBlur={handleNoteBlur}
            onKeyDown={e => e.key === 'Enter' && e.target.blur()}
            autoFocus
          />
        ) : (
          <span className="notes-display" onClick={() => setEditingNotes(true)}>
            {notes || 'Click to add...'}
          </span>
        )}
      </td>
      <td className="tracker-cell-actions">
        <button
          className="delete-row-btn"
          onClick={() => onDeleteRequest(job.appId, job.title, job.company)}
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

function AnalyticsScreen() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [appliedJobs, setAppliedJobs] = useState([]);
  const [deleteConfirm, setDeleteConfirm] = useState({ show: false, appId: null, jobTitle: '', company: '' });
  const [showConversionPopover, setShowConversionPopover] = useState(false);

  const stats = useMemo(() => ({
    applied: appliedJobs.filter(j => j.appStatus === 'applied').length,
    interview: appliedJobs.filter(j => ['interview_scheduled', 'interviewed', 'interview'].includes(j.appStatus)).length,
    offer: appliedJobs.filter(j => ['accepted', 'offer'].includes(j.appStatus)).length,
    rejected: appliedJobs.filter(j => ['rejected', 'no_reply'].includes(j.appStatus)).length,
  }), [appliedJobs]);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const applications = await applicationAPI.list();
      const appliedApplications = applications.filter(app => app.status !== 'saved');

      // Load applied jobs with their job details
      const jobDetails = await Promise.all(
        appliedApplications.map(app => jobAPI.get(app.job_id).catch(() => null))
      );
      const appliedWithDetails = appliedApplications
        .map((app, i) => jobDetails[i] ? { ...jobDetails[i], appliedAt: app.created_at, appStatus: app.status, appId: app.id, appNotes: app.notes } : null)
        .filter(Boolean);
      setAppliedJobs(appliedWithDetails);
    } catch (err) {
      console.error('Failed to load data:', err);
      if (err.response?.status === 401) {
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  // Total is always derived from sub-categories
  const total = stats.applied + stats.interview + stats.offer + stats.rejected;

  const handleStatusChange = async (appId, newStatus) => {
    try {
      await applicationAPI.update(appId, { status: newStatus });
      setAppliedJobs(prev => prev.map(j => {
        if (j.appId !== appId) return j;
        // Record the date when status first moves away from not_started
        const statusChangedAt = newStatus === 'not_started'
          ? null
          : (j.statusChangedAt || (j.appStatus === 'not_started' ? new Date().toISOString() : j.statusChangedAt));
        return { ...j, appStatus: newStatus, statusChangedAt };
      }));
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleNoteSave = async (appId, notes) => {
    try {
      await applicationAPI.update(appId, { notes });
      setAppliedJobs(prev => prev.map(j =>
        j.appId === appId ? { ...j, appNotes: notes } : j
      ));
    } catch (err) {
      console.error('Failed to save notes:', err);
    }
  };

  const handleDeleteRequest = (appId, jobTitle, company) => {
    setDeleteConfirm({ show: true, appId, jobTitle, company });
  };

  const handleDeleteConfirm = async () => {
    try {
      await applicationAPI.delete(deleteConfirm.appId);
      setAppliedJobs(prev => prev.filter(j => j.appId !== deleteConfirm.appId));
    } catch (err) {
      console.error('Failed to delete application:', err);
      alert('Failed to delete application. Please try again.');
    }
    setDeleteConfirm({ show: false, appId: null, jobTitle: '', company: '' });
  };

  const handleDeleteCancel = () => {
    setDeleteConfirm({ show: false, appId: null, jobTitle: '', company: '' });
  };

  if (loading) {
    return (
      <div className="screen" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <div className="loading">
          <div className="spinner"></div>
          <p>Loading analytics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="screen screen-flex">
      {/* Applied Jobs Table */}
      <div className="card card-compact">
        <div className="card-title" style={{ fontWeight: '600', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          Applied Jobs
          <div
            className="conversion-popover-trigger"
            onMouseEnter={() => setShowConversionPopover(true)}
            onMouseLeave={() => setShowConversionPopover(false)}
          >
            <span style={{ fontSize: '15px', fontWeight: '700', letterSpacing: '-0.5px' }}>%</span>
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
        </div>
        <div className="tracker-wrapper">
          <table className="tracker-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Job Title</th>
                <th>Salary</th>
                <th>Status</th>
                <th>Location</th>
                <th>Date Applied</th>
                <th>Notes</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {appliedJobs.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ padding: '20px', textAlign: 'center', color: '#888' }}>
                    No applied jobs yet. Apply to jobs and track your applications here.
                  </td>
                </tr>
              ) : (
                appliedJobs.map((job, i) => (
                  <TrackerRow
                    key={job.appId}
                    job={job}
                    index={i + 1}
                    onStatusChange={handleStatusChange}
                    onNoteSave={handleNoteSave}
                    onDeleteRequest={handleDeleteRequest}
                  />
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Application Flow Diagram */}
      <div className="card card-compact">
        <div className="card-header compact">
          <div className="card-title" style={{ fontWeight: '600' }}>Application Flow</div>
        </div>
        <div className="sankey-flow">
          <div className="sankey-column source">
            <div className="sankey-node total">
              <span className="node-value">{total}</span>
              <span className="node-label">Applied</span>
            </div>
          </div>
          <div className="sankey-lines">
            <svg viewBox="0 0 100 200" preserveAspectRatio="none">
              <path d="M0,100 C50,100 50,25 100,25" stroke="#93C5FD" strokeWidth={Math.max(2, total > 0 ? (stats.applied / total) * 20 : 2)} fill="none" opacity="0.7"/>
              <path d="M0,100 C50,100 50,75 100,75" stroke="#FCD34D" strokeWidth={Math.max(2, total > 0 ? (stats.interview / total) * 20 : 2)} fill="none" opacity="0.7"/>
              <path d="M0,100 C50,100 50,125 100,125" stroke="#FCA5A5" strokeWidth={Math.max(2, total > 0 ? (stats.rejected / total) * 20 : 2)} fill="none" opacity="0.7"/>
              <path d="M0,100 C50,100 50,175 100,175" stroke="#6EE7B7" strokeWidth={Math.max(2, total > 0 ? (stats.offer / total) * 20 : 2)} fill="none" opacity="0.7"/>
            </svg>
          </div>
          <div className="sankey-column targets">
            <div className="sankey-node in-progress">
              <span className="node-value">{stats.applied}</span>
              <span className="node-label">In Progress</span>
            </div>
            <div className="sankey-node interview">
              <span className="node-value">{stats.interview}</span>
              <span className="node-label">Interview</span>
            </div>
            <div className="sankey-node rejected">
              <span className="node-value">{stats.rejected}</span>
              <span className="node-label">Rejected</span>
            </div>
            <div className="sankey-node offer">
              <span className="node-value">{stats.offer}</span>
              <span className="node-label">Offer</span>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm.show && (
        <div className="confirm-overlay" onClick={handleDeleteCancel}>
          <div className="confirm-dialog" onClick={e => e.stopPropagation()}>
            <div className="confirm-title">Remove Application</div>
            <div className="confirm-message">
              Remove "{deleteConfirm.jobTitle}" at {deleteConfirm.company} from tracker?
            </div>
            <div className="confirm-actions">
              <button className="confirm-btn confirm-btn-cancel" onClick={handleDeleteCancel}>
                Cancel
              </button>
              <button className="confirm-btn confirm-btn-delete" onClick={handleDeleteConfirm}>
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

export default AnalyticsScreen;
