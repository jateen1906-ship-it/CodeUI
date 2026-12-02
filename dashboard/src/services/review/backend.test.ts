import { describe, it, expect } from 'vitest';
import {
  latestDecidedReview,
  parseTestResultsSummary,
  pickCurrentSubmission,
  type BackendSubmission,
} from './backend';

function submission(partial: Partial<BackendSubmission>): BackendSubmission {
  return {
    id: 's',
    project_id: 'p',
    freelancer_id: 'f',
    version_number: 1,
    title: 't',
    summary: 's',
    changes_summary: 'c',
    test_results_summary: null,
    commit_sha: null,
    status: 'SUBMITTED',
    submitted_at: null,
    reviewed_at: null,
    created_at: '2026-12-01T00:00:00Z',
    reviews: [],
    ...partial,
  };
}

describe('review backend helpers', () => {
  it('picks the newest non-draft, non-withdrawn submission', () => {
    const items = [
      submission({ id: 'v3', version_number: 3, status: 'WITHDRAWN' }),
      submission({ id: 'v2', version_number: 2, status: 'UNDER_REVIEW' }),
      submission({ id: 'v1', version_number: 1, status: 'CHANGES_REQUESTED' }),
    ];
    expect(pickCurrentSubmission(items)?.id).toBe('v2');
    expect(pickCurrentSubmission([submission({ status: 'DRAFT' })])).toBeNull();
  });

  it('returns the most recently decided review', () => {
    const s = submission({
      reviews: [
        { id: 'a', decision: 'CHANGES_REQUESTED', feedback: 'old', decided_at: '2026-12-01T00:00:00Z' },
        { id: 'b', decision: 'APPROVED', feedback: 'new', decided_at: '2026-12-02T00:00:00Z' },
        { id: 'c', decision: 'PENDING', feedback: '', decided_at: null },
      ],
    });
    expect(latestDecidedReview(s)?.id).toBe('b');
  });

  it('parses workspace test summaries including multi-line output', () => {
    const parsed = parseTestResultsSummary(
      'pytest: failed - pytest failed (exit code 1)\n1 failed, 2 passed\nlint: passed - ok'
    );
    expect(parsed).toEqual([
      { testId: 'pytest', status: 'failed', message: 'pytest failed (exit code 1)\n1 failed, 2 passed' },
      { testId: 'lint', status: 'passed', message: 'ok' },
    ]);
    expect(parseTestResultsSummary(null)).toEqual([]);
  });
});
