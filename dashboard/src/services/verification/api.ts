import { redactSecrets, safeLine } from '../../lib/safeText';
import { AutomatedRun, CheckLogResponse, DockerTestResult } from './types';
import { getSubmission, parseTestResultsSummary } from '../review/backend';

function checkId(index: number, testId: string): string {
  return `${index}-${testId.replace(/[^A-Za-z0-9_.-]+/g, '_').slice(0, 60)}`;
}

/**
 * Builds the "automated checks" view from the test results the freelancer's workspace run
 * recorded on the submission. Returns null when the submission carries no test results.
 */
export const verificationApi = {
  getAutomatedRun: async (submissionId: string): Promise<AutomatedRun | null> => {
    const submission = await getSubmission(submissionId);
    const parsed = parseTestResultsSummary(submission.test_results_summary);
    if (parsed.length === 0) return null;

    const checks: DockerTestResult[] = parsed.map((line, index) => {
      const lines = line.message.split(/\r?\n/);
      return {
        id: checkId(index, line.testId),
        kind: 'test',
        command: line.testId,
        exitCode: null,
        status: line.status,
        durationMs: 0,
        required: true,
        logTail: redactSecrets(safeLine(lines.slice(-40).join('\n'))),
        logTruncated: lines.length > 40,
      };
    });

    const finishedAt = submission.submitted_at || submission.created_at;
    return {
      runId: `submission-${submission.id}`,
      submissionId: String(submission.id),
      commitSha: String(submission.commit_sha || ''),
      status: 'completed',
      startedAt: finishedAt,
      finishedAt,
      message: 'Results of the workspace check run the developer attached to this submission.',
      checks,
      diff: { files: [], totalAdditions: 0, totalDeletions: 0 },
    };
  },

  getCheckLog: async (submissionId: string, id: string, limit = 2000): Promise<CheckLogResponse> => {
    const submission = await getSubmission(submissionId);
    const parsed = parseTestResultsSummary(submission.test_results_summary);
    const index = parsed.findIndex((line, idx) => checkId(idx, line.testId) === id);
    if (index < 0) return { lines: [], truncated: false };
    const all = parsed[index].message.split(/\r?\n/).map((line) => {
      const clean = redactSecrets(safeLine(line));
      return clean.length > 400 ? clean.slice(0, 400) : clean;
    });
    return { lines: all.slice(-limit), truncated: all.length > limit };
  },
};
