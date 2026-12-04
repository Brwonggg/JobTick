import { LIBRARY_OPTIONS, LIBRARY_ALIASES, TECHNOLOGY_GROUPS } from '../data/skillOptions';

// Skills rows that are not technical skills. Always shown last, never bolded as tech terms.
export const EXTRA_KEYS = ['honors_awards', 'interests'];

const LABELS = { honors_awards: 'Honors & Awards', interests: 'Interests' };

function hasItems(items) {
  return Array.isArray(items) ? items.length > 0 : Boolean(items);
}

export function skillLabel(key) {
  return LABELS[key] || key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' ');
}

export function skillsHeading(skills = {}) {
  const awards = hasItems(skills.honors_awards);
  const interests = hasItems(skills.interests);
  if (awards && interests) return 'Skills, Awards & Interests';
  if (awards) return 'Skills & Awards';
  if (interests) return 'Skills & Interests';
  return 'Technical Skills';
}

// Rows: Languages, Technologies (every other technical category, in stored order), Libraries,
// then Certifications, Honors & Awards, Interests.
const TAIL_KEYS = ['certifications', ...EXTRA_KEYS];

const LIBRARY_NAMES = new Map([
  ...LIBRARY_OPTIONS.map(name => [name.toLowerCase(), name]),
  ...Object.entries(LIBRARY_ALIASES),
]);
const TECHNOLOGY_NAMES = new Set(TECHNOLOGY_GROUPS.flatMap(g => g.items).map(name => name.toLowerCase()));

const libraryName = (item) => LIBRARY_NAMES.get(String(item).trim().toLowerCase());

export const tidyLibraryNames = (list = []) => list.map(item => libraryName(item) || item);

const toList = (items) => (Array.isArray(items) ? items : String(items || '').split(',')).map(t => String(t).trim()).filter(Boolean);

// Uploaded resumes may capitalise category names ("Certifications"), so match them in lowercase
function lowercaseKeys(skills) {
  const result = {};
  for (const [key, items] of Object.entries(skills)) {
    const name = key.toLowerCase();
    result[name] = name in result ? [...toList(result[name]), ...toList(items)] : items;
  }
  return result;
}

export function orderedSkillEntries(raw = {}) {
  const skills = lowercaseKeys(raw);
  const rows = { languages: [], technologies: [], libraries: [] };
  const add = (row, item) => {
    if (!rows[row].some(x => x.toLowerCase() === item.toLowerCase())) rows[row].push(item);
  };
  for (const [key, items] of Object.entries(skills)) {
    if (TAIL_KEYS.includes(key)) continue;
    toList(items).forEach(item => {
      const library = libraryName(item);
      if (library) add('libraries', library);
      else if (key === 'languages') add('languages', item);
      else if (key === 'libraries' && !TECHNOLOGY_NAMES.has(item.toLowerCase())) add('libraries', item);
      else add('technologies', item);
    });
  }
  return [
    ...Object.entries(rows).filter(([, items]) => items.length),
    ...TAIL_KEYS.filter(key => key in skills).map(key => [key, skills[key]]),
  ];
}

// Stored shape with the folded rows, so an edit to "Technologies" does not create a duplicate row.
export function normalizeSkills(skills = {}) {
  return Object.fromEntries(orderedSkillEntries(skills));
}
