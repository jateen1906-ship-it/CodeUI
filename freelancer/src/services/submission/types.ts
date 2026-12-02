export type TestStatus = "pending" | "running" | "passed" | "failed";

export interface TestResult {
  testId: string;
  status: TestStatus;
  durationMs?: number;
  message?: string;
}

export interface Run {
  runId: string;
  taskId: string;
  status: "running" | "completed";
  results: TestResult[];
}

export interface RunStartResponse {
  runId: string;
}

export interface SubmissionResponse {
  submissionId: string;
  status: "in_review";
}

export type CurrentSubmissionStatus =
  | "none"
  | "in_review"
  | "approved"
  | "changes_requested"
  | "rejected";

export interface CurrentSubmissionResponse {
  status: CurrentSubmissionStatus;
  submissionId?: string;
  versionNumber?: number;
  /** Notes the freelancer submitted. */
  note?: string;
  /** Latest reviewer feedback (changes requested / rejected / approved). */
  feedback?: string;
  testResultsSummary?: string;
  submittedAt?: string;
  reviewedAt?: string;
  lastRun?: Run;
}

