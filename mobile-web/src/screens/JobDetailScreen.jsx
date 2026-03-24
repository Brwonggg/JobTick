import { useState, useEffect } from 'react';
import { useParams, useLocation, useNavigate } from 'react-router-dom';
import { useQuery } from 'convex/react';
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

  // Redirect desktop to ApplyScreen
  useEffect(() => {
    if (!isMobile) navigate(`/apply/${jobId}`, { replace: true, state });
  }, [isMobile, jobId, navigate, state]);

  // Reactive DB queries (fallback if state is missing)
  const jobFromQuery = useQuery(api.jobs.get, { id: jobId });
  const appFromQuery = useQuery(api.applications.getByJobId, { jobId });

  const job = jobFromQuery || state?.job;
  const app = appFromQuery || state?.app;

  if (!job) {
    return <div className="screen"><div className="loading"><div className="spinner"></div></div></div>;
  }

  const status = STATUS_OPTIONS.find(s => s.value === app?.status) || STATUS_OPTIONS[0];
  const type = TYPE_OPTIONS.find(t => t.value === job.jobType) || TYPE_OPTIONS[0];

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
        <DetailRow label="Company" value={job.company || '-'} />
        <DetailRow label="Job Title" value={job.title || '-'} />
        <DetailRow label="Type">
          <span className="status-badge" style={{ background: type.color, color: type.textColor }}>{type.label}</span>
        </DetailRow>
        <DetailRow label="Salary" value={job.salaryRange || '-'} />
        <DetailRow label="Status">
          <span className="status-badge" style={{ background: status.color, color: status.textColor }}>{status.label}</span>
        </DetailRow>
        <DetailRow label="Location" value={job.location || '-'} />
        <DetailRow label="Date Applied" value={app?.appliedAt ? new Date(app.appliedAt).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' }) : '-'} />
        <DetailRow label="Notes" value={app?.notes || '-'} />
        {job.sourceUrl && (
          <DetailRow label="Source">
            <a href={job.sourceUrl} target="_blank" rel="noopener noreferrer" style={{ color: 'var(--accent)', wordBreak: 'break-all' }}>
              {job.sourceUrl}
            </a>
          </DetailRow>
        )}
      </div>
    </div>
  );
}

function DetailRow({ label, value, children }) {
  return (
    <div style={{ borderBottom: '1px solid #f0f0f0', paddingBottom: '12px' }}>
      <div style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '4px', fontWeight: '500' }}>{label}</div>
      <div style={{ fontSize: '15px', color: 'var(--text)' }}>{children || value}</div>
    </div>
  );
}

export default JobDetailScreen;
