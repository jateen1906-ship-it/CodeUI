import { request } from "../../lib/http";
import { env } from "../../lib/env";
import type {
  CurrentSubmissionResponse,
  Run,
  RunStartResponse,
  SubmissionResponse,
} from "./types";
import {
  adaptRun,
  adaptRunStartResponse,
  adaptSubmissionResponse,
  adaptCurrentSubmissionResponse,
} from "./adapters";
import {
  getSubmissionState,
  getMockRun,
  startMockTestRun,
  submitMockSolution,
} from "../../mocks/simulator";

/** Mock data is only ever used when VITE_USE_MOCKS=true; real errors surface otherwise. */
const useMocks = () => env.useMocks;

export const submissionApi = {
  async startRun(taskId: string): Promise<RunStartResponse> {
    try {
      // POST /api/v1/submissions/runs
      const raw = await request<any>("/api/v1/submissions/runs", {
        method: "POST",
        body: JSON.stringify({ taskId }),
      });
      return adaptRunStartResponse(raw);
    } catch (err) {
      if (!useMocks()) throw err;
      const runId = startMockTestRun(taskId);
      return adaptRunStartResponse({ runId });
    }
  },

  async getRun(runId: string): Promise<Run> {
    try {
      // GET /api/v1/submissions/runs/{run_id}
      const raw = await request<any>(`/api/v1/submissions/runs/${runId}`);
      return adaptRun(raw);
    } catch (err) {
      if (!useMocks()) throw err;
      const run = getMockRun(runId);
      return adaptRun(run || { runId, taskId: "task-1", status: "completed", results: [] });
    }
  },

  async submit(taskId: string, notes: string): Promise<SubmissionResponse> {
    try {
      // POST /api/v1/submissions
      const raw = await request<any>("/api/v1/submissions", {
        method: "POST",
        body: JSON.stringify({ taskId, notes }),
      });
      return adaptSubmissionResponse(raw);
    } catch (err) {
      if (!useMocks()) throw err;
      const submissionId = submitMockSolution(taskId, notes);
      return adaptSubmissionResponse({ submissionId, status: "in_review" });
    }
  },

  async getCurrentSubmission(taskId: string): Promise<CurrentSubmissionResponse> {
    try {
      // GET /api/v1/submissions/current?taskId=...
      const raw = await request<any>(
        `/api/v1/submissions/current?taskId=${encodeURIComponent(taskId)}`
      );
      return adaptCurrentSubmissionResponse(raw);
    } catch (err) {
      if (!useMocks()) throw err;
      return adaptCurrentSubmissionResponse(getSubmissionState(taskId));
    }
  },
};
