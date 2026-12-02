import { http } from '../../lib/http';

/** Raw submission as returned by Review Service (`/api/v1/submissions/...`). */
export interface BackendReview {
  id: string;
  decision: string;
  feedback: string;
  decided_at: string | null;
}

export interface BackendSubmission {
  id: string;
  project_id: string;
  freelancer_id: string;
  version_number: number;
  title: string;
  summary: string;
  changes_summary: string;
  test_results_summary: string | null;
  commit_sha: string | null;
  status: string;
  submitted_at: string | null;
  reviewed_at: string | null;
  created_at: string;
  reviews: BackendReview[];
}

/** Lists a project's submissions, newest version first. */
export async function listProjectSubmissions(projectId: string): Promise<BackendSubmission[]> {
  const res = await http.get<any>(`/api/v1/submissions/projects/${projectId}`);
  const items: BackendSubmission[] = Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : [];
  return [...items].sort((a, b) => (b.version_number ?? 0) - (a.version_number ?? 0));
}

/** The submission the owner should act on: newest one that is not a draft or withdrawn. */
export function pickCurrentSubmission(items: BackendSubmission[]): BackendSubmission | null {
  return (
    items.find((item) => {
      const status = String(item.status || '').toUpperCase();
      return status !== 'DRAFT' && status !== 'WITHDRAWN';
    }) ?? null
  );
}

export function latestDecidedReview(submission: BackendSubmission): BackendReview | null {
  const decided = (submission.reviews || []).filter((review) => review.decided_at);
  if (decided.length === 0) return null;
  return decided.reduce((latest, review) =>
    new Date(review.decided_at as string).getTime() > new Date(latest.decided_at as string).getTime()
      ? review
      : latest
  );
}

export async function getSubmission(submissionId: string): Promise<BackendSubmission> {
  return http.get<BackendSubmission>(`/api/v1/review/submissions/${submissionId}`);
}

/**
 * Parses `test_results_summary` lines written by the freelancer workspace
 * (`"<testId>: <passed|failed> - <message>"`).
 */
export interface ParsedTestLine {
  testId: string;
  status: 'passed' | 'failed';
  message: string;
}

export function parseTestResultsSummary(summary: string | null | undefined): ParsedTestLine[] {
  if (!summary) return [];
  const results: ParsedTestLine[] = [];
  let current: ParsedTestLine | null = null;
  for (const line of summary.split(/\r?\n/)) {
    const match = line.match(/^([^:\s][^:]*):\s*(passed|failed)\b\s*(?:-\s*)?(.*)$/i);
    if (match) {
      current = {
        testId: match[1].trim(),
        status: match[2].toLowerCase() === 'passed' ? 'passed' : 'failed',
        message: match[3].trim(),
      };
      results.push(current);
    } else if (current && line.trim()) {
      current.message = current.message ? `${current.message}\n${line}` : line;
    }
  }
  return results;
}
