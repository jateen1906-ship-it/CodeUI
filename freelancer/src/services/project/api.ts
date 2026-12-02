import { request } from "../../lib/http";

export interface AiReview {
  engine: "gemini" | "static";
  score: number;
  recommendation: "APPROVED_FOR_RELEASE" | "REVISION_REQUIRED" | "SECURITY_ALERT";
  summary: string;
  findings: string[];
  security_issues: string[];
}

export type ApplicationStatus = "PENDING" | "ACCEPTED" | "REJECTED" | "WITHDRAWN";
import { env } from "../../lib/env";
import { claimTaskId, hasClaimedTask } from "../../lib/claimedTasks";
import type {
  ProjectScope,
  WorkspaceContainerInfo,
  TestSuiteResult,
  SubmissionPayload,
  SubmissionRecord,
} from "./types";
import {
  adaptProjectScope,
  adaptWorkspaceContainerInfo,
  adaptTestSuiteResult,
  adaptSubmissionPayloadToBackend,
  adaptSubmissionRecord,
} from "./adapters";

export const PRD_FLAGSHIP_PROJECT: ProjectScope = {
  id: "proj_1024",
  title: "Fix payment callback webhook race condition & idempotency",
  description: "Payment succeeds but the callback is not saving the final status. Multiple gateway callbacks arriving within 50ms cause concurrent database transactions to read uncommitted balance states.",
  expectedResult: "All incoming callback events must be idempotent. Concurrent requests with the same transaction_id must return HTTP 200 without duplicate credit executions. The pytest suite tests/test_payment_callback.py must pass 100%.",
  budget: 5000,
  currency: "INR",
  deadline: "2026-09-10",
  skills: ["Python", "FastAPI", "React", "PostgreSQL", "Redis"],
  ownerName: "CodeBridge FinTech Team",
  projectState: "in_progress",
  escrowState: "held",
  github: {
    status: "connected",
    repoName: "codebridge/payments-service",
    defaultBranch: "main",
    commitHash: "c8f492b",
    accessLevel: "Controlled Read-Only (No Owner Password Shared)",
  },
  changesRequestedNote: "Changes requested from owner review (Round 1): Verify callback commits PostgreSQL transaction prior to 200 HTTP response and update payment ledger status to confirmed.",
  testSuiteName: "pytest tests/test_payment_callback.py",
};

export const INITIAL_OPEN_PROJECTS: ProjectScope[] = [
  PRD_FLAGSHIP_PROJECT,
  {
    id: "proj_1025",
    title: "Streaming CSV export for quarterly ledger reports",
    description: "The finance summary view needs downloadable CSV reports of all quarterly ledger transactions directly from the summary view without blocking the UI thread.",
    expectedResult: "Client-side export streams up to 25,000 rows without freezing the main thread, formatting timestamps to ISO 8601.",
    budget: 3500,
    currency: "INR",
    deadline: "2026-09-25",
    skills: ["TypeScript", "React", "Web Workers", "Tailwind CSS"],
    ownerName: "Devon Vance",
    projectState: "open",
    escrowState: "authorized",
    github: {
      status: "connected",
      repoName: "codebridge/reporting-ui",
      defaultBranch: "main",
      commitHash: "f4e5d6c",
      accessLevel: "Controlled Read-Only (No Owner Password Shared)",
    },
    testSuiteName: "npm test -- tests/csv_export.test.ts",
  },
  {
    id: "proj_1026",
    title: "Eliminate CI test flakiness in PostgreSQL testcontainer readiness",
    description: "Parallel integration test runs experience intermittent race conditions when booting Postgres and Redis concurrently in CI containers.",
    expectedResult: "Implement deterministic health check wait-loops before test suites run; zero failures across 50 consecutive runs.",
    budget: 2200,
    currency: "INR",
    deadline: "2026-09-18",
    skills: ["Go", "Docker", "PostgreSQL", "GitHub Actions"],
    ownerName: "Marcus Vance",
    projectState: "open",
    escrowState: "authorized",
    github: {
      status: "connected",
      repoName: "codebridge/ci-runners",
      defaultBranch: "main",
      commitHash: "a2b3c4d",
      accessLevel: "Controlled Read-Only (No Owner Password Shared)",
    },
    testSuiteName: "go test -v ./...",
  },
];

const applyLocalClaim = (p: ProjectScope): ProjectScope => {
  // Local claims only simulate hiring in mock mode; real access comes from the owner's approval.
  if (
    env.useMocks &&
    hasClaimedTask(p.id) &&
    (p.projectState === "open" || p.projectState === "assigned" || p.projectState === "draft")
  ) {
    return { ...p, projectState: "in_progress" };
  }
  return p;
};

export const projectApi = {
  async getProjects(): Promise<ProjectScope[]> {
    try {
      // Contract line 364 & 690: GET /api/v1/projects
      const res = await request<{ items?: any[]; data?: any[] }>("/api/v1/projects");
      const list = res.items || res.data || (Array.isArray(res) ? res : []);
      if (Array.isArray(list)) {
        return list.map(adaptProjectScope).map(applyLocalClaim);
      }
    } catch (err) {
      if (env.useMocks) {
        return INITIAL_OPEN_PROJECTS.map(applyLocalClaim);
      }
      throw err;
    }
    if (env.useMocks) {
      return INITIAL_OPEN_PROJECTS.map(applyLocalClaim);
    }
    return [];
  },

  async getProject(id: string): Promise<ProjectScope> {
    try {
      // Contract line 365 & 691: GET /api/v1/projects/{id}
      const raw = await request<any>(`/api/v1/projects/${id}`);
      if (raw) {
        return applyLocalClaim(adaptProjectScope(raw));
      }
    } catch (err) {
      if (env.useMocks) {
        return applyLocalClaim(
          INITIAL_OPEN_PROJECTS.find((p) => p.id === id) ||
          PRD_FLAGSHIP_PROJECT
        );
      }
      throw err;
    }

    if (env.useMocks) {
      return applyLocalClaim(
        INITIAL_OPEN_PROJECTS.find((p) => p.id === id) ||
        PRD_FLAGSHIP_PROJECT
      );
    }
    throw new Error(`Project ${id} not found`);
  },

  /** Ask the owner to hire you for an OPEN project. */
  async applyToProject(id: string, message?: string): Promise<ApplicationStatus> {
    try {
      const raw = await request<any>(`/api/v1/projects/${id}/applications`, {
        method: "POST",
        body: JSON.stringify(message ? { message } : {}),
      });
      return String(raw?.status || "PENDING").toUpperCase() as ApplicationStatus;
    } catch (err) {
      if (!env.useMocks) throw err;
      return "PENDING";
    }
  },

  /** Withdraw a pending application. */
  async withdrawApplication(id: string): Promise<void> {
    try {
      await request<any>(`/api/v1/projects/${id}/applications/mine`, { method: "DELETE" });
    } catch (err) {
      if (!env.useMocks) throw err;
    }
  },

  /** Map of projectId -> my application status. */
  async getMyApplications(): Promise<Record<string, ApplicationStatus>> {
    try {
      const raw = await request<any>(`/api/v1/applications/mine`);
      const items: any[] = Array.isArray(raw?.items) ? raw.items : [];
      return items.reduce<Record<string, ApplicationStatus>>((acc, a) => {
        acc[String(a.project_id)] = String(a.status || "PENDING").toUpperCase() as ApplicationStatus;
        return acc;
      }, {});
    } catch (err) {
      if (!env.useMocks) throw err;
      return {};
    }
  },

  async acceptProject(id: string): Promise<ProjectScope> {
    try {
      const raw = await request<any>(`/api/v1/projects/${id}/accept`, {
        method: "POST",
      });
      claimTaskId(id);
      if (raw) return applyLocalClaim(adaptProjectScope(raw));
    } catch (err) {
      if (!env.useMocks) {
        throw err;
      }
      claimTaskId(id);
    }
    const current = await this.getProject(id);
    return { ...current, projectState: "in_progress" };
  },

  async updateProjectState(id: string, partial: Partial<ProjectScope>): Promise<ProjectScope> {
    try {
      const raw = await request<any>(`/api/v1/projects/${id}`, {
        method: "PATCH",
        body: JSON.stringify(partial),
      });
      if (raw) return adaptProjectScope(raw);
    } catch (err) {
      if (!env.useMocks) throw err;
    }
    const current = await this.getProject(id);
    return { ...current, ...partial };
  },

  async getWorkspace(projectId: string): Promise<WorkspaceContainerInfo> {
    try {
      // GET /api/v1/workspace/projects/{id} -> { items: [...], total }
      const res = await request<any>(`/api/v1/workspace/projects/${projectId}`);
      const items: any[] = Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : [];
      const active = items.find((w) => !["FAILED", "EXPIRED", "DESTROYED"].includes(String(w?.status).toUpperCase()));
      if (active) return adaptWorkspaceContainerInfo(active, projectId);
      return adaptWorkspaceContainerInfo({ workspace_id: "", status: "STOPPED", container_id: "" }, projectId);
    } catch (err) {
      if (!env.useMocks) throw err;
      return adaptWorkspaceContainerInfo(
        { workspace_id: `ws-${projectId}`, status: "READY", container_id: "cb-cnt-90214" },
        projectId
      );
    }
  },

  async initializeWorkspace(projectId: string): Promise<WorkspaceContainerInfo> {
    try {
      // POST /api/v1/workspace/projects/{id}
      const res = await request<any>(`/api/v1/workspace/projects/${projectId}`, {
        method: "POST",
        body: JSON.stringify({ auto_start: true }),
        timeoutMs: 60000,
      });
      return adaptWorkspaceContainerInfo(res, projectId);
    } catch (err) {
      if (!env.useMocks) throw err;
      return adaptWorkspaceContainerInfo(
        { workspace_id: `ws-${projectId}`, status: "READY", container_id: "cb-cnt-90214" },
        projectId
      );
    }
  },

  async startWorkspace(projectId: string): Promise<WorkspaceContainerInfo> {
    const current = await this.getWorkspace(projectId);
    if (!current.workspaceId) {
      return this.initializeWorkspace(projectId);
    }
    try {
      // POST /api/v1/workspace/{workspace_id}/start
      const res = await request<any>(`/api/v1/workspace/${current.workspaceId}/start`, { method: "POST" });
      return adaptWorkspaceContainerInfo(res, projectId);
    } catch (err) {
      if (!env.useMocks) throw err;
      return { ...current, state: "active" };
    }
  },

  async stopWorkspace(projectId: string): Promise<WorkspaceContainerInfo> {
    const current = await this.getWorkspace(projectId);
    if (!current.workspaceId) return current;
    try {
      // POST /api/v1/workspace/{workspace_id}/stop
      const res = await request<any>(`/api/v1/workspace/${current.workspaceId}/stop`, { method: "POST" });
      return adaptWorkspaceContainerInfo(res, projectId);
    } catch (err) {
      if (!env.useMocks) throw err;
      return { ...current, state: "stopped" };
    }
  },

  async runVerificationTests(projectId: string): Promise<TestSuiteResult> {
    try {
      const current = await this.getWorkspace(projectId);
      if (!current.workspaceId) {
        throw new Error("Start the workspace before running tests.");
      }
      // POST /api/v1/workspace/{workspace_id}/run-tests
      const res = await request<any>(`/api/v1/workspace/${current.workspaceId}/run-tests`, {
        method: "POST",
        body: JSON.stringify({}),
        timeoutMs: 150000,
      });
      return adaptTestSuiteResult(res);
    } catch (err) {
      if (!env.useMocks) throw err;
      return adaptTestSuiteResult({
        passed: true,
        exit_code: 0,
        output: "pytest tests/test_payment_callback.py: 3 passed in 1.26s",
      });
    }
  },

  async submitProject(projectId: string, payload: SubmissionPayload): Promise<SubmissionRecord> {
    const backendBody = adaptSubmissionPayloadToBackend(payload);
    try {
      // POST /api/v1/submissions/projects/{id}
      const res = await request<any>(`/api/v1/submissions/projects/${projectId}`, {
        method: "POST",
        body: JSON.stringify(backendBody),
      });
      return adaptSubmissionRecord(res, projectId);
    } catch (err) {
      if (!env.useMocks) throw err;
      return adaptSubmissionRecord(
        {
          id: `sub_${Date.now()}`,
          status: "UNDER_REVIEW",
          summary: payload.summary,
          files:
            typeof payload.filesModified === "string"
              ? payload.filesModified.split(/\r?\n/).map((f) => f.trim()).filter(Boolean)
              : payload.filesModified,
          created_at: new Date().toISOString(),
        },
        projectId
      );
    }
  },

  /** Upload the delivery as a .zip; the backend creates the submission and runs the AI review. */
  async uploadSubmissionZip(
    projectId: string,
    input: { file: File; title: string; summary: string; commitMessage?: string }
  ): Promise<{ submissionId: string; review: AiReview | null }> {
    const form = new FormData();
    form.append("file", input.file);
    form.append("title", input.title);
    form.append("summary", input.summary);
    if (input.commitMessage) form.append("commit_message", input.commitMessage);
    const res = await request<any>(`/api/v1/submissions/projects/${projectId}/upload`, {
      method: "POST",
      body: form,
    });
    return { submissionId: String(res?.submission?.id ?? ""), review: res?.artifact?.ai_review ?? null };
  },

  /** AI review + archive info for a submission (null when it was not a zip upload). */
  async getSubmissionReview(submissionId: string): Promise<{ filename: string; fileCount: number; review: AiReview | null } | null> {
    try {
      const res = await request<any>(`/api/v1/submissions/${submissionId}/artifact`);
      return { filename: String(res.filename), fileCount: Number(res.file_count), review: res.ai_review ?? null };
    } catch {
      return null;
    }
  },

  async getSubmissions(projectId: string): Promise<SubmissionRecord[]> {
    try {
      // GET /api/v1/submissions/projects/{id} -> { items: [...], total }
      const res = await request<any>(`/api/v1/submissions/projects/${projectId}`);
      const items: any[] = Array.isArray(res) ? res : Array.isArray(res?.items) ? res.items : [];
      return items.map((r: any) => adaptSubmissionRecord(r, projectId));
    } catch (err) {
      if (!env.useMocks) throw err;
      return [
        adaptSubmissionRecord(
          {
            id: "sub_1024_rev1",
            status: "CHANGES_REQUESTED",
            summary: "Implemented callback handler with initial database commit.",
            files: ["app/api/v1/endpoints/payments.py"],
            created_at: "2026-09-02T14:20:00.000Z",
            feedback:
              "Please add test coverage for high-volume retry bursts where 50 requests arrive concurrently with the same idempotency key.",
          },
          projectId
        ),
      ];
    }
  },
};
