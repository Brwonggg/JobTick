// Resume scoring maths. The AI only judges items; every number is calculated here.

export type Requirement = { id: string; text: string; importance: "must" | "nice" };

export type Judgement = {
  requirements?: { id: string; status: string; evidence?: string }[];
  bullets?: {
    id: string;
    action_verb?: boolean;
    specific_method?: boolean;
    outcome?: boolean;
    metric?: boolean;
  }[];
};

const SECTIONS = ["experience", "projects"] as const;

const entryName = (e: any): string => [e.title || e.name, e.company].filter(Boolean).join(" at ");

const norm = (s: string) => s.toLowerCase().replace(/[•*]/g, " ").replace(/\s+/g, " ").trim();

function flatten(value: any): string {
  if (Array.isArray(value)) {
    return value.every((v) => typeof v === "string") ? value.join(", ") : value.map(flatten).join("\n");
  }
  if (value && typeof value === "object") return Object.values(value).map(flatten).join("\n");
  return value == null ? "" : String(value);
}

const contains = (haystack: any, quote: string) => {
  const q = norm(quote);
  return q.length > 1 && norm(flatten(haystack)).includes(q);
};

export function listBullets(resume: any) {
  return SECTIONS.flatMap((section) =>
    (resume?.[section] || []).flatMap((e: any, i: number) =>
      (Array.isArray(e.achievements) ? e.achievements : [])
        .filter((t: unknown) => typeof t === "string" && t.trim())
        .map((text: string, j: number) => ({ id: `${section}-${i}-${j}`, section, entry: entryName(e), text }))
    )
  );
}

const percent = (part: number, whole: number) => (whole ? Math.round((100 * part) / whole) : 0);

function completeness(resume: any): number {
  const info = resume?.personal_info || {};
  const present = [
    info.email,
    info.phone,
    resume?.education?.length,
    resume?.experience?.length || resume?.projects?.length,
    flatten(resume?.skills).trim(),
  ].filter(Boolean).length;
  return percent(present, 5);
}

// A rewrite may only use numbers already in the bullet; unknown values must be a [blank]
function safeRewrite(rewrite: string | undefined, original: string, hasMetric: boolean): string {
  if (!rewrite) return "";
  const numbers: string[] = rewrite.replace(/\[[^\]]*\]/g, "").match(/\d+/g) || [];
  if (numbers.some((n) => !original.includes(n))) return "";
  if (hasMetric || /\[[^\]]+\]/.test(rewrite)) return rewrite;
  // The model often forgets the blank, so add it here for the candidate to fill in
  return `${rewrite.replace(/\.\s*$/, "")}, [add a number showing scale or impact]`;
}

export const isWeak = (b: { passed: number }) => b.passed < 3;

export function applyRewrites(bullets: any[], suggested: { id: string; question?: string; rewrite?: string }[]) {
  return bullets.map((b) => {
    if (!isWeak(b)) return b;
    const s = suggested.find((x) => x.id === b.id);
    return {
      ...b,
      question: b.checks.metric ? "" : s?.question || "Is there a number that shows the scale or impact of this?",
      rewrite: safeRewrite(s?.rewrite, b.text, b.checks.metric),
    };
  });
}

// requirements = null means polish mode (no job to compare against)
export function scoreResume(resume: any, requirements: Requirement[] | null, judged: Judgement) {
  const bullets = listBullets(resume).map((b: any) => {
    const j = judged.bullets?.find((x) => x.id === b.id);
    if (!j) throw new Error("Scoring was incomplete. Please try again.");
    const checks = {
      action_verb: j.action_verb === true,
      specific_method: j.specific_method === true,
      outcome: j.outcome === true,
      metric: j.metric === true && /\d|doubled|tripled|halved/i.test(b.text),
    };
    return {
      ...b,
      checks,
      passed: Object.values(checks).filter(Boolean).length,
    };
  });
  const strength = percent(bullets.reduce((sum: number, b: any) => sum + b.passed, 0), bullets.length * 4);
  const readability = percent(
    bullets.filter((b: any) => b.text.length <= 180 && !/^(i|my)\b/i.test(b.text.trim())).length,
    bullets.length
  );

  if (!requirements) {
    const complete = completeness(resume);
    const headline = Math.round(0.8 * strength + 0.2 * complete);
    return { headline, fit: null, strength, readability, completeness: complete, requirements: [], bullets };
  }

  const marked = requirements.map((r) => {
    const j = judged.requirements?.find((x) => x.id === r.id);
    if (!j) throw new Error("Scoring was incomplete. Please try again.");
    const evidence = j.evidence || "";
    // Evidence has to really be in the resume, otherwise the requirement is not met
    const proven = (j.status === "met" || j.status === "partial") && contains(resume, evidence);
    return { ...r, status: proven ? j.status : "missing", evidence: proven ? evidence : "" };
  });
  const weight = (r: Requirement) => (r.importance === "must" ? 3 : 1);
  const credit: Record<string, number> = { met: 1, partial: 0.5, missing: 0 };
  const fit = percent(
    marked.reduce((sum, r) => sum + weight(r) * credit[r.status], 0),
    marked.reduce((sum, r) => sum + weight(r), 0)
  );
  const musts = marked.filter((r) => r.importance === "must");
  const missed = musts.filter((r) => r.status === "missing").length;
  const cap = missed === 0 ? 100 : missed * 2 >= musts.length ? 40 : 79;
  const headline = Math.min(cap, Math.round(0.7 * fit + 0.3 * strength));
  return { headline, fit, strength, readability, completeness: null, requirements: marked, bullets };
}

// Entries left out of the tailored resume that proved a requirement the tailored one now lacks
export function findSwaps(original: any, tailored: any, before: any, after: any) {
  const swaps: { section: string; add: string; drop: string; reason: string }[] = [];
  for (const lost of after.requirements.filter((r: any) => r.status === "missing")) {
    const had = before.requirements.find((r: any) => r.id === lost.id && r.status !== "missing");
    if (!had) continue;
    for (const section of SECTIONS) {
      const kept: any[] = tailored?.[section] || [];
      const source = (original?.[section] || []).find((e: any) => contains(e, had.evidence));
      if (!source || !kept.length || kept.some((e) => entryName(e) === entryName(source))) continue;
      const uses = (e: any) => after.requirements.filter((r: any) => r.evidence && contains(e, r.evidence)).length;
      const weakest = [...kept].sort((a, b) => uses(a) - uses(b))[0];
      if (!swaps.some((s) => s.add === entryName(source))) {
        swaps.push({ section, add: entryName(source), drop: entryName(weakest), reason: lost.text });
      }
      break;
    }
  }
  return swaps;
}

// Polish only changes bullet wording. Everything else, and any entry whose bullet count changed, stays as written
export function mergePolish(original: any, polished: any) {
  const result = { ...original };
  for (const section of SECTIONS) {
    if (!Array.isArray(original?.[section])) continue;
    result[section] = original[section].map((e: any, i: number) => {
      const next = polished?.[section]?.[i]?.achievements;
      const usable =
        polished?.[section]?.length === original[section].length &&
        Array.isArray(next) &&
        next.length === e.achievements?.length &&
        next.every((t: unknown) => typeof t === "string" && t.trim());
      return usable ? { ...e, achievements: next } : e;
    });
  }
  return result;
}
