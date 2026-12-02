import { describe, it, expect, vi, beforeEach } from 'vitest';

const get = vi.fn();
const post = vi.fn();
vi.mock('../../lib/http', () => ({ http: { get: (...args: unknown[]) => get(...args), post: (...args: unknown[]) => post(...args) } }));

import { adaptAdminProject, adaptAdminUser, adaptReport, adminApi } from './api';

describe('admin adapters', () => {
  it('maps identity users without inventing values', () => {
    const user = adaptAdminUser({
      id: 'u1',
      full_name: 'Asha',
      email: 'a@example.com',
      role: 'FREELANCER',
      is_active: false,
      is_verified: true,
      created_at: '2026-12-01T00:00:00Z',
    });
    expect(user).toMatchObject({ id: 'u1', fullName: 'Asha', role: 'freelancer', isActive: false, isVerified: true });
  });

  it('keeps a missing budget and assignment as null', () => {
    const project = adaptAdminProject({ id: 'p1', title: 'X', owner_id: 'o', status: 'open', currency: 'INR' });
    expect(project.budget).toBeNull();
    expect(project.assignedFreelancerId).toBeNull();
    expect(project.status).toBe('OPEN');
  });

  it('maps moderation reports', () => {
    const report = adaptReport({
      id: 'r1',
      reporter_id: 'a',
      target_type: 'USER',
      target_id: 't',
      reason: 'spam links',
      severity: 'HIGH',
      status: 'OPEN',
      created_at: '2026-12-01T00:00:00Z',
    });
    expect(report).toMatchObject({ id: 'r1', severity: 'HIGH', status: 'OPEN', resolutionNotes: null });
  });
});

describe('adminApi requests', () => {
  beforeEach(() => {
    get.mockReset();
    post.mockReset();
  });

  it('sends the uppercase role filter and paginates', async () => {
    get.mockResolvedValue({ items: [{ id: 'u1', email: 'e', role: 'OWNER' }], total: 41, page: 2, page_size: 20, total_pages: 3 });
    const result = await adminApi.listUsers(2, 20, 'owner');
    expect(get.mock.calls[0][0]).toBe('/api/v1/admin/users?page=2&page_size=20&role=OWNER');
    expect(result).toMatchObject({ total: 41, page: 2, totalPages: 3 });
    expect(result.items[0].role).toBe('owner');
  });

  it('posts suspend / resolve payloads in the backend schema', async () => {
    post.mockResolvedValue({});
    await adminApi.suspendUser('u1', 'abusive behaviour');
    expect(post).toHaveBeenCalledWith('/api/v1/admin/users/u1/suspend', { reason: 'abusive behaviour' }, expect.anything());

    await adminApi.resolveReport('r1', 'DISMISSED', 'not a violation');
    expect(post).toHaveBeenLastCalledWith(
      '/api/v1/admin/reports/r1/resolve',
      { status: 'DISMISSED', resolution_notes: 'not a violation' },
      expect.anything()
    );
  });

  it('omits empty filters', async () => {
    get.mockResolvedValue([]);
    await adminApi.listReports('');
    expect(get.mock.calls[0][0]).toBe('/api/v1/admin/reports');
  });
});
