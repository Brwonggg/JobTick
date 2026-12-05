// AI answers are untrusted. Only the fields we expect are kept, with the expected types and bounded sizes.

type Shape = "string" | "number" | [Shape] | { [key: string]: Shape }; // key "*" = any name

const MAX_TEXT = 10_000;
const MAX_ITEMS = 100;

export function conform(value: unknown, shape: Shape): any {
  if (shape === "string") {
    return typeof value === "string" || typeof value === "number" ? String(value).slice(0, MAX_TEXT) : undefined;
  }
  if (shape === "number") return typeof value === "number" && Number.isFinite(value) ? value : undefined;
  if (Array.isArray(shape)) {
    const items = Array.isArray(value) ? value : typeof value === "string" ? [value] : undefined;
    return items?.slice(0, MAX_ITEMS).map((v) => conform(v, shape[0])).filter((v) => v !== undefined);
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const keys = shape["*"] ? Object.keys(value).slice(0, MAX_ITEMS) : Object.keys(shape);
  const out: Record<string, unknown> = {};
  for (const key of keys) {
    const kept = conform((value as any)[key], shape["*"] ?? shape[key]);
    if (kept !== undefined) out[key.slice(0, 100)] = kept;
  }
  return out;
}

const strings = (...keys: string[]) => Object.fromEntries(keys.map((k) => [k, "string" as const]));

export const RESUME: Shape = {
  personal_info: strings("name", "email", "phone", "location", "linkedin", "github"),
  education: [{ ...strings("degree", "field", "institution", "location", "dates", "gpa"), achievements: ["string"] }],
  experience: [{ ...strings("title", "company", "location", "dates"), achievements: ["string"] }],
  projects: [{ ...strings("name", "description", "dates", "link"), technologies: ["string"], achievements: ["string"] }],
  skills: { "*": ["string"] },
};

export const TAILOR: Shape = {
  tailored_resume: RESUME,
  insights: {
    key_changes: ["string"],
    ats_keywords_added: ["string"],
    recommendations: [{ ...strings("type", "item", "rationale", "time_investment", "action_step"), priority: "number" }],
  },
};

export const JOB_LINK: Shape = {
  ...strings("title", "company", "location", "workArrangement", "salaryRange", "jobType", "brief"),
  skills: ["string"],
};

export const BRIEFING: Shape = strings("companyValues", "teamPriorities", "roleFit", "recentNews");

export const INTERVIEW_PREP: Shape = {
  resume_red_flags: [strings("flag", "severity", "suggested_response")],
  personalized_questions: [strings("category", "difficulty", "question", "why_they_ask", "star_hint")],
  questions_to_ask: [strings("category", "question", "why_its_good")],
};

export const ASSESSMENT: Shape = {
  overall_score: "number",
  word_count: "number",
  estimated_duration_seconds: "number",
  framework_detected: "string",
  criteria_scores: { "*": { score: "number", feedback: "string" } },
  red_flags: ["string"],
  suggestions: [strings("section", "original", "suggested", "explanation", "impact")],
  improved_full_response: "string",
};
