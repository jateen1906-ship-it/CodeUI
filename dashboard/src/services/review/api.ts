import { http } from '../../lib/http';
import { ApiError } from '../../lib/errors';
import { safeLine } from '../../lib/safeText';
import { CurrentSubmission, ReviewDecisionPayload, AiVerificationResponse, SubmissionStatus } from './types';
import { adaptSubmissionStatus } from './adapters';
import {
  getSubmission,
  latestDecidedReview,
  listProjectSubmissions,
  pickCurrentSubmission,
} from './backend';

function emptySubmission(): CurrentSubmission {
  return {
    submissionId: '',
    version: 0,
    versionCount: 0,
    status: 'none',
    submittedAt: '',
    developerName: '',
    summary: '',
    notes: '',
    commitSha: '',
    feedback: null,
    decidedAt: null,
  };
}

export const reviewApi = {
  /** Latest actionable submission for a project (Review Service). */
  getCurrentSubmission: async (projectId: string, developerName = ''): Promise<CurrentSubmission> => {
    const items = await listProjectSubmissions(projectId);
    const current = pickCurrentSubmission(items);
    if (!current) return emptySubmission();

    const review = latestDecidedReview(current);
    const notes = [current.summary, current.changes_summary]
      .filter((part, idx, all) => part && all.indexOf(part) === idx)
      .join('\n\n');
    return {
      submissionId: String(current.id),
      version: Number(current.version_number || 1),
      versionCount: items.filter((item) => String(item.status).toUpperCase() !== 'DRAFT').length,
      status: adaptSubmissionStatus(current.status),
      submittedAt: current.submitted_at || current.created_at,
      developerName: safeLine(developerName),
      summary: safeLine(current.title || ''),
      notes,
      commitSha: String(current.commit_sha || ''),
      feedback: review?.feedback ? review.feedback : null,
      decidedAt: current.reviewed_at || review?.decided_at || null,
    };
  },

  /**
   * Records the owner's decision. Review Service requires the review to be started first, so
   * a submitted (not yet started) submission is moved to UNDER_REVIEW before deciding.
   */
  decide: async (
    _projectId: string,
    payload: ReviewDecisionPayload,
    idempotencyKey?: string
  ): Promise<{ submissionId: string; status: SubmissionStatus }> => {
    const submission = await getSubmission(payload.submissionId);
    if (String(submission.status).toUpperCase() === 'SUBMITTED') {
      try {
        await http.post(`/api/v1/review/submissions/${payload.submissionId}/start`, {});
      } catch (err) {
        // Another tab may have started it already; anything else is a real failure.
        if (!(err instanceof ApiError && err.status === 409)) throw err;
      }
    }

    const approving = payload.decision === 'approve';
    const feedback =
      payload.feedback && payload.feedback.trim().length >= 3
        ? payload.feedback.trim()
        : approving
        ? 'Approved. The submission meets the acceptance criteria.'
        : 'Please revise the submission.';
    const headers: Record<string, string> = {};
    if (idempotencyKey) headers['Idempotency-Key'] = idempotencyKey;

    const res = await http.post<any>(
      `/api/v1/review/submissions/${payload.submissionId}/decision`,
      {
        decision: approving ? 'APPROVED' : 'CHANGES_REQUESTED',
        feedback,
        checklist_passed: approving,
      },
      { headers }
    );
    return { submissionId: String(res?.id || payload.submissionId), status: adaptSubmissionStatus(res?.status) };
  },

  /** AI requirement verification has no backend yet; the section is feature-flagged off. */
  getAiVerification: async (_submissionId: string): Promise<AiVerificationResponse> => {
    return { status: 'not_requested', report: null, error: null };
  },

  requestAiVerification: async (_submissionId: string, _idempotencyKey?: string): Promise<void> => {
    throw new ApiError({
      status: 501,
      code: 'NOT_IMPLEMENTED',
      detail: 'AI requirement verification is not available on this deployment.',
      correlationId: '',
    });
  },
};
