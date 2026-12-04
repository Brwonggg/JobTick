// Turns what a user typed into safe, clickable URLs
const DOMAIN = /^(https?:\/\/)?([a-z0-9-]+\.)+[a-z]{2,}(:\d+)?([/?#]\S*)?$/i;

export function toUrl(text) {
  const value = String(text || '').trim();
  if (!DOMAIN.test(value)) return '';
  return /^https?:\/\//i.test(value) ? value : `https://${value}`;
}

// The live site wins over the repository; otherwise the first link typed
export function pickProjectLink(field) {
  const urls = String(field || '').split(/[\s,]+/).map(toUrl).filter(Boolean);
  return urls.find(u => !/^https?:\/\/(www\.)?github\.com([/?#:]|$)/i.test(u)) || urls[0] || '';
}
