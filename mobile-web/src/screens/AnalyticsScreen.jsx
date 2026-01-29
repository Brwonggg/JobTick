import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { applicationAPI } from '../services/api';

function AnalyticsScreen() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    applied: 12,
    interview: 6,
    offer: 2,
    rejected: 5,
  });
  const [editingField, setEditingField] = useState(null);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const applications = await applicationAPI.list();
      const counts = {
        applied: applications.filter(a => a.status === 'applied').length,
        interview: applications.filter(a => a.status === 'interview').length,
        offer: applications.filter(a => a.status === 'offer').length,
        rejected: applications.filter(a => a.status === 'rejected').length,
      };
      if (applications.length > 0) setStats(counts);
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

  const handleStatChange = (field, value) => {
    const numValue = parseInt(value) || 0;
    setStats(prev => ({ ...prev, [field]: numValue }));
  };

  const handleStatClick = (field) => {
    if (field === 'total') return; // total is auto-calculated
    setEditingField(field);
  };

  const handleStatBlur = () => {
    setEditingField(null);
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
      {/* Sankey Diagram - Editable */}
      <div className="card card-compact">
        <div className="card-header compact">
          <div className="card-title" style={{ fontWeight: '600' }}>Application Flow</div>

        </div>
        <div className="sankey-flow">
          {/* Source Node */}
          <div className="sankey-column source">
            <div className="sankey-node total">
              <span className="node-value">{total}</span>
              <span className="node-label">Applied</span>
            </div>
          </div>

          {/* Flow Lines SVG */}
          <div className="sankey-lines">
            <svg viewBox="0 0 100 200" preserveAspectRatio="none">
              <path d="M0,100 C50,100 50,25 100,25" stroke="#93C5FD" strokeWidth={Math.max(2, (stats.applied / total) * 20)} fill="none" opacity="0.7"/>
              <path d="M0,100 C50,100 50,75 100,75" stroke="#FCD34D" strokeWidth={Math.max(2, (stats.interview / total) * 20)} fill="none" opacity="0.7"/>
              <path d="M0,100 C50,100 50,125 100,125" stroke="#FCA5A5" strokeWidth={Math.max(2, (stats.rejected / total) * 20)} fill="none" opacity="0.7"/>
              <path d="M0,100 C50,100 50,175 100,175" stroke="#6EE7B7" strokeWidth={Math.max(2, (stats.offer / total) * 20)} fill="none" opacity="0.7"/>
            </svg>
          </div>

          {/* Target Nodes */}
          <div className="sankey-column targets">
            <div
              className="sankey-node editable in-progress"
              onClick={() => handleStatClick('applied')}
            >
              {editingField === 'applied' ? (
                <input
                  type="number"
                  value={stats.applied}
                  onChange={(e) => handleStatChange('applied', e.target.value)}
                  onBlur={handleStatBlur}
                  autoFocus
                  className="node-input"
                />
              ) : (
                <span className="node-value">{stats.applied}</span>
              )}
              <span className="node-label">In Progress</span>
            </div>
            <div
              className="sankey-node editable interview"
              onClick={() => handleStatClick('interview')}
            >
              {editingField === 'interview' ? (
                <input
                  type="number"
                  value={stats.interview}
                  onChange={(e) => handleStatChange('interview', e.target.value)}
                  onBlur={handleStatBlur}
                  autoFocus
                  className="node-input"
                />
              ) : (
                <span className="node-value">{stats.interview}</span>
              )}
              <span className="node-label">Interview</span>
            </div>
            <div
              className="sankey-node editable rejected"
              onClick={() => handleStatClick('rejected')}
            >
              {editingField === 'rejected' ? (
                <input
                  type="number"
                  value={stats.rejected}
                  onChange={(e) => handleStatChange('rejected', e.target.value)}
                  onBlur={handleStatBlur}
                  autoFocus
                  className="node-input"
                />
              ) : (
                <span className="node-value">{stats.rejected}</span>
              )}
              <span className="node-label">Rejected</span>
            </div>
            <div
              className="sankey-node editable offer"
              onClick={() => handleStatClick('offer')}
            >
              {editingField === 'offer' ? (
                <input
                  type="number"
                  value={stats.offer}
                  onChange={(e) => handleStatChange('offer', e.target.value)}
                  onBlur={handleStatBlur}
                  autoFocus
                  className="node-input"
                />
              ) : (
                <span className="node-value">{stats.offer}</span>
              )}
              <span className="node-label">Offer</span>
            </div>
          </div>
        </div>
      </div>

      {/* Conversion Metrics */}
      <div className="card">
        <div className="card-title" style={{ fontWeight: '600' }}>Conversion Rates</div>
        <div className="metrics-list">
          <div className="metric-item">
            <div className="metric-label">Application → Interview</div>
            <div className="metric-bar">
              <div
                className="metric-fill interview"
                style={{ width: `${total > 0 ? (stats.interview / total) * 100 : 0}%` }}
              ></div>
            </div>
            <div className="metric-value">
              {total > 0 ? Math.round((stats.interview / total) * 100) : 0}%
            </div>
          </div>
          <div className="metric-item">
            <div className="metric-label">Interview → Offer</div>
            <div className="metric-bar">
              <div
                className="metric-fill offer"
                style={{ width: `${stats.interview > 0 ? (stats.offer / stats.interview) * 100 : 0}%` }}
              ></div>
            </div>
            <div className="metric-value">
              {stats.interview > 0 ? Math.round((stats.offer / stats.interview) * 100) : 0}%
            </div>
          </div>
          <div className="metric-item">
            <div className="metric-label">Overall Success Rate</div>
            <div className="metric-bar">
              <div
                className="metric-fill success"
                style={{ width: `${total > 0 ? (stats.offer / total) * 100 : 0}%` }}
              ></div>
            </div>
            <div className="metric-value">
              {total > 0 ? Math.round((stats.offer / total) * 100) : 0}%
            </div>
          </div>
        </div>
      </div>

      {/* Advanced Metrics */}
      <div className="card">
        <div className="card-title" style={{ fontWeight: '600' }}>Advanced Metrics</div>
        <div className="advanced-metrics">
          <div className="adv-metric">
            <div className="adv-metric-icon">📅</div>
            <div className="adv-metric-info">
              <div className="adv-metric-value">7 days</div>
              <div className="adv-metric-label">Avg. Response Time</div>
            </div>
          </div>
          <div className="adv-metric">
            <div className="adv-metric-icon">🎯</div>
            <div className="adv-metric-info">
              <div className="adv-metric-value">85%</div>
              <div className="adv-metric-label">Resume Match Score</div>
            </div>
          </div>
          <div className="adv-metric">
            <div className="adv-metric-icon">📈</div>
            <div className="adv-metric-info">
              <div className="adv-metric-value">+23%</div>
              <div className="adv-metric-label">vs. Last Month</div>
            </div>
          </div>
          <div className="adv-metric">
            <div className="adv-metric-icon">🏆</div>
            <div className="adv-metric-info">
              <div className="adv-metric-value">Tech</div>
              <div className="adv-metric-label">Top Industry</div>
            </div>
          </div>
        </div>
      </div>

    </div>
  );
}

export default AnalyticsScreen;
