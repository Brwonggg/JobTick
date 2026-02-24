import { useState, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';

const STATUS_OPTIONS = [
  { value: 'not_started', label: 'Not Started', color: '#E2E2E2', textColor: '#555' },
  { value: 'applied', label: 'Applied', color: '#D3E5FF', textColor: '#1A56DB' },
  { value: 'interview_scheduled', label: 'Interview Scheduled', color: '#FFD4D4', textColor: '#C53030' },
  { value: 'interviewed', label: 'Interviewed', color: '#FFEAB6', textColor: '#B45309' },
  { value: 'accepted', label: 'Accepted', color: '#D1FAE5', textColor: '#065F46' },
  { value: 'rejected', label: 'Rejected', color: '#FEE2E2', textColor: '#991B1B' },
  { value: 'no_reply', label: 'No Reply', color: '#F0F0F0', textColor: '#777' },
];

function TrackerRow({ app, job, index, onStatusChange, onNoteSave, onDeleteRequest }) {
  const navigate = useNavigate();
  const [showDropdown, setShowDropdown] = useState(false);
  const [notes, setNotes] = useState(app.notes || '');
  const [editingNotes, setEditingNotes] = useState(false);
  const [dropdownPos, setDropdownPos] = useState({ top: 0, left: 0 });
  const badgeRef = useRef(null);
  const dropdownRef = useRef(null);

  const currentStatus = STATUS_OPTIONS.find(s => s.value === app.status) || STATUS_OPTIONS[0];

  const handleBadgeClick = () => {
    if (!showDropdown && badgeRef.current) {
      const rect = badgeRef.current.getBoundingClientRect();
      setDropdownPos({ top: rect.bottom + 4, left: rect.left });
    }
    setShowDropdown(!showDropdown);
  };

  const handleNoteBlur = () => {
    setEditingNotes(false);
    if (notes !== (app.notes || '')) {
      onNoteSave(app._id, notes);
    }
  };

  return (
    <tr>
      <td style={{ color: '#aaa', fontSize: '12px', textAlign: 'center', width: '36px' }}>{index}</td>
      <td className="tracker-cell-company">
        <span style={{ cursor: 'pointer' }} onClick={() => navigate(`/apply/${app.jobId}`, { state: { job } })}>
          {job?.company || '-'}
        </span>
      </td>
      <td>{job?.title || '-'}</td>
      <td>{job?.salaryRange || '-'}</td>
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
                  onClick={() => { onStatusChange(app._id, opt.value); setShowDropdown(false); }}
                >
                  {opt.label}
                </div>
              ))}
            </div>
          )}
        </div>
      </td>
      <td>{job?.location || '-'}</td>
      <td>{app.appliedAt ? new Date(app.appliedAt).toLocaleDateString() : '-'}</td>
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
          onClick={() => onDeleteRequest(app._id, job?.title || '', job?.company || '')}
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
  const [deleteConfirm, setDeleteConfirm] = useState({ show: false, appId: null, jobTitle: '', company: '' });
  const [showConversionPopover, setShowConversionPopover] = useState(false);

  // Convex reactive queries
  const applications = useQuery(api.applications.list) ?? [];
  const jobs = useQuery(api.jobs.list, { limit: 200 }) ?? [];

  const updateApplication = useMutation(api.applications.update);
  const removeApplication = useMutation(api.applications.remove);

  const loading = applications === undefined || jobs === undefined;

  // Map jobId to job for quick lookup
  const jobMap = useMemo(() => {
    const m = new Map();
    jobs.forEach(j => m.set(j._id, j));
    return m;
  }, [jobs]);

  const appliedApps = applications.filter(a => a.status !== 'saved');

  const stats = useMemo(() => ({
    applied: appliedApps.filter(a => a.status === 'applied').length,
    interview: appliedApps.filter(a => ['interview_scheduled', 'interviewed'].includes(a.status)).length,
    offer: appliedApps.filter(a => a.status === 'accepted').length,
    rejected: appliedApps.filter(a => ['rejected', 'no_reply'].includes(a.status)).length,
  }), [appliedApps]);

  const total = stats.applied + stats.interview + stats.offer + stats.rejected;

  const handleStatusChange = async (appId, newStatus) => {
    try {
      await updateApplication({ id: appId, status: newStatus });
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleNoteSave = async (appId, notes) => {
    try {
      await updateApplication({ id: appId, notes });
    } catch (err) {
      console.error('Failed to save notes:', err);
    }
  };

  const handleDeleteRequest = (appId, jobTitle, company) => {
    setDeleteConfirm({ show: true, appId, jobTitle, company });
  };

  const handleDeleteConfirm = async () => {
    try {
      await removeApplication({ id: deleteConfirm.appId });
    } catch (err) {
      console.error('Failed to delete application:', err);
    }
    setDeleteConfirm({ show: false, appId: null, jobTitle: '', company: '' });
  };

  if (loading) {
    return (
      <div className="screen" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <div className="loading"><div className="spinner"></div><p>Loading analytics...</p></div>
      </div>
    );
  }

  return (
    <div className="screen screen-flex">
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
                <th>#</th><th>Name</th><th>Job Title</th><th>Salary</th>
                <th>Status</th><th>Location</th><th>Date Applied</th><th>Notes</th><th></th>
              </tr>
            </thead>
            <tbody>
              {appliedApps.length === 0 ? (
                <tr>
                  <td colSpan="9" style={{ padding: '20px', textAlign: 'center', color: '#888' }}>
                    No applied jobs yet. Apply to jobs and track your applications here.
                  </td>
                </tr>
              ) : (
                appliedApps.map((app, i) => (
                  <TrackerRow
                    key={app._id}
                    app={app}
                    job={jobMap.get(app.jobId)}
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
            <div className="sankey-node in-progress"><span className="node-value">{stats.applied}</span><span className="node-label">In Progress</span></div>
            <div className="sankey-node interview"><span className="node-value">{stats.interview}</span><span className="node-label">Interview</span></div>
            <div className="sankey-node rejected"><span className="node-value">{stats.rejected}</span><span className="node-label">Rejected</span></div>
            <div className="sankey-node offer"><span className="node-value">{stats.offer}</span><span className="node-label">Offer</span></div>
          </div>
        </div>
      </div>

      {deleteConfirm.show && (
        <div className="confirm-overlay" onClick={() => setDeleteConfirm({ show: false, appId: null, jobTitle: '', company: '' })}>
          <div className="confirm-dialog" onClick={e => e.stopPropagation()}>
            <div className="confirm-title">Remove Application</div>
            <div className="confirm-message">Remove "{deleteConfirm.jobTitle}" at {deleteConfirm.company} from tracker?</div>
            <div className="confirm-actions">
              <button className="confirm-btn confirm-btn-cancel" onClick={() => setDeleteConfirm({ show: false, appId: null, jobTitle: '', company: '' })}>Cancel</button>
              <button className="confirm-btn confirm-btn-delete" onClick={handleDeleteConfirm}>Delete</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AnalyticsScreen;
