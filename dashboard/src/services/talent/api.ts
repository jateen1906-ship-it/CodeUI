import { http } from '../../lib/http';
import { MatchesResponse, FreelancerProfile } from './types';
import { adaptMatchesResponse, adaptFreelancerProfile } from './adapters';

export const talentApi = {
  getMatches: async (projectId: string, requiredSkills: string[] = []): Promise<MatchesResponse> => {
    const query = requiredSkills.length
      ? `?skills=${encodeURIComponent(requiredSkills.join(','))}`
      : '';
    const raw = await http.get<any>(`/api/v1/talent/matches/${projectId}${query}`);
    return adaptMatchesResponse(raw, requiredSkills);
  },

  getFreelancer: async (id: string): Promise<FreelancerProfile> => {
    // Identity Service resolves either a user id or a profile id.
    const raw = await http.get<any>(`/api/v1/freelancers/${id}`);
    const profile = adaptFreelancerProfile(raw);
    // Verified work records are public (Verification Service) and keyed by the user id.
    const userId = String(raw?.user_id || id);
    try {
      const records = await http.get<any>(`/api/v1/verification/freelancers/${userId}`);
      const total = Number(records?.total);
      return { ...profile, verifiedWorkCount: Number.isFinite(total) ? total : 0 };
    } catch {
      return profile;
    }
  },
};

export const getMatches = talentApi.getMatches;
export const getFreelancer = talentApi.getFreelancer;
