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

// Technical categories in their stored order, then Certifications, Honors & Awards, then Interests.
const TAIL_KEYS = ['certifications', ...EXTRA_KEYS];

export function orderedSkillEntries(skills = {}) {
  const entries = Object.entries(skills);
  return [
    ...entries.filter(([key]) => !TAIL_KEYS.includes(key)),
    ...TAIL_KEYS.filter(key => key in skills).map(key => [key, skills[key]]),
  ];
}
