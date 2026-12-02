import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const baseProject = {
  id: 'proj-1',
  title: 'Fix checkout bug',
  repo: 'Not linked yet',
  freelancerName: null,
  status: 'open',
  budget: 5000,
  updatedAt: '2026-12-01T00:00:00Z',
  description: 'Checkout fails',
  blockerType: 'HARD_BUG',
  stacks: ['python'],
  specialties: [],
  skills: ['python'],
  urgency: 'ASAP',
  size: 'FEATURE_INTEGRATION',
  repoUrl: null,
  verificationMode: 'AUTO_TESTS_AND_REVIEW',
  createdAt: '2026-12-01T00:00:00Z',
  matchingStatus: 'ready',
  rawStatus: 'OPEN',
  currency: 'INR',
  ownerId: 'owner-1',
  assignedFreelancerId: null,
};

const getProject = vi.fn();

vi.mock('../../services/project/api', () => ({
  getProject: (...args: unknown[]) => getProject(...args),
  addShortlist: vi.fn(),
  removeShortlist: vi.fn(),
  getShortlist: () => [],
  selectFreelancer: vi.fn(),
  publishProject: vi.fn(),
}));

vi.mock('../../services/talent/api', () => ({
  getMatches: vi.fn().mockResolvedValue({ status: 'ready', computedAt: null, totalCandidates: 0, items: [] }),
  getFreelancer: vi.fn(),
}));

vi.mock('../../services/github/api', () => ({
  githubApi: {
    getRepoStatus: vi.fn().mockResolvedValue({ status: 'not_connected', repo: null, authorizeUrl: null, error: null }),
    connectRepo: vi.fn(),
  },
}));

import { ProjectMatchesPage } from './ProjectMatchesPage';

function renderPage() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={['/owner/projects/proj-1']}>
        <Routes>
          <Route path="/owner/projects/:projectId" element={<ProjectMatchesPage />} />
        </Routes>
      </MemoryRouter>
    </QueryClientProvider>
  );
}

describe('ProjectMatchesPage', () => {
  beforeEach(() => getProject.mockReset());

  it('shows the workflow and developer recommendations for an OPEN project', async () => {
    getProject.mockResolvedValue(baseProject);
    renderPage();

    expect(screen.getByText('Back to Projects')).toBeDefined();
    expect(await screen.findByText('Project workflow')).toBeDefined();
    expect(await screen.findByText('Recommended Developers')).toBeDefined();
    expect(screen.getByText('Fits budget')).toBeDefined();
    expect(screen.getByText('Available now')).toBeDefined();
  });

  it('hides recommendations once a developer is assigned', async () => {
    getProject.mockResolvedValue({ ...baseProject, rawStatus: 'ASSIGNED', status: 'in_progress', freelancerName: 'Asha' });
    renderPage();

    expect(await screen.findByText('Project workflow')).toBeDefined();
    expect(await screen.findByText('Assigned to Asha.')).toBeDefined();
    expect(screen.queryByText('Recommended Developers')).toBeNull();
  });
});
