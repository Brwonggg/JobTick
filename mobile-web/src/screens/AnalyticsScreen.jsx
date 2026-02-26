import { useMemo } from 'react';
import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';

function AnalyticsScreen() {
  const applications = useQuery(api.applications.list) ?? [];
  const loading = applications === undefined;

  const appliedApps = applications.filter(a => a.status !== 'saved');

  const stats = useMemo(() => ({
    applied: appliedApps.filter(a => a.status === 'applied').length,
    interview: appliedApps.filter(a => ['interview_scheduled', 'interviewed'].includes(a.status)).length,
    offer: appliedApps.filter(a => a.status === 'accepted').length,
    rejected: appliedApps.filter(a => ['rejected', 'no_reply'].includes(a.status)).length,
  }), [appliedApps]);

  const total = stats.applied + stats.interview + stats.offer + stats.rejected;

  if (loading) {
    return (
      <div className="screen" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <div className="loading"><div className="spinner"></div><p>Loading analytics...</p></div>
      </div>
    );
  }

  return (
    <div className="screen screen-flex">
      <div className="card card-compact" style={{ flex: 1 }}>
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
    </div>
  );
}

export default AnalyticsScreen;
