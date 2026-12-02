import { request } from "../../lib/http";
import { env } from "../../lib/env";
import type {
  FileContentResponse,
  FileSaveResponse,
  FileTreeResponse,
  Task,
  TaskSummary,
  Workspace,
} from "./types";
import {
  adaptTaskSummary,
  adaptTask,
  adaptWorkspace,
  adaptFileTree,
  adaptFileContent,
  adaptFileSave,
} from "./adapters";
import { MOCK_TASKS, MOCK_TASK_SUMMARIES } from "../../mocks/data/tasks";
import {
  getWorkspace as getMockWorkspace,
  getMockFiles,
  getMockFileContent,
  saveMockFileContent,
  startMockWorkspace,
  stopMockWorkspace,
  resetMockWorkspace,
} from "../../mocks/simulator";
import { getClaimedTaskIds } from "../../lib/claimedTasks";

const LEGACY_MOCK_IDS: Record<string, string> = { "task-1": "t1", "task-2": "t2", "task-3": "t3" };

export const workspaceApi = {
  async getMyTasks(): Promise<{ items: TaskSummary[] }> {
    try {
      // GET /api/v1/tasks/mine
      const res = await request<{ items?: any[] }>("/api/v1/tasks/mine");
      return { items: Array.isArray(res?.items) ? res.items.map(adaptTaskSummary) : [] };
    } catch (err) {
      if (!env.useMocks) throw err;
    }

    const claimedIds = getClaimedTaskIds();
    const claimed = claimedIds
      .map((id) => MOCK_TASKS[id] || MOCK_TASKS[LEGACY_MOCK_IDS[id] || id])
      .filter(Boolean)
      .map(adaptTaskSummary);
    return { items: claimed.length > 0 ? claimed : MOCK_TASK_SUMMARIES.map(adaptTaskSummary) };
  },

  async getAvailableTasks(): Promise<TaskSummary[]> {
    try {
      // GET /api/v1/projects?status=OPEN
      const res = await request<{ items?: any[]; data?: any[] }>("/api/v1/projects?status=OPEN");
      const list = res?.items || res?.data || [];
      return Array.isArray(list) ? list.map(adaptTaskSummary) : [];
    } catch (err) {
      if (!env.useMocks) throw err;
      return MOCK_TASK_SUMMARIES.map(adaptTaskSummary);
    }
  },

  async getTask(id: string): Promise<Task> {
    try {
      // GET /api/v1/tasks/{id}
      const raw = await request<any>(`/api/v1/tasks/${id}`);
      return adaptTask(raw);
    } catch (err) {
      if (!env.useMocks) throw err;
      return adaptTask(MOCK_TASKS[id] || MOCK_TASKS[LEGACY_MOCK_IDS[id] || id] || MOCK_TASKS["t1"]);
    }
  },

  async getWorkspace(taskId: string): Promise<Workspace> {
    try {
      // Contract line 427 & 698: GET /api/v1/workspaces/{task_id}
      const raw = await request<any>(`/api/v1/workspaces/${taskId}`);
      return adaptWorkspace(raw);
    } catch (err) {
      if (!env.useMocks) throw err;
      return adaptWorkspace(getMockWorkspace(taskId));
    }
  },

  async startWorkspace(taskId: string): Promise<void> {
    try {
      // Contract line 428 & 698: POST /api/v1/workspaces/{task_id}/start
      // First start provisions the workspace from the repository snapshot, which can take a while.
      await request<void>(`/api/v1/workspaces/${taskId}/start`, {
        method: "POST",
        timeoutMs: 90000,
      });
    } catch (err) {
      if (!env.useMocks) throw err;
      startMockWorkspace(taskId);
    }
  },

  async stopWorkspace(taskId: string): Promise<void> {
    try {
      // Contract line 429 & 698: POST /api/v1/workspaces/{task_id}/stop
      await request<void>(`/api/v1/workspaces/${taskId}/stop`, {
        method: "POST",
      });
    } catch (err) {
      if (!env.useMocks) throw err;
      stopMockWorkspace(taskId);
    }
  },

  async resetWorkspace(taskId: string): Promise<void> {
    try {
      // Contract line 430 & 698: POST /api/v1/workspaces/{task_id}/reset
      // First start provisions the workspace from the repository snapshot, which can take a while.
      await request<void>(`/api/v1/workspaces/${taskId}/reset`, {
        method: "POST",
        timeoutMs: 90000,
      });
    } catch (err) {
      if (!env.useMocks) throw err;
      resetMockWorkspace(taskId);
    }
  },

  async getFiles(taskId: string): Promise<FileTreeResponse> {
    try {
      // Contract line 431 & 699: GET /api/v1/workspaces/{task_id}/files
      const raw = await request<any>(`/api/v1/workspaces/${taskId}/files`);
      return adaptFileTree(raw);
    } catch (err) {
      if (!env.useMocks) throw err;
      const ws = getMockWorkspace(taskId);
      const mockFiles = getMockFiles(taskId);
      return adaptFileTree({
        commit: ws.commit || "a1b2c3d",
        items: mockFiles.map((f) => ({
          path: f.path,
          type: "file" as const,
          size: f.content.length,
        })),
      });
    }
  },

  async getFileContent(taskId: string, path: string): Promise<FileContentResponse> {
    try {
      // Contract line 432 & 699: GET /api/v1/workspaces/{task_id}/files/content?path=...
      const raw = await request<any>(
        `/api/v1/workspaces/${taskId}/files/content?path=${encodeURIComponent(path)}`
      );
      return adaptFileContent(raw);
    } catch (err) {
      if (!env.useMocks) throw err;
      const snap = getMockFileContent(taskId, path);
      return adaptFileContent(snap || { path, language: "plaintext", content: "" });
    }
  },

  async saveFileContent(
    taskId: string,
    path: string,
    content: string
  ): Promise<FileSaveResponse> {
    try {
      // Contract line 433 & 699: PUT /api/v1/workspaces/{task_id}/files/content
      const raw = await request<any>(`/api/v1/workspaces/${taskId}/files/content`, {
        method: "PUT",
        body: JSON.stringify({ path, content }),
      });
      return adaptFileSave(raw);
    } catch (err) {
      if (!env.useMocks) throw err;
      saveMockFileContent(taskId, path, content);
      return adaptFileSave({ savedAt: new Date().toISOString() });
    }
  },
};
