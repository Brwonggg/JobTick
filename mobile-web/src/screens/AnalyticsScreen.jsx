import { useMemo, useState, useEffect } from 'react';
import { useQuery, useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useSubscription } from '../hooks/useSubscription';
import UpgradePrompt from '../components/UpgradePrompt';
import { TASK_POOL, getDailyTasks } from '../lib/dailyTasks';

/* ── palette: muted, warm tones inspired by SankeyMATIC references ── */
const PALETTE = {
  applications: { bar: '#8B8B8B', band: '#B8C4D4', label: '#444' },
  pending:      { bar: '#7BAAF7', band: '#ABCFFF', label: '#2B5EA7' },
  interviewing: { bar: '#E8A735', band: '#F5CB78', label: '#8B5E14' },
  rejected:     { bar: '#E07070', band: '#F4ADAD', label: '#943333' },
  noReply:      { bar: '#999999', band: '#C0C0C0', label: '#555555' },
  offers:       { bar: '#5BAF7C', band: '#8DD4A6', label: '#276740' },
};

/* ── layout ── */
const W = 700, H = 320;
const BAR_W = 8;
const NODE_GAP = 14;
const MIN_BAND = 5;
const LABEL_PAD = 10;

// Column x-positions (bar left edges) — lots of room between for curves
const COL = [60, 340, 560];

/* ── bezier band: organic flowing shape — wide belly, tight convergence ── */
function bandPath(x1, y1, x2, y2, h1, h2) {
  const dx = x2 - x1;
  const cp1 = dx * 0.6;
  const cp2 = dx * 0.35;
  const top = `M${x1},${y1} C${x1 + cp1},${y1} ${x2 - cp2},${y2} ${x2},${y2}`;
  const bot = `L${x2},${y2 + h2} C${x2 - cp2},${y2 + h2} ${x1 + cp1},${y1 + h1} ${x1},${y1 + h1}`;
  return `${top} ${bot} Z`;
}

/* ── distribute nodes vertically, proportional to value ── */
function layoutCol(items, height, refTotal) {
  const total = refTotal || items.reduce((s, n) => s + n.value, 0);
  const gaps = Math.max(0, items.length - 1) * NODE_GAP;
  const drawH = height - gaps;
  let y = 0;
  return items.map(item => {
    const h = total > 0 ? Math.max(MIN_BAND, (item.value / total) * drawH) : drawH / items.length;
    const node = { ...item, y, h, outY: y, inY: y };
    y += h + NODE_GAP;
    return node;
  });
}

function AnalyticsScreen() {
  const { isPremium, canUseAnalytics, isLoading: subLoading } = useSubscription();
  const applications = useQuery(api.applications.list) ?? [];
  const loading = applications === undefined;
  const appliedApps = applications.filter(a => a.status !== 'saved');

  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth <= 768
  );

  useEffect(() => {
    const mql = window.matchMedia('(max-width: 768px)');
    const handler = (e) => setIsMobile(e.matches);
    mql.addEventListener('change', handler);
    return () => mql.removeEventListener('change', handler);
  }, []);

  /* ── daily tasks (used on mobile only, but hooks must be called unconditionally) ── */
  const todayKey = new Date().toLocaleDateString('en-CA');
  const [tasks] = useState(() => getDailyTasks(TASK_POOL, 3));
  const todayTaskIds = tasks.map(t => t.id);
  const dailyCompletion = useQuery(api.dailyActions.getDailyCompletion, { date: todayKey });
  const toggleMutation = useMutation(api.dailyActions.toggleTaskCompletion);
  const completedTaskIds = dailyCompletion?.completedTaskIds ?? [];

  const toggleTask = (taskId) => {
    toggleMutation({ date: todayKey, taskId, todayTaskIds });
  };

  const stats = useMemo(() => {
    const pending = appliedApps.filter(a => a.status === 'applied').length;
    const interviewing = appliedApps.filter(a => ['interview_scheduled', 'interviewed'].includes(a.status)).length;
    const rejected = appliedApps.filter(a => a.status === 'rejected').length;
    const noReply = appliedApps.filter(a => a.status === 'no_reply').length;
    const offers = appliedApps.filter(a => a.status === 'accepted').length;
    return { pending, interviewing, rejected, noReply, offers };
  }, [appliedApps]);

  const total = stats.pending + stats.interviewing + stats.rejected + stats.noReply + stats.offers;

  const diagram = useMemo(() => {
    if (total === 0) return null;

    const interviewAll = stats.interviewing + stats.offers;

    const c0Frac = 0.6;
    const c0H = H * c0Frac;
    const c0Off = (H - c0H) / 2;
    const c0 = layoutCol([
      { key: 'applications', label: 'Applications', value: total, pal: PALETTE.applications },
    ], c0H).map(n => ({ ...n, y: n.y + c0Off, outY: n.outY + c0Off, inY: n.inY + c0Off }));

    const c1Items = [
      { key: 'interviewing', label: 'Interviews', value: interviewAll, pal: PALETTE.interviewing },
      { key: 'rejected',     label: 'Rejected',     value: stats.rejected,  pal: PALETTE.rejected },
      { key: 'noReply',      label: 'Ghosted',    value: stats.noReply,   pal: PALETTE.noReply },
      { key: 'pending',      label: 'Pending',      value: stats.pending,   pal: PALETTE.pending },
    ].filter(n => n.value > 0);
    const c1 = layoutCol(c1Items, H);

    const c2Items = [
      { key: 'offers', label: 'Offers', value: stats.offers, pal: PALETTE.offers },
    ].filter(n => n.value > 0);
    const intNode = c1.find(n => n.key === 'interviewing');
    const c2 = c2Items.length > 0 && intNode
      ? layoutCol(c2Items, intNode.h, interviewAll).map(n => ({ ...n, y: n.y + intNode.y, outY: n.outY + intNode.y, inY: n.inY + intNode.y }))
      : [];

    const lookup = {};
    [c0, c1, c2].forEach(col => col.forEach(n => { lookup[n.key] = n; }));

    const flowDefs = [
      ['applications', 'interviewing', interviewAll,     PALETTE.interviewing.band],
      ['applications', 'rejected',     stats.rejected,   PALETTE.rejected.band],
      ['applications', 'noReply',      stats.noReply,    PALETTE.noReply.band],
      ['applications', 'pending',      stats.pending,    PALETTE.pending.band],
      ['interviewing', 'offers',       stats.offers,     PALETTE.offers.band],
    ].filter(f => f[2] > 0);

    const flows = flowDefs.map(([sk, tk, val, color]) => {
      const src = lookup[sk], tgt = lookup[tk];
      if (!src || !tgt) return null;

      const sCol = c0.find(n => n.key === sk) ? 0 : c1.find(n => n.key === sk) ? 1 : 2;
      const tCol = c0.find(n => n.key === tk) ? 0 : c1.find(n => n.key === tk) ? 1 : 2;

      const bSrc = Math.max(MIN_BAND, (val / src.value) * src.h);
      const bTgt = Math.max(MIN_BAND, (val / tgt.value) * tgt.h);

      const y1 = src.outY;
      src.outY += bSrc;
      const y2 = tgt.inY;
      tgt.inY += bTgt;

      const x1 = COL[sCol] + BAR_W;
      const x2 = COL[tCol];

      return { d: bandPath(x1, y1, x2, y2, bSrc, bTgt), color, value: val };
    }).filter(Boolean);

    const nodes = [
      ...c0.map(n => ({ ...n, col: 0 })),
      ...c1.map(n => ({ ...n, col: 1 })),
      ...c2.map(n => ({ ...n, col: 2 })),
    ];

    return { flows, nodes };
  }, [stats, total]);

  if (loading || subLoading) {
    return (
      <div className="screen" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100%' }}>
        <div className="loading"><div className="spinner"></div><p>Loading analytics...</p></div>
      </div>
    );
  }

  if (!canUseAnalytics) {
    return (
      <div className="screen screen-flex">
        <div className="card card-compact" style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 24px' }}>
          <UpgradePrompt
            feature="Analytics"
            message="Sankey diagram analytics and conversion rate stats are available on the Pro plan. Upgrade to visualize your application pipeline."
          />
        </div>
      </div>
    );
  }

  /* ── shared Sankey SVG (horizontal, used for both mobile and desktop) ── */
  const sankeyChart = diagram && (
    <svg
      className="sankey-svg"
      viewBox={`-60 0 ${W + 60} ${H}`}
      preserveAspectRatio="xMidYMid meet"
    >
      {diagram.flows.map((f, i) => (
        <path key={i} d={f.d} fill={f.color} opacity={0.45} />
      ))}
      {diagram.nodes.map(n => {
        const barX = COL[n.col];
        const isSource = n.col === 0;
        const textX = isSource ? barX - LABEL_PAD : barX + BAR_W + LABEL_PAD;
        const anchor = isSource ? 'end' : 'start';
        const midY = n.y + n.h / 2;

        return (
          <g key={n.key}>
            <rect
              x={barX} y={n.y}
              width={BAR_W} height={n.h}
              rx={2}
              fill={n.pal.bar}
            />
            <text
              x={textX}
              y={n.h >= 30 ? midY - 2 : midY + 5}
              textAnchor={anchor}
              fontSize={18} fontWeight={700}
              fill={n.pal.label}
              style={{ fontFamily: 'inherit' }}
            >
              {n.value}
            </text>
            {n.h >= 15 && (
              <text
                x={textX}
                y={midY + 15}
                textAnchor={anchor}
                fontSize={11}
                fill={n.pal.label}
                opacity={0.75}
                style={{ fontFamily: 'inherit' }}
              >
                {n.label}
              </text>
            )}
          </g>
        );
      })}
    </svg>
  );

  return (
    <div className="screen" style={isMobile ? { overflow: 'auto' } : { display: 'flex', flexDirection: 'column', flex: 1 }}>
      {/* Sankey diagram card */}
      <div className="card card-compact" style={isMobile ? {} : { flex: 1 }}>
        <div className="card-header compact">
          <div className="card-title" style={{ fontWeight: '600' }}>Application Flow</div>
        </div>
        <div className="sankey-flow">
          {total === 0 ? (
            <div className="sankey-empty"><p>No applications yet</p></div>
          ) : sankeyChart}
        </div>
      </div>

      {/* Daily tasks — disabled on mobile analytics, accessible via Daily tab */}
      {false && (
        <div className="card card-compact" style={{ marginTop: '12px' }}>
          <div className="card-header compact">
            <div className="card-title" style={{ fontWeight: '600' }}>Daily Actions</div>
          </div>
          <div style={{ padding: '0 16px 16px' }}>
            <div className="daily-tasks">
              {tasks.map((task, i) => {
                const done = completedTaskIds.includes(task.id);
                return (
                  <div
                    key={task.id}
                    className={`daily-task-card${done ? ' daily-task-done' : ''}`}
                    onClick={() => toggleTask(task.id)}
                    style={{ animationDelay: `${i * 80}ms` }}
                  >
                    <div className="daily-task-check">
                      {done ? (
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                          <rect x="2" y="2" width="20" height="20" rx="6" fill="var(--accent)" />
                          <path d="M7.5 12.5L10.5 15.5L16.5 9.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      ) : (
                        <svg width="24" height="24" viewBox="0 0 24 24" fill="none">
                          <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" stroke="var(--silver)" strokeWidth="1.5" />
                        </svg>
                      )}
                    </div>
                    <span className="daily-task-emoji">{task.emoji}</span>
                    <div className="daily-task-body">
                      <span className={`daily-task-title${done ? ' struck' : ''}`}>{task.title}</span>
                      <span className="daily-task-desc">{task.description}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default AnalyticsScreen;
