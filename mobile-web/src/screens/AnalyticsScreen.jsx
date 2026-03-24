import { useMemo, useState, useEffect } from 'react';
import { useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { useSubscription } from '../hooks/useSubscription';
import UpgradePrompt from '../components/UpgradePrompt';

/* ── palette: muted, warm tones inspired by SankeyMATIC references ── */
const PALETTE = {
  applications: { bar: '#8B8B8B', band: '#B8C4D4', label: '#444' },
  pending:      { bar: '#7BAAF7', band: '#ABCFFF', label: '#2B5EA7' },
  interviewing: { bar: '#E8A735', band: '#F5CB78', label: '#8B5E14' },
  rejected:     { bar: '#E07070', band: '#F4ADAD', label: '#943333' },
  noReply:      { bar: '#999999', band: '#C0C0C0', label: '#555555' },
  offers:       { bar: '#5BAF7C', band: '#8DD4A6', label: '#276740' },
};

/* ── desktop layout ── */
const W = 700, H = 320;
const BAR_W = 8;
const NODE_GAP = 14;
const MIN_BAND = 5;
const LABEL_PAD = 10;

// Column x-positions (bar left edges) — lots of room between for curves
const COL = [60, 340, 560];

/* ── mobile (vertical) layout ── */
const V_W = 320, V_H = 420;
const V_BAR_H = 8;
const V_NODE_GAP = 14;
const V_LABEL_PAD = 10;
const ROW = [50, 190, 340];

/* ── bezier band: organic flowing shape — wide belly, tight convergence ── */
function bandPath(x1, y1, x2, y2, h1, h2) {
  const dx = x2 - x1;
  // Asymmetric control points: bands linger wide near source, sweep tight into target
  const cp1 = dx * 0.6;  // source-side control — pushes curve out further
  const cp2 = dx * 0.35; // target-side control — tighter pull into destination
  // Top edge: source → target
  const top = `M${x1},${y1} C${x1 + cp1},${y1} ${x2 - cp2},${y2} ${x2},${y2}`;
  // Bottom edge: target → source (reverse)
  const bot = `L${x2},${y2 + h2} C${x2 - cp2},${y2 + h2} ${x1 + cp1},${y1 + h1} ${x1},${y1 + h1}`;
  return `${top} ${bot} Z`;
}

/* ── vertical bezier band: flows top-to-bottom ── */
function bandPathV(x1, y1, x2, y2, w1, w2) {
  const dy = y2 - y1;
  const cp1 = dy * 0.55;
  const cp2 = dy * 0.35;
  const left = `M${x1},${y1} C${x1},${y1 + cp1} ${x2},${y2 - cp2} ${x2},${y2}`;
  const right = `L${x2 + w2},${y2} C${x2 + w2},${y2 - cp2} ${x1 + w1},${y1 + cp1} ${x1 + w1},${y1}`;
  return `${left} ${right} Z`;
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

/* ── distribute nodes horizontally, proportional to value (mobile vertical) ── */
function layoutRow(items, width, refTotal) {
  const total = refTotal || items.reduce((s, n) => s + n.value, 0);
  const gaps = Math.max(0, items.length - 1) * V_NODE_GAP;
  const drawW = width - gaps;
  let x = 0;
  return items.map(item => {
    const w = total > 0 ? Math.max(MIN_BAND, (item.value / total) * drawW) : drawW / items.length;
    const node = { ...item, x, w, outX: x, inX: x };
    x += w + V_NODE_GAP;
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

    /* ═══ DESKTOP (horizontal) — unchanged ═══ */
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

    const desktop = { flows, nodes };

    /* ═══ MOBILE (vertical) ═══ */
    const r0Frac = 0.6;
    const r0W = V_W * r0Frac;
    const r0Off = (V_W - r0W) / 2;
    const r0 = layoutRow([
      { key: 'applications', label: 'Applications', value: total, pal: PALETTE.applications },
    ], r0W).map(n => ({ ...n, x: n.x + r0Off, outX: n.outX + r0Off, inX: n.inX + r0Off }));

    const r1Items = [
      { key: 'interviewing', label: 'Interviews', value: interviewAll, pal: PALETTE.interviewing },
      { key: 'rejected',     label: 'Rejected',   value: stats.rejected,  pal: PALETTE.rejected },
      { key: 'noReply',      label: 'Ghosted',    value: stats.noReply,   pal: PALETTE.noReply },
      { key: 'pending',      label: 'Pending',    value: stats.pending,   pal: PALETTE.pending },
    ].filter(n => n.value > 0);
    const r1 = layoutRow(r1Items, V_W);

    const r2Items = [
      { key: 'offers', label: 'Offers', value: stats.offers, pal: PALETTE.offers },
    ].filter(n => n.value > 0);
    const intNodeM = r1.find(n => n.key === 'interviewing');
    const r2 = r2Items.length > 0 && intNodeM
      ? layoutRow(r2Items, intNodeM.w, interviewAll).map(n => ({
          ...n, x: n.x + intNodeM.x, outX: n.outX + intNodeM.x, inX: n.inX + intNodeM.x
        }))
      : [];

    const mLookup = {};
    [r0, r1, r2].forEach(row => row.forEach(n => { mLookup[n.key] = n; }));

    const mFlowDefs = [
      ['applications', 'interviewing', interviewAll,     PALETTE.interviewing.band],
      ['applications', 'rejected',     stats.rejected,   PALETTE.rejected.band],
      ['applications', 'noReply',      stats.noReply,    PALETTE.noReply.band],
      ['applications', 'pending',      stats.pending,    PALETTE.pending.band],
      ['interviewing', 'offers',       stats.offers,     PALETTE.offers.band],
    ].filter(f => f[2] > 0);

    const mFlows = mFlowDefs.map(([sk, tk, val, color]) => {
      const src = mLookup[sk], tgt = mLookup[tk];
      if (!src || !tgt) return null;

      const sRow = r0.find(n => n.key === sk) ? 0 : r1.find(n => n.key === sk) ? 1 : 2;
      const tRow = r0.find(n => n.key === tk) ? 0 : r1.find(n => n.key === tk) ? 1 : 2;

      const wSrc = Math.max(MIN_BAND, (val / src.value) * src.w);
      const wTgt = Math.max(MIN_BAND, (val / tgt.value) * tgt.w);

      const x1 = src.outX;
      src.outX += wSrc;
      const x2 = tgt.inX;
      tgt.inX += wTgt;

      const y1 = ROW[sRow] + V_BAR_H;
      const y2 = ROW[tRow];

      return { d: bandPathV(x1, y1, x2, y2, wSrc, wTgt), color, value: val };
    }).filter(Boolean);

    const mNodes = [
      ...r0.map(n => ({ ...n, row: 0 })),
      ...r1.map(n => ({ ...n, row: 1 })),
      ...r2.map(n => ({ ...n, row: 2 })),
    ];

    const mobile = { flows: mFlows, nodes: mNodes };

    return { desktop, mobile };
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

  return (
    <div className="screen screen-flex">
      <div className="card card-compact" style={{ flex: 1 }}>
        <div className="card-header compact">
          <div className="card-title" style={{ fontWeight: '600' }}>Application Flow</div>
        </div>
        <div className="sankey-flow">
          {total === 0 ? (
            <div className="sankey-empty"><p>No applications yet</p></div>
          ) : isMobile ? (
            /* ── MOBILE: vertical flow ── */
            <svg
              className="sankey-svg sankey-svg-vertical"
              viewBox={`0 -10 ${V_W} ${V_H + 30}`}
              preserveAspectRatio="xMidYMid meet"
            >
              {diagram.mobile.flows.map((f, i) => (
                <path key={i} d={f.d} fill={f.color} opacity={0.45} />
              ))}
              {diagram.mobile.nodes.map(n => {
                const barY = ROW[n.row];
                const midX = n.x + n.w / 2;
                const isSource = n.row === 0;

                return (
                  <g key={n.key}>
                    <rect
                      x={n.x} y={barY}
                      width={n.w} height={V_BAR_H}
                      rx={2}
                      fill={n.pal.bar}
                    />
                    <text
                      x={midX}
                      y={isSource ? barY - V_LABEL_PAD : barY + V_BAR_H + V_LABEL_PAD + 12}
                      textAnchor="middle"
                      fontSize={16} fontWeight={700}
                      fill={n.pal.label}
                      style={{ fontFamily: 'inherit' }}
                    >
                      {n.value}
                    </text>
                    {n.w >= 15 && (
                      <text
                        x={midX}
                        y={isSource ? barY - V_LABEL_PAD - 16 : barY + V_BAR_H + V_LABEL_PAD + 26}
                        textAnchor="middle"
                        fontSize={10}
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
          ) : (
            /* ── DESKTOP: original horizontal Sankey (unchanged) ── */
            <svg
              className="sankey-svg"
              viewBox={`-60 0 ${W + 60} ${H}`}
              preserveAspectRatio="xMidYMid meet"
            >
              {/* flowing bands — rendered first, behind bars */}
              {diagram.desktop.flows.map((f, i) => (
                <path key={i} d={f.d} fill={f.color} opacity={0.45} />
              ))}

              {/* thin node bars + external labels */}
              {diagram.desktop.nodes.map(n => {
                const barX = COL[n.col];
                const isSource = n.col === 0;
                // labels go LEFT of source bar, RIGHT of target bars
                const textX = isSource ? barX - LABEL_PAD : barX + BAR_W + LABEL_PAD;
                const anchor = isSource ? 'end' : 'start';
                const midY = n.y + n.h / 2;

                return (
                  <g key={n.key}>
                    {/* thin vertical bar */}
                    <rect
                      x={barX} y={n.y}
                      width={BAR_W} height={n.h}
                      rx={2}
                      fill={n.pal.bar}
                    />
                    {/* count */}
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
                    {/* label (only if bar is tall enough) */}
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
          )}
        </div>
      </div>
    </div>
  );
}

export default AnalyticsScreen;
