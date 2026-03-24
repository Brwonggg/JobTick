import { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';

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

function JobDetailScreen() {
  const { jobId } = useParams();
  const { state } = useLocation();
  const navigate = useNavigate();

  const [isMobile, setIsMobile] = useState(() => typeof window !== 'undefined' && window.innerWidth <= 768);
  useEffect(() => {
    const mql = window.matchMedia('(max-width: 768px)');
    const handler = (e) => setIsMobile(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  useEffect(() => {
    if (!isMobile) navigate(`/apply/${jobId}`, { replace: true, state });
  }, [isMobile, jobId, navigate, state]);

  // Reactive DB queries — always the source of truth for display
  const jobFromQuery = useQuery(api.jobs.get, { id: jobId });
  const appFromQuery = useQuery(api.applications.getByJobId, { jobId });

  const job = jobFromQuery || state?.job;
  const app = appFromQuery || state?.app;

  // Mutations
  const updateJob = useMutation(api.jobs.updateJob);
  const updateApplication = useMutation(api.applications.update);

  // Only track which field is editing and its temporary value
  const [editing, setEditing] = useState(null);
  const [editValue, setEditValue] = useState('');

  if (!job) {
    return <div className="screen"><div className="loading"><div className="spinner"></div></div></div>;
  }

  const currentStatus = STATUS_OPTIONS.find(s => s.value === app?.status) || STATUS_OPTIONS[0];
  const currentType = TYPE_OPTIONS.find(t => t.value === job.jobType) || TYPE_OPTIONS[0];

  const startEdit = (field, currentValue) => {
    setEditing(field);
    setEditValue(currentValue || '');
  };

  const saveAndClose = async (field) => {
    const value = editValue;
    setEditing(null);
    try {
      if (field === 'company' && value !== (job.company || '')) await updateJob({ id: jobId, company: value });
      if (field === 'title' && value !== (job.title || '')) await updateJob({ id: jobId, title: value });
      if (field === 'salary' && value !== (job.salaryRange || '')) await updateJob({ id: jobId, salaryRange: value });
      if (field === 'location' && value !== (job.location || '')) await updateJob({ id: jobId, location: value });
      if (field === 'notes' && app?._id && value !== (app.notes || '')) await updateApplication({ id: app._id, notes: value });
    } catch (err) {
      console.error(`Failed to update ${field}:`, err);
    }
  };

  const handleStatusChange = async (newStatus) => {
    if (!app?._id) return;
    setEditing(null);
    try {
      const updates = { id: app._id, status: newStatus };
      if (!app.appliedAt && newStatus !== 'not_started') updates.appliedAt = Date.now();
      await updateApplication(updates);
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleTypeChange = async (newType) => {
    setEditing(null);
    try {
      await updateJob({ id: jobId, jobType: newType });
    } catch (err) {
      console.error('Failed to update type:', err);
    }
  };

  return (
    <div className="screen">
      <div className="apply-compact-header">
        <button className="apply-back-btn" onClick={() => navigate(-1)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
        <div>
          <span className="apply-compact-title">{job.title || 'Untitled'}</span>
          <span className="apply-compact-sep">at</span>
          <span className="apply-compact-company">{job.company || 'Unknown'}</span>
        </div>
      </div>

      <div className="card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
        {/* Company */}
        <EditableRow label="Company" editing={editing === 'company'}
          onTap={() => startEdit('company', job.company)}
          display={job.company || '-'}
          input={<input className="notes-input" value={editValue} onChange={e => setEditValue(e.target.value)}
            onBlur={() => saveAndClose('company')}
            onKeyDown={e => e.key === 'Enter' && e.target.blur()} autoFocus />}
        />

        {/* Job Title */}
        <EditableRow label="Job Title" editing={editing === 'title'}
          onTap={() => startEdit('title', job.title)}
          display={job.title || '-'}
          input={<input className="notes-input" value={editValue} onChange={e => setEditValue(e.target.value)}
            onBlur={() => saveAndClose('title')}
            onKeyDown={e => e.key === 'Enter' && e.target.blur()} autoFocus />}
        />

        {/* Type */}
        <div style={{ borderBottom: '1px solid #f0f0f0', paddingBottom: '12px' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: '500' }}>Type</div>
          {editing === 'type' ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {TYPE_OPTIONS.map(opt => (
                <span key={opt.value} className="status-badge" style={{ background: opt.color, color: opt.textColor, cursor: 'pointer' }}
                  onClick={() => handleTypeChange(opt.value)}>{opt.label}</span>
              ))}
            </div>
          ) : (
            <div onClick={() => setEditing('type')} style={{ cursor: 'pointer' }}>
              <span className="status-badge" style={{ background: currentType.color, color: currentType.textColor }}>{currentType.label} ▾</span>
            </div>
          )}
        </div>

        {/* Salary */}
        <EditableRow label="Salary" editing={editing === 'salary'}
          onTap={() => startEdit('salary', job.salaryRange)}
          display={job.salaryRange || '-'}
          input={<input className="notes-input" value={editValue} onChange={e => setEditValue(e.target.value)}
            onBlur={() => saveAndClose('salary')}
            onKeyDown={e => e.key === 'Enter' && e.target.blur()} autoFocus />}
        />

        {/* Status */}
        <div style={{ borderBottom: '1px solid #f0f0f0', paddingBottom: '12px' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: '500' }}>Status</div>
          {editing === 'status' ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {STATUS_OPTIONS.map(opt => (
                <span key={opt.value} className="status-badge" style={{ background: opt.color, color: opt.textColor, cursor: 'pointer' }}
                  onClick={() => handleStatusChange(opt.value)}>{opt.label}</span>
              ))}
            </div>
          ) : (
            <div onClick={() => setEditing('status')} style={{ cursor: 'pointer' }}>
              <span className="status-badge" style={{ background: currentStatus.color, color: currentStatus.textColor }}>{currentStatus.label} ▾</span>
            </div>
          )}
        </div>

        {/* Location */}
        <EditableRow label="Location" editing={editing === 'location'}
          onTap={() => startEdit('location', job.location)}
          display={job.location || '-'}
          input={<input className="notes-input" value={editValue} onChange={e => setEditValue(e.target.value)}
            onBlur={() => saveAndClose('location')}
            onKeyDown={e => e.key === 'Enter' && e.target.blur()} autoFocus />}
        />

        {/* Date Applied */}
        <div style={{ borderBottom: '1px solid #f0f0f0', paddingBottom: '12px' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: '500' }}>Date Applied</div>
          <div style={{ fontSize: '15px', color: 'var(--text)' }}>
            {app?.appliedAt ? new Date(app.appliedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : '-'}
          </div>
        </div>

        {/* Notes */}
        <div style={{ borderBottom: '1px solid #f0f0f0', paddingBottom: '12px' }}>
          <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: '500' }}>Notes</div>
          {editing === 'notes' ? (
            <textarea className="notes-textarea" value={editValue} onChange={e => setEditValue(e.target.value)}
              onBlur={() => saveAndClose('notes')}
              autoFocus style={{ width: '100%', minHeight: '80px', fontSize: '15px', fontFamily: 'inherit', border: '1px solid #ddd', borderRadius: '6px', padding: '8px', boxSizing: 'border-box' }} />
          ) : (
            <div onClick={() => startEdit('notes', app?.notes)} style={{ fontSize: '15px', color: 'var(--text)', cursor: 'pointer', whiteSpace: 'pre-wrap' }}>
              {app?.notes || 'Tap to add notes...'}
            </div>
          )}
        </div>

        {/* Source Link */}
        {job.sourceUrl && (
          <div style={{ paddingBottom: '12px' }}>
            <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: '500' }}>Source</div>
            <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)', wordBreak: 'break-all', fontSize: '15px' }}>
              {job.sourceUrl}
            </a>
          </div>
        )}
      </div>
    </div>
  );
}

function EditableRow({ label, editing, onTap, display, input }) {
  return (
    <div style={{ borderBottom: '1px solid #f0f0f0', paddingBottom: '12px' }}>
      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: '500' }}>{label}</div>
      {editing ? input : (
        <div onClick={onTap} style={{ fontSize: '15px', color: 'var(--text)', cursor: 'pointer' }}>{display}</div>
      )}
    </div>
  );
}

export default JobDetailScreen;
