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

// Rows: Languages, one merged Technologies row (every other technical category, in stored order),
// then Certifications, Honors & Awards, Interests.
const TAIL_KEYS = ['certifications', ...EXTRA_KEYS];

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
  const entries = Object.entries(skills);
  const technologies = [];
  for (const [key, items] of entries) {
    if (key === 'languages' || TAIL_KEYS.includes(key)) continue;
    toList(items).forEach(t => {
      if (!technologies.some(x => x.toLowerCase() === t.toLowerCase())) technologies.push(t);
    });
  }
  return [
    ...(key => (key in skills ? [[key, skills[key]]] : []))('languages'),
    ...(technologies.length ? [['technologies', technologies]] : []),
    ...TAIL_KEYS.filter(key => key in skills).map(key => [key, skills[key]]),
  ];
}

// Stored shape with the folded rows, so an edit to "Technologies" does not create a duplicate row.
export function normalizeSkills(skills = {}) {
  return Object.fromEntries(orderedSkillEntries(skills));
}
