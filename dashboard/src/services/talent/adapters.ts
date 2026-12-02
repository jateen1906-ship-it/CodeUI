import {
  FreelancerProfile,
  FreelancerSummary,
  Match,
  MatchBreakdown,
  MatchesResponse,
} from './types';

function experienceFromYears(years: number): FreelancerSummary['experience'] {
  if (years >= 7) return 'SENIOR';
  if (years >= 3) return 'MID_LEVEL';
  if (years >= 1) return 'JUNIOR';
  return 'STUDENT_EMERGING';
}

function availabilityFrom(raw: unknown): FreelancerSummary['availability'] {
  const value = String(raw || '').toUpperCase();
  if (value === 'AVAILABLE' || value === 'IMMEDIATE') return 'IMMEDIATE';
  if (value === 'BUSY' || value === 'HOURS_10_20' || value === 'PART_TIME') return 'HOURS_10_20';
  if (value === 'WEEKEND_SPRINTS') return 'WEEKEND_SPRINTS';
  return 'BOOKED';
}

function numberOr(value: unknown, fallback: number): number {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '' && Number.isFinite(Number(value))) return Number(value);
  return fallback;
}

/**
 * Adapts a public freelancer profile. Values the backend does not track (rating, minimum
 * budget, verified work count, GitHub verification) are never invented: they default to
 * null / 0 / false so the UI can hide them.
 */
export function adaptFreelancerSummary(raw: any): FreelancerSummary {
  const skills: string[] = Array.isArray(raw?.skills) ? raw.skills.map(String) : [];
  const years = numberOr(raw?.experience_years ?? raw?.experienceYears, 0);
  const rating = raw?.rating;

  return {
    // The user id is what project assignment needs; fall back to the profile id.
    id: String(raw?.user_id || raw?.userId || raw?.id || ''),
    displayName: String(raw?.full_name || raw?.fullName || raw?.displayName || raw?.name || 'Developer'),
    headline: String(raw?.headline || raw?.bio || ''),
    experience: experienceFromYears(years),
    availability: availabilityFrom(raw?.availability),
    minBudget: numberOr(raw?.min_budget ?? raw?.minBudget, 0),
    githubVerified: Boolean(raw?.github_verified ?? raw?.githubVerified ?? false),
    verifiedWorkCount: numberOr(raw?.verified_work_count ?? raw?.verifiedWorkCount, 0),
    rating: typeof rating === 'number' && Number.isFinite(rating) ? rating : null,
    supportedStacks: Array.isArray(raw?.supportedStacks) ? raw.supportedStacks.map(String) : skills,
    debuggingSpecialties: Array.isArray(raw?.debuggingSpecialties) ? raw.debuggingSpecialties.map(String) : [],
    skills,
    isNew: Boolean(raw?.is_new ?? raw?.isNew ?? false),
  };
}

export function adaptFreelancerProfile(raw: any): FreelancerProfile {
  const base = adaptFreelancerSummary(raw);
  return {
    ...base,
    bio: String(raw?.bio || ''),
    githubUsername: raw?.github_username ?? raw?.githubUsername ?? null,
    portfolioUrl: raw?.portfolio_url ?? raw?.portfolioUrl ?? null,
    memberSince: String(raw?.created_at || raw?.memberSince || ''),
  };
}

function labelFor(score: number): Match['label'] {
  if (score >= 85) return 'excellent';
  if (score >= 65) return 'strong';
  if (score >= 40) return 'good';
  return 'partial';
}

const EMPTY_ITEM = { points: 0, max: 0 };

/** Builds a Match from a candidate returned by GET /talent/matches/{projectId}. */
export function adaptMatchCandidate(raw: any, requiredSkills: string[] = []): Match {
  const freelancer = adaptFreelancerSummary(raw);
  const wanted = requiredSkills.map((s) => s.toLowerCase());
  const matched: string[] = Array.isArray(raw?.matchedSkills)
    ? raw.matchedSkills.map(String)
    : freelancer.skills.filter((s) => wanted.includes(s.toLowerCase()));
  const backendScore = raw?.matchScore;
  const score =
    typeof backendScore === 'number' && Number.isFinite(backendScore)
      ? Math.max(0, Math.min(100, Math.round(backendScore)))
      : wanted.length > 0
      ? Math.round((100 * matched.length) / wanted.length)
      : 0;

  const breakdown: MatchBreakdown = {
    stack: EMPTY_ITEM,
    specialty: EMPTY_ITEM,
    skills: { points: matched.length, max: wanted.length },
    budget: EMPTY_ITEM,
    availability: { points: freelancer.availability === 'IMMEDIATE' ? 1 : 0, max: 1 },
    experience: EMPTY_ITEM,
    trust: EMPTY_ITEM,
  };

  const reasons: string[] = [];
  if (matched.length > 0) reasons.push(`Lists ${matched.join(', ')}`);
  if (freelancer.availability === 'IMMEDIATE') reasons.push('Available now');

  const warnings: string[] = [];
  if (wanted.length > 0 && matched.length === 0) warnings.push('No overlap with the required skills');

  return {
    freelancer,
    score,
    label: labelFor(score),
    breakdown,
    reasons,
    warnings,
    shortlisted: Boolean(raw?.isShortlisted ?? raw?.shortlisted ?? false),
  };
}

/**
 * Accepts either the current backend shape (a JSON array of candidates) or an envelope
 * `{ status, items }`.
 */
export function adaptMatchesResponse(raw: any, requiredSkills: string[] = []): MatchesResponse {
  if (Array.isArray(raw)) {
    const items = raw.map((candidate) => adaptMatchCandidate(candidate, requiredSkills));
    return { status: 'ready', computedAt: null, totalCandidates: items.length, items };
  }
  if (!raw) {
    return { status: 'ready', computedAt: null, totalCandidates: 0, items: [] };
  }

  const items: Match[] = Array.isArray(raw.items)
    ? raw.items.map((item: any) =>
        item && typeof item === 'object' && 'freelancer' in item
          ? (item as Match)
          : adaptMatchCandidate(item, requiredSkills)
      )
    : [];
  return {
    status: raw.status || 'ready',
    computedAt: raw.computedAt || raw.computed_at || null,
    totalCandidates: raw.totalCandidates ?? raw.total_candidates ?? items.length,
    items,
  };
}
