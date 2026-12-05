import { TOOLS } from '../../convex/lib/credits';

/** Credit price shown inside an AI button */
export default function Cost({ tool, units = 1, each = false }) {
  const credits = TOOLS[tool].credits * units;
  return <span className="ai-cost"> · {credits} credit{credits === 1 ? '' : 's'}{each ? ' each' : ''}</span>;
}
