import { toUrl } from '../utils/links';

// Small arrow beside a linked project name, so the link can be tested without editing the name
function LinkArrow({ url }) {
  const href = toUrl(url);
  if (!href) return null;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="project-link-arrow"
      aria-label="Open project link"
      onClick={(e) => e.stopPropagation()}
    >
      ↗
    </a>
  );
}

export default LinkArrow;
